import { describe, expect, it } from 'vitest'
import {
  groupSkills,
  isKnownSkill,
  orderedSkillNames,
  SKILL_DESCRIPTIONS,
  SKILL_GROUP_LABELS,
  SKILL_GROUP_ORDER,
  skillGroup,
} from '../src/catalogue'

const officialSkills = [
  'ask-matt',
  'diagnosing-bugs',
  'grill-with-docs',
  'triage',
  'improve-codebase-architecture',
  'setup-matt-pocock-skills',
  'tdd',
  'to-spec',
  'to-tickets',
  'wayfinder',
  'implement',
  'implement-spec',
  'prototype',
  'research',
  'domain-modeling',
  'codebase-design',
  'code-review',
  'pr',
  'retro',
  'wizard',
  'grill-me',
  'grilling',
  'handoff',
  'teach',
  'to-questionnaire',
  'wait-what',
  'writing-for-agents',
]

describe('skill catalogue', () => {
  it('maps official skills to functional groups', () => {
    expect(skillGroup('ask-matt')).toBe('align')
    expect(skillGroup('to-spec')).toBe('plan')
    expect(skillGroup('tdd')).toBe('build')
    expect(skillGroup('code-review')).toBe('design')
    expect(skillGroup('writing-for-agents')).toBe('workflow')
    expect(skillGroup('setup-matt-pocock-skills')).toBe('setup')
    expect(skillGroup('unknown-future-skill')).toBe('other')
  })

  it('provides concise zh and en summaries instead of upstream prose', () => {
    expect(SKILL_DESCRIPTIONS['ask-matt']).toEqual({
      zh: '按当前情况推荐合适的技能或流程',
      en: 'Route to the right skill or flow for your situation',
    })
    expect(SKILL_DESCRIPTIONS.tdd).toEqual({
      zh: '测试先行，按红-绿-重构推进',
      en: 'Drive delivery test-first through red, green, refactor',
    })
    expect(isKnownSkill('code-review')).toBe(true)
    expect(isKnownSkill('unknown-future-skill')).toBe(false)
  })

  it('covers every skill in the official plugin manifest', () => {
    expect(Object.keys(SKILL_DESCRIPTIONS).sort()).toEqual([...officialSkills].sort())
    for (const [name, text] of Object.entries(SKILL_DESCRIPTIONS)) {
      expect(isKnownSkill(name)).toBe(true)
      expect(text.zh).toMatch(/[\u4E00-\u9FFF]/u)
      expect(text.en).toMatch(/[A-Za-z]/u)
    }
    for (const group of SKILL_GROUP_ORDER) {
      expect(SKILL_GROUP_LABELS[group].zh.length).toBeGreaterThan(0)
      expect(SKILL_GROUP_LABELS[group].en.length).toBeGreaterThan(0)
    }
  })

  it('orders commands by functional group and name', () => {
    const ordered = orderedSkillNames()
    expect(ordered).toHaveLength(27)
    expect(ordered[0]).toBe('ask-matt')
    expect(ordered[ordered.length - 1]).toBe('setup-matt-pocock-skills')
    const groupIndex = new Map(SKILL_GROUP_ORDER.map((group, index) => [group, index]))
    const groupPositions = ordered.map(name => groupIndex.get(skillGroup(name)) ?? 0)
    expect(groupPositions).toEqual([...groupPositions].sort((left, right) => left - right))
  })

  it('groups skills in the fixed display order and sorts names inside a group', () => {
    const skills = [
      { name: 'tdd' },
      { name: 'ask-matt' },
      { name: 'code-review' },
      { name: 'handoff' },
      { name: 'grill-me' },
      { name: 'setup-matt-pocock-skills' },
    ]
    const groups = groupSkills(skills)
    expect(groups.map(group => group.group)).toEqual(['align', 'build', 'design', 'workflow', 'setup'])
    expect(groups[0]!.skills.map(skill => skill.name)).toEqual(['ask-matt', 'grill-me'])
  })
})
