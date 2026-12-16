import { execFile } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { basename, isAbsolute, join, relative, resolve } from 'node:path'
import { SOURCE_REF, SOURCE_URL } from '../shared'
import { parseSkillFile, SKILL_NAME_RE } from './frontmatter'

const USER_AGENT = 'dsh-mattpocock-lite'
const COMMIT_RE = /Grit::Commit\/([0-9a-f]{40})/u
const TARBALL_ORIGIN = 'https://codeload.github.com/mattpocock/skills/tar.gz'
const MAX_ARCHIVE_BYTES = 64 * 1024 * 1024

export interface UpstreamSkill {
  name: string
  description: string
  dir: string
}

export async function fetchLatestCommit(): Promise<string> {
  const response = await fetch(`${SOURCE_URL}/commits/${SOURCE_REF}.atom`, {
    headers: {
      'accept': 'application/atom+xml',
      'user-agent': USER_AGENT,
    },
    redirect: 'follow',
    signal: AbortSignal.timeout(25_000),
  })
  if (!response.ok)
    throw new Error(`无法读取上游版本（HTTP ${response.status}）`)
  const body = await response.text()
  const match = COMMIT_RE.exec(body)
  if (match === null)
    throw new Error('无法从上游版本源解析 commit hash')
  return match[1]!
}

export async function downloadArchive(commit: string): Promise<Uint8Array> {
  const response = await fetch(`${TARBALL_ORIGIN}/${commit}`, {
    headers: { 'user-agent': USER_AGENT },
    redirect: 'follow',
    signal: AbortSignal.timeout(120_000),
  })
  if (!response.ok)
    throw new Error(`下载上游技能包失败（HTTP ${response.status}）`)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (bytes.byteLength > MAX_ARCHIVE_BYTES)
    throw new Error('上游技能包超过 64 MiB 上限')
  return bytes
}

function runTar(args: string[], cwd: string): Promise<void> {
  return new Promise((resolvePromise, reject) => {
    execFile('tar', args, {
      cwd,
      windowsHide: true,
      timeout: 120_000,
      maxBuffer: 16 * 1024 * 1024,
    }, (error, _stdout, stderr) => {
      if (error === null) {
        resolvePromise()
        return
      }
      const detail = typeof stderr === 'string' && stderr.trim() !== '' ? stderr.trim() : error.message
      reject(new Error(`解压上游技能包失败：${detail}`))
    })
  })
}

export async function extractTarball(archive: Uint8Array, destDir: string, scratchDir: string): Promise<void> {
  await mkdir(destDir, { recursive: true })
  await mkdir(scratchDir, { recursive: true })
  const archiveName = `mattpocock-skills-${randomUUID()}.tar.gz`
  await writeFile(join(scratchDir, archiveName), archive)
  try {
    // Run from the scratch directory with relative paths: GNU tar on Windows
    // interprets `C:` inside an absolute path as a remote host.
    await runTar(['-xzf', basename(archiveName), '-C', relative(scratchDir, destDir) || '.'], scratchDir)
  }
  finally {
    await rm(join(scratchDir, archiveName), { force: true })
  }
}

async function isDirectory(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isDirectory()
  }
  catch {
    return false
  }
}

async function isFile(path: string): Promise<boolean> {
  try {
    return (await stat(path)).isFile()
  }
  catch {
    return false
  }
}

function isWithin(root: string, target: string): boolean {
  const relativePath = relative(resolve(root), resolve(target))
  return relativePath === '' || (!relativePath.startsWith('..') && !isAbsolute(relativePath))
}

export async function findRepoRoot(extractedDir: string): Promise<string> {
  const candidates = [extractedDir]
  for (const entry of await readdir(extractedDir, { withFileTypes: true })) {
    if (entry.isDirectory())
      candidates.push(join(extractedDir, entry.name))
  }
  for (const candidate of candidates) {
    if (
      await isFile(join(candidate, '.claude-plugin', 'plugin.json'))
      && await isDirectory(join(candidate, 'skills'))
    ) {
      return candidate
    }
  }
  throw new Error('上游技能包中没有找到插件清单')
}

export async function collectOfficialSkills(repoRoot: string): Promise<UpstreamSkill[]> {
  const manifest = JSON.parse(await readFile(join(repoRoot, '.claude-plugin', 'plugin.json'), 'utf8')) as {
    skills?: unknown
  }
  if (!Array.isArray(manifest.skills) || manifest.skills.length === 0)
    throw new Error('上游插件清单没有列出技能')

  const skills: UpstreamSkill[] = []
  const seen = new Set<string>()
  for (const entry of manifest.skills) {
    if (typeof entry !== 'string' || entry.trim() === '')
      throw new Error('上游插件清单包含无效的技能路径')
    const dir = resolve(repoRoot, entry)
    if (!isWithin(repoRoot, dir) || !await isDirectory(dir))
      throw new Error(`上游插件清单中的技能目录不存在：${entry}`)
    let text: string
    try {
      text = await readFile(join(dir, 'SKILL.md'), 'utf8')
    }
    catch {
      throw new Error(`上游技能缺少 SKILL.md：${entry}`)
    }
    const metadata = parseSkillFile(text)
    if (metadata === null || !SKILL_NAME_RE.test(metadata.name))
      throw new Error(`上游技能的 frontmatter 无效：${entry}`)
    if (seen.has(metadata.name))
      throw new Error(`上游插件清单包含重名技能：${metadata.name}`)
    seen.add(metadata.name)
    skills.push({ name: metadata.name, description: metadata.description, dir })
  }
  return skills.sort((left, right) => left.name.localeCompare(right.name))
}
