import type { Snapshot } from '../src/types'
import { describe, expect, it } from 'vitest'
import { SKILL_DESCRIPTIONS } from '../src/catalogue'
import { dicts } from '../src/client/locales'
import { createSkillAvailability } from '../src/client/state'
import { createMattPocockTriggerSource } from '../src/client/trigger-source'

type Translate = (key: string, params?: Record<string, string | number>) => string

const t: Translate = (key, params) => {
  let value = dicts.zh[key as keyof typeof dicts.zh] ?? key
  for (const [name, replacement] of Object.entries(params ?? {}))
    value = value.replaceAll(`{${name}}`, String(replacement))
  return value
}

function snapshot(enabled: Record<string, boolean> = {}): Snapshot {
  return {
    source: { name: 'mattpocock/skills', url: '', installed: null, latest: null, outdated: false },
    skills: Object.keys(SKILL_DESCRIPTIONS).map(name => ({
      name,
      description: '',
      enabled: enabled[name] ?? true,
      conflict: false,
    })),
    conflicts: [],
    conflictsDismissed: true,
  }
}

function request(query: string) {
  return { query, position: 'leading' as const, drilled: false, signal: new AbortController().signal }
}

describe('mattpocock slash trigger source', () => {
  it('maps every official skill into its localized command group', async () => {
    const availability = createSkillAvailability()
    availability.update(snapshot())
    const source = createMattPocockTriggerSource(t, availability, Promise.resolve())
    const rows = await source.candidates({ sessionId: 'session' } as never, request(''))
    expect(source.name).toBe('mattpocock')
    expect(source.order).toBe(-1)
    expect(source.showGroupTitle).toBe(false)
    expect(rows).toHaveLength(27)
    expect(rows[0]).toMatchObject({ name: 'ask-matt', section: '对齐与澄清', description: '按当前情况推荐合适的技能或流程' })
    expect(rows.find(row => row.name === 'tdd')).toMatchObject({
      section: '实现与调试',
      description: '测试先行，按红-绿-重构推进',
    })
    expect(rows.find(row => row.name === 'code-review')).toMatchObject({
      section: '设计与审查',
      description: '从代码标准与规格两条线并行审查改动',
    })
    expect(new Set(rows.map(row => row.section))).toEqual(new Set([
      '对齐与澄清',
      '规格与计划',
      '实现与调试',
      '设计与审查',
      '协作与写作',
      '设置',
    ]))
  })

  it('filters by command name or localized description and hides disabled skills', async () => {
    const availability = createSkillAvailability()
    availability.update(snapshot({ 'code-review': false }))
    const source = createMattPocockTriggerSource(t, availability, Promise.resolve())
    const filtered = await source.candidates({ sessionId: 'session' } as never, request('问卷'))
    expect(filtered.map(row => row.name)).toEqual(['to-questionnaire'])
    const rows = await source.candidates({ sessionId: 'session' } as never, request(''))
    expect(rows.some(row => row.name === 'code-review')).toBe(false)
    expect(rows).toHaveLength(26)
  })

  it('picks a row as a literal skill route for the official loader', async () => {
    const availability = createSkillAvailability()
    availability.update(snapshot())
    const source = createMattPocockTriggerSource(t, availability, Promise.resolve())
    const rows = await source.candidates({ sessionId: 'session' } as never, request(''))
    const tdd = rows.find(row => row.name === 'tdd')!
    expect(source.onPick({ candidate: tdd } as never)).toEqual({ text: '/tdd ' })
  })
})
