import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

interface PackageJson {
  engines: { dsh: string }
  dsh: { client: { inject: string[] } }
  devDependencies: Record<string, string>
}

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as PackageJson

describe('package manifest compatibility contract', () => {
  it('declares the verified DSH 0.4 range from the pinned client package version', () => {
    const dshVersion = pkg.devDependencies['@deepseek-ai/dsh-client-input-trigger']
    expect(dshVersion).toMatch(/^0\.4\.0-/u)
    expect(pkg.engines.dsh).toBe(`^${dshVersion}`)
  })

  it('pins every DSH client dev dependency to the same verified release and Cordis 4.3', () => {
    const dshVersion = pkg.devDependencies['@deepseek-ai/dsh-client-input-trigger']
    expect(pkg.devDependencies['@deepseek-ai/cordis']).toBe('4.3.0')
    const dshDependencies = Object.entries(pkg.devDependencies)
      .filter(([name]) => name.startsWith('@deepseek-ai/dsh-'))
    expect(dshDependencies.length).toBeGreaterThanOrEqual(6)
    for (const [name, version] of dshDependencies)
      expect(version, name).toBe(dshVersion)
  })

  it('injects the input trigger service provider instead of the 0.3 menu-only package', () => {
    expect(pkg.dsh.client.inject).toContain('@deepseek-ai/dsh-client-input-trigger')
    expect(pkg.dsh.client.inject).not.toContain('@deepseek-ai/dsh-client-ui-input-trigger')
    expect(pkg.dsh.client.inject).toContain('@deepseek-ai/dsh-client-locale')
    expect(pkg.dsh.client.inject).toContain('@deepseek-ai/dsh-client-ui-plugin-manager')
  })
})
