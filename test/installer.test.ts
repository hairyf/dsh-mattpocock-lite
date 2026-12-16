import { existsSync } from 'node:fs'
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { parseSkillFile } from '../src/lib/frontmatter'
import { resolvePaths } from '../src/lib/home'
import { MattPocockLiteInstaller } from '../src/lib/installer'

interface SkillFixture {
  bucket?: string
  dmi?: boolean
  description?: string
  body?: string
  files?: Record<string, string>
}

interface SkillEntry extends SkillFixture {
  name: string
}

function skillPath(skill: Pick<SkillEntry, 'name' | 'bucket'>): string {
  return `./skills/${skill.bucket ?? 'engineering'}/${skill.name}`
}

async function writeSkill(repoRoot: string, skill: SkillEntry): Promise<void> {
  const dir = join(repoRoot, 'skills', skill.bucket ?? 'engineering', skill.name)
  await mkdir(dir, { recursive: true })
  const lines = ['---', `name: ${skill.name}`, `description: ${JSON.stringify(skill.description ?? `Skill ${skill.name}`)}`]
  if (skill.dmi === true)
    lines.push('disable-model-invocation: true')
  lines.push('---', '', skill.body ?? `# ${skill.name}`)
  await writeFile(join(dir, 'SKILL.md'), lines.join('\n'), 'utf8')
  for (const [path, content] of Object.entries(skill.files ?? {})) {
    await mkdir(dirname(join(dir, path)), { recursive: true })
    await writeFile(join(dir, path), content, 'utf8')
  }
}

async function makeRepo(root: string, skills: SkillEntry[]): Promise<void> {
  for (const skill of skills)
    await writeSkill(root, skill)
  await mkdir(join(root, '.claude-plugin'), { recursive: true })
  await writeFile(
    join(root, '.claude-plugin', 'plugin.json'),
    `${JSON.stringify({ skills: skills.map(skillPath) }, null, 2)}\n`,
    'utf8',
  )
}

