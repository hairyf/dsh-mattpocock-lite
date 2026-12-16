import { describe, expect, it } from 'vitest'
import { parseSkillFile } from '../src/lib/frontmatter'

describe('skill frontmatter', () => {
  it('parses quoted descriptions and invocation flags', () => {
    const metadata = parseSkillFile([
      '---',
      'name: code-review',
      'description: "Use when the user asks to \\"review since X\\"."',
      'disable-model-invocation: true',
      '---',
      '',
      '# Code Review',
    ].join('\n'))
    expect(metadata).toEqual({
      name: 'code-review',
      description: 'Use when the user asks to "review since X".',
      modelInvocable: false,
      userInvocable: true,
    })
  })

  it('parses folded block descriptions', () => {
    const metadata = parseSkillFile([
      '---',
      'name: grill-with-docs',
      'description: >-',
      '  A relentless interview to sharpen a plan or design.',
      '  It also writes ADRs and a glossary as we go.',
      'disable-model-invocation: true',
      '---',
    ].join('\n'))
    expect(metadata?.description).toBe('A relentless interview to sharpen a plan or design. It also writes ADRs and a glossary as we go.')
    expect(metadata?.modelInvocable).toBe(false)
  })

  it('accepts the YAML boolean spellings DeepSeek Harness accepts', () => {
    const metadata = parseSkillFile([
      '---',
      'name: sample',
      'description: Sample',
      'disable-model-invocation: yes',
      'user-invocable: off',
      '---',
    ].join('\n'))
    expect(metadata).toMatchObject({ modelInvocable: false, userInvocable: false })
  })

  it('treats omitted invocation keys as allowed', () => {
    const metadata = parseSkillFile([
      '---',
      'name: tdd',
      'description: Test-driven development.',
      '---',
    ].join('\n'))
    expect(metadata).toMatchObject({ modelInvocable: true, userInvocable: true })
  })

  it('rejects invalid invocation values and files without frontmatter', () => {
    expect(parseSkillFile('---\nname: bad\ndescription: Bad\ndisable-model-invocation: sometimes\n---')).toBeNull()
    expect(parseSkillFile('# no frontmatter')).toBeNull()
    expect(parseSkillFile('---\nname: missing-description\n---')).toBeNull()
  })
})
