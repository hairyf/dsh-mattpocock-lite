import { describe, expect, it } from 'vitest'
import { dicts } from '../src/client/locales'

describe('plugin locale dictionaries', () => {
  it('keeps zh and en keys aligned', () => {
    expect(Object.keys(dicts.zh).sort()).toEqual(Object.keys(dicts.en).sort())
  })

  it('localizes command and settings descriptions per language', () => {
    expect(dicts.zh['skill.grill-with-docs']).toBe('边追问边写 ADR 与术语表')
    expect(dicts.en['skill.grill-with-docs']).toBe('Grill a plan while writing ADRs and a glossary')
    expect(dicts.zh['skill.code-review']).toBe('从代码标准与规格两条线并行审查改动')
    expect(dicts.en['skill.code-review']).toBe('Review changes against standards and spec in parallel')
    expect(dicts.zh['group.design']).toBe('设计与审查')
    expect(dicts.en['group.design']).toBe('Design and review')
  })

  it('uses the single-action conflict wording', () => {
    expect(dicts.zh['dialog.question']).toBe('是否替换本地？删除本地并改由 DSH Matt Pocock 插件管理。')
    expect(dicts.zh['action.replaceLocal']).toBe('替换本地')
    expect(dicts.zh['dialog.title']).toBe('本地技能冲突')
    expect(dicts.en['dialog.description']).toBe('Locally installed Matt Pocock skills conflict with dsh-mattpocock-lite.')
  })
})