async function writeRawSkill(root: string, name: string, body = `local ${name}`): Promise<void> {
  const dir = join(root, name)
  await mkdir(dir, { recursive: true })
  await writeFile(join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: Local ${name}\n---\n\n${body}\n`, 'utf8')
}

interface Fixture {
  root: string
  paths: ReturnType<typeof resolvePaths>
  archives: Map<string, string>
  state: { latest: string }
  downloaded: string[]
}

const cleanups: Array<() => Promise<void>> = []

afterEach(async () => {
  while (cleanups.length > 0)
    await cleanups.pop()!()
})

async function makeFixture(): Promise<Fixture> {
  const root = await mkdtemp(join(tmpdir(), 'dsh-mattpocock-lite-test-'))
  cleanups.push(() => rm(root, { recursive: true, force: true }))
  const paths = resolvePaths({ DSH_HOME: join(root, 'dsh') }, root)
  const archives = new Map<string, string>()
  const state = { latest: 'commit-1' }
  const downloaded: string[] = []
  return { root, paths, archives, state, downloaded }
}

function createInstaller(fixture: Fixture): MattPocockLiteInstaller {
  return new MattPocockLiteInstaller({
    paths: fixture.paths,
    fetchCommit: async () => fixture.state.latest,
    downloadArchive: async (commit) => {
      fixture.downloaded.push(commit)
      const path = fixture.archives.get(commit)
      if (path === undefined)
        throw new Error(`missing archive for ${commit}`)
      return new TextEncoder().encode(path)
    },
    extract: async (archive, destDir) => {
      const source = new TextDecoder().decode(archive)
      await cp(source, join(destDir, 'mattpocock-fixture'), { recursive: true })
    },
  })
}

describe('mattpocock-lite installer', () => {
  it('installs every official manifest skill, including model-invoked skills, and ignores unlisted skills', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo-1')
    await makeRepo(repo, [
      {
        name: 'grill-me',
        bucket: 'productivity',
        dmi: true,
        description: 'A relentless interview to sharpen a plan or design.',
        body: '# Grill Me',
        files: { 'references/interview.md': 'interview fixture' },
      },
      { name: 'tdd', description: 'Test-driven development.' },
      { name: 'prototype' },
    ])
    await writeSkill(repo, { name: 'in-progress-skill', dmi: true })
    fixture.archives.set('commit-1', repo)

    const installer = createInstaller(fixture)
    await installer.start()
    const snapshot = await installer.snapshot()

    expect(snapshot.source).toMatchObject({
      name: 'mattpocock/skills',
      installed: 'commit-1',
      latest: 'commit-1',
      outdated: false,
    })
    expect(snapshot.source.error).toBeUndefined()
    expect(snapshot.skills.map(skill => skill.name)).toEqual(['grill-me', 'prototype', 'tdd'])
    expect(snapshot.skills.every(skill => skill.enabled && !skill.conflict)).toBe(true)
    expect(snapshot.conflictsDismissed).toBe(true)
    expect(fixture.downloaded).toEqual(['commit-1'])

    for (const name of ['grill-me', 'prototype', 'tdd']) {
      expect(existsSync(join(fixture.paths.officialSkills, name, 'SKILL.md'))).toBe(true)
      expect(await readFile(join(fixture.paths.officialSkills, name, 'SKILL.md'), 'utf8'))
        .toBe(await readFile(join(repo, 'skills', name === 'grill-me' ? 'productivity' : 'engineering', name, 'SKILL.md'), 'utf8'))
    }
    expect(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'references', 'interview.md'), 'utf8'))
      .toBe('interview fixture')
    expect(existsSync(join(fixture.paths.officialSkills, 'in-progress-skill'))).toBe(false)

    const grill = parseSkillFile(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'), 'utf8'))
    expect(grill).toMatchObject({ description: 'A relentless interview to sharpen a plan or design.', modelInvocable: false, userInvocable: true })
    const tdd = parseSkillFile(await readFile(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'), 'utf8'))
    expect(tdd).toMatchObject({ description: 'Test-driven development.', modelInvocable: true, userInvocable: true })

    const state = JSON.parse(await readFile(fixture.paths.stateFile, 'utf8'))
    expect(state.commit).toBe('commit-1')
    expect(state.enabled).toEqual({ 'grill-me': true, 'prototype': true, 'tdd': true })
    expect(state.owned.sort()).toEqual(['grill-me', 'prototype', 'tdd'])
    expect(state.dismissedConflicts).toEqual([])
  })

  it('toggles one skill without touching the source cache', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [
      { name: 'grill-me', bucket: 'productivity', dmi: true },
      { name: 'tdd' },
    ])
    fixture.archives.set('commit-1', repo)
    const installer = createInstaller(fixture)
    await installer.start()

    const disabled = await installer.setEnabled('tdd', false)
    expect(disabled.skills.find(skill => skill.name === 'tdd')?.enabled).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd'))).toBe(false)
    expect(existsSync(join(fixture.paths.skillsCache, 'tdd', 'SKILL.md'))).toBe(true)
    expect(existsSync(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'))).toBe(true)

    const enabled = await installer.setEnabled('tdd', true)
    expect(enabled.skills.find(skill => skill.name === 'tdd')?.enabled).toBe(true)
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'))).toBe(true)
    expect(enabled.source.latest).toBe('commit-1')
    expect(fixture.downloaded).toEqual(['commit-1'])

    await expect(installer.setEnabled('missing', false)).rejects.toThrow('未知技能')
  })

  it('updates content, adds new skills enabled, removes dropped ones, and keeps disabled choices', async () => {
    const fixture = await makeFixture()
    const repo1 = join(fixture.root, 'repo-1')
    await makeRepo(repo1, [
      { name: 'grill-me', bucket: 'productivity', dmi: true, body: '# v1' },
      { name: 'tdd' },
    ])
    const repo2 = join(fixture.root, 'repo-2')
    await makeRepo(repo2, [
      { name: 'grill-me', bucket: 'productivity', dmi: true, body: '# v2' },
      { name: 'prototype' },
    ])
    fixture.archives.set('commit-1', repo1)
    fixture.archives.set('commit-2', repo2)

    const installer = createInstaller(fixture)
    await installer.start()
    await installer.setEnabled('grill-me', false)
    fixture.state.latest = 'commit-2'
    const snapshot = await installer.update()

    expect(snapshot.source).toMatchObject({ installed: 'commit-2', latest: 'commit-2', outdated: false })
    expect(snapshot.skills.map(skill => [skill.name, skill.enabled])).toEqual([
      ['grill-me', false],
      ['prototype', true],
    ])
    expect(existsSync(join(fixture.paths.officialSkills, 'grill-me'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'prototype', 'SKILL.md'))).toBe(true)
    expect(await readFile(join(fixture.paths.skillsCache, 'grill-me', 'SKILL.md'), 'utf8')).toContain('# v2')
    expect(fixture.downloaded).toEqual(['commit-1', 'commit-2'])

    const reenabled = await installer.setEnabled('grill-me', true)
    expect(reenabled.skills.find(skill => skill.name === 'grill-me')?.enabled).toBe(true)
    expect(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'), 'utf8')).toContain('# v2')
  })

  it('leaves same-named external skills untouched and reports the conflict', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [
      { name: 'grill-me', bucket: 'productivity', dmi: true },
      { name: 'tdd' },
    ])
    fixture.archives.set('commit-1', repo)
    await writeRawSkill(fixture.paths.officialSkills, 'grill-me', 'user-owned skill')

    const installer = createInstaller(fixture)
    await installer.start()
    const snapshot = await installer.snapshot()

    expect(snapshot.conflicts).toEqual(['grill-me'])
    expect(snapshot.conflictsDismissed).toBe(false)
    expect(snapshot.skills.map(skill => [skill.name, skill.conflict, skill.enabled])).toEqual([
      ['grill-me', true, true],
      ['tdd', false, true],
    ])
    expect(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'), 'utf8')).toContain('user-owned skill')

    const replaced = await installer.replaceLocal('grill-me')
    expect(replaced.conflicts).toEqual([])
    expect(replaced.conflictsDismissed).toBe(true)
    expect(replaced.skills.find(skill => skill.name === 'grill-me')?.conflict).toBe(false)
    expect(parseSkillFile(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'), 'utf8'))?.name).toBe('grill-me')
  })

  it('detects global and upstream-source conflicts, keeps local copies after dismissal, and replaces them on demand', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [
      { name: 'grill-me', bucket: 'productivity', dmi: true },
      { name: 'tdd' },
    ])
    fixture.archives.set('commit-1', repo)

    await writeRawSkill(fixture.paths.globalSkills, 'grill-me', 'local global skill')

    const materialDir = join(fixture.paths.officialSkills, 'repos', 'git-mattpocock')
    const extensionRoot = join(materialDir, 'repo', 'skills')
    await writeRawSkill(extensionRoot, 'tdd', 'local dsh skill')
    const otherRoot = join(fixture.root, 'other-skills')
    await writeRawSkill(otherRoot, 'tdd', 'other source')
    const sourceState = {
      skillRoots: [
        { id: 'git-mattpocock', kind: 'git', label: 'mattpocock/skills', url: 'https://github.com/mattpocock/skills', roots: [extensionRoot], materialDir, addedAt: 1 },
        { id: 'other', kind: 'local', label: 'other/repo', roots: [otherRoot], addedAt: 2 },
      ],
    }
    await writeFile(fixture.paths.skillsStateFile, `${JSON.stringify(sourceState, null, 2)}\n`, 'utf8')

    const installer = createInstaller(fixture)
    await installer.start()
    const snapshot = await installer.snapshot()
    expect(snapshot.conflicts).toEqual(['grill-me', 'tdd'])
    expect(snapshot.conflictsDismissed).toBe(false)
    expect(snapshot.skills.map(skill => [skill.name, skill.conflict])).toEqual([
      ['grill-me', true],
      ['tdd', true],
    ])
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'grill-me'))).toBe(false)
    expect(await readFile(join(fixture.paths.globalSkills, 'grill-me', 'SKILL.md'), 'utf8')).toContain('local global skill')
    expect(await readFile(join(extensionRoot, 'tdd', 'SKILL.md'), 'utf8')).toContain('local dsh skill')
    expect(await readFile(join(otherRoot, 'tdd', 'SKILL.md'), 'utf8')).toContain('other source')

    const kept = await installer.keepLocal()
    expect(kept.conflictsDismissed).toBe(true)
    expect(kept.conflicts).toEqual(['grill-me', 'tdd'])
    expect(existsSync(join(fixture.paths.globalSkills, 'grill-me'))).toBe(true)
    expect(existsSync(join(extensionRoot, 'tdd'))).toBe(true)

    const restarted = createInstaller(fixture)
    await restarted.start()
    const afterRestart = await restarted.snapshot()
    expect(afterRestart.conflictsDismissed).toBe(true)
    expect(afterRestart.conflicts).toEqual(['grill-me', 'tdd'])

    const replacedOne = await restarted.replaceLocal('grill-me')
    expect(replacedOne.conflicts).toEqual(['tdd'])
    expect(replacedOne.conflictsDismissed).toBe(true)
    expect(replacedOne.skills.find(skill => skill.name === 'grill-me')?.conflict).toBe(false)
    expect(existsSync(join(fixture.paths.globalSkills, 'grill-me'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'))).toBe(true)
    expect(parseSkillFile(await readFile(join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md'), 'utf8'))?.description).toBe('Skill grill-me')
    expect(existsSync(join(otherRoot, 'tdd', 'SKILL.md'))).toBe(true)

    const replacedRest = await restarted.replaceLocal('tdd')
    expect(replacedRest.conflicts).toEqual([])
    expect(replacedRest.conflictsDismissed).toBe(true)
    expect(replacedRest.skills.every(skill => !skill.conflict)).toBe(true)
    expect(existsSync(join(extensionRoot, 'tdd'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'))).toBe(true)
  })

  it('deletes local upstream skills and source registrations when replacing all', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [
      { name: 'grill-me', bucket: 'productivity', dmi: true },
      { name: 'tdd' },
    ])
    fixture.archives.set('commit-1', repo)

    await writeRawSkill(fixture.paths.globalSkills, 'grill-me', 'user global skill')
    await writeRawSkill(fixture.paths.officialSkills, 'tdd', 'user dsh skill')
    const materialDir = join(fixture.paths.officialSkills, 'repos', 'git-mattpocock')
    const extensionRoot = join(materialDir, 'repo', 'skills')
    await writeRawSkill(extensionRoot, 'grill-me', 'local upstream source skill')
    const otherRoot = join(fixture.root, 'other-skills')
    await writeRawSkill(otherRoot, 'keep-me', 'other source')
    const sourceState = {
      skillRoots: [
        { id: 'git-mattpocock', kind: 'git', label: 'mattpocock/skills', url: 'https://github.com/mattpocock/skills', roots: [extensionRoot], materialDir, addedAt: 1 },
        { id: 'other', kind: 'local', label: 'other/repo', roots: [otherRoot], addedAt: 2 },
      ],
      extra: 'keep me',
    }
    await writeFile(fixture.paths.skillsStateFile, `${JSON.stringify(sourceState, null, 2)}\n`, 'utf8')

    const installer = createInstaller(fixture)
    await installer.start()
    const before = await installer.snapshot()
    expect(before.conflicts).toEqual(['grill-me', 'tdd'])
    expect(before.conflictsDismissed).toBe(false)

    const snapshot = await installer.replaceAllLocal()
    expect(snapshot.conflicts).toEqual([])
    expect(snapshot.conflictsDismissed).toBe(true)
    expect(snapshot.skills.every(skill => !skill.conflict && skill.enabled)).toBe(true)
    expect(snapshot.skills.map(skill => skill.name)).toEqual(['grill-me', 'tdd'])
    expect(existsSync(join(fixture.paths.globalSkills, 'grill-me'))).toBe(false)
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'))).toBe(true)
    expect(parseSkillFile(await readFile(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'), 'utf8'))?.name).toBe('tdd')
    expect(existsSync(materialDir)).toBe(false)
    expect(existsSync(join(otherRoot, 'keep-me', 'SKILL.md'))).toBe(true)
    const state = JSON.parse(await readFile(fixture.paths.skillsStateFile, 'utf8'))
    expect(state.extra).toBe('keep me')
    expect(state.skillRoots).toHaveLength(1)
    expect(state.skillRoots[0].label).toBe('other/repo')
  })

  it('installs and updates skill files verbatim without rewriting their content', async () => {
    const fixture = await makeFixture()
    const repo1 = join(fixture.root, 'repo-1')
    await makeRepo(repo1, [{
      name: 'grill-me',
      bucket: 'productivity',
      dmi: true,
      description: 'Use for long upstream prose.',
      body: '# v1',
    }])
    const repo2 = join(fixture.root, 'repo-2')
    await makeRepo(repo2, [{
      name: 'grill-me',
      bucket: 'productivity',
      dmi: true,
      description: 'Use for long upstream prose.',
      body: '# v2',
    }])
    fixture.archives.set('commit-1', repo1)
    fixture.archives.set('commit-2', repo2)
    const first = createInstaller(fixture)
    await first.start()
    const cacheFile = join(fixture.paths.skillsCache, 'grill-me', 'SKILL.md')
    const officialFile = join(fixture.paths.officialSkills, 'grill-me', 'SKILL.md')
    expect(await readFile(cacheFile, 'utf8')).toBe(await readFile(join(repo1, 'skills', 'productivity', 'grill-me', 'SKILL.md'), 'utf8'))
    expect(await readFile(officialFile, 'utf8')).toBe(await readFile(join(repo1, 'skills', 'productivity', 'grill-me', 'SKILL.md'), 'utf8'))
    expect(parseSkillFile(await readFile(officialFile, 'utf8'))?.description).toBe('Use for long upstream prose.')

    fixture.state.latest = 'commit-2'
    await first.update()
    expect(await readFile(cacheFile, 'utf8')).toBe(await readFile(join(repo2, 'skills', 'productivity', 'grill-me', 'SKILL.md'), 'utf8'))
    expect(await readFile(officialFile, 'utf8')).toBe(await readFile(join(repo2, 'skills', 'productivity', 'grill-me', 'SKILL.md'), 'utf8'))

    fixture.downloaded.length = 0
    const second = createInstaller(fixture)
    await second.start()
    const snapshot = await second.snapshot()
    expect(fixture.downloaded).toEqual([])
    expect(snapshot.skills.find(skill => skill.name === 'grill-me')?.description).toBe('Use for long upstream prose.')
    expect(await readFile(officialFile, 'utf8')).toBe(await readFile(join(repo2, 'skills', 'productivity', 'grill-me', 'SKILL.md'), 'utf8'))
  })

  it('reconciles missing enabled files and persists state across restarts without re-downloading', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [
      { name: 'grill-me', bucket: 'productivity', dmi: true },
      { name: 'tdd' },
    ])
    fixture.archives.set('commit-1', repo)
    const first = createInstaller(fixture)
    await first.start()
    await first.setEnabled('grill-me', false)
    await rm(join(fixture.paths.officialSkills, 'tdd'), { recursive: true, force: true })
    fixture.downloaded.length = 0

    const second = createInstaller(fixture)
    await second.start()
    const snapshot = await second.snapshot()
    expect(fixture.downloaded).toEqual([])
    expect(snapshot.skills.map(skill => [skill.name, skill.enabled])).toEqual([
      ['grill-me', false],
      ['tdd', true],
    ])
    expect(existsSync(join(fixture.paths.officialSkills, 'tdd', 'SKILL.md'))).toBe(true)
    expect(existsSync(join(fixture.paths.officialSkills, 'grill-me'))).toBe(false)
  })

  it('reports an install failure and recovers on retry', async () => {
    const fixture = await makeFixture()
    const repo = join(fixture.root, 'repo')
    await makeRepo(repo, [{ name: 'grill-me', bucket: 'productivity', dmi: true }])
    let fail = true
    const installer = new MattPocockLiteInstaller({
      paths: fixture.paths,
      fetchCommit: async () => {
        if (fail)
          throw new Error('offline')
        return 'commit-1'
      },
      downloadArchive: async (commit) => {
        fixture.downloaded.push(commit)
        return new TextEncoder().encode(repo)
      },
      extract: async (archive, destDir) => {
        await cp(new TextDecoder().decode(archive), join(destDir, 'repo'), { recursive: true })
      },
    })
    await installer.start()
    const failed = await installer.snapshot({ check: false })
    expect(failed.source.installed).toBeNull()
    expect(failed.source.error).toContain('offline')
    expect(failed.skills).toEqual([])

    fail = false
    const recovered = await installer.update()
    expect(recovered.source.installed).toBe('commit-1')
    expect(recovered.skills.map(skill => skill.name)).toEqual(['grill-me'])
  })
})
