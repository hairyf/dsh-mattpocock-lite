export type SkillGroup = 'align' | 'plan' | 'build' | 'design' | 'workflow' | 'setup' | 'other'

export interface LocalizedSkillText {
  readonly zh: string
  readonly en: string
}

export const SKILL_GROUP_ORDER: readonly SkillGroup[] = [
  'align',
  'plan',
  'build',
  'design',
  'workflow',
  'setup',
  'other',
]

export const SKILL_GROUP_LABELS: Record<SkillGroup, LocalizedSkillText> = {
  align: { zh: '对齐与澄清', en: 'Align and clarify' },
  plan: { zh: '规格与计划', en: 'Specs and planning' },
  build: { zh: '实现与调试', en: 'Build and debug' },
  design: { zh: '设计与审查', en: 'Design and review' },
  workflow: { zh: '协作与写作', en: 'Workflow and writing' },
  setup: { zh: '设置', en: 'Setup' },
  other: { zh: '其他', en: 'Other' },
}

const SKILL_GROUP_MAP: Record<string, SkillGroup> = {
  'ask-matt': 'align',
  'grill-me': 'align',
  'grilling': 'align',
  'grill-with-docs': 'align',
  'to-questionnaire': 'align',

  'to-spec': 'plan',
  'to-tickets': 'plan',
  'triage': 'plan',
  'wayfinder': 'plan',

  'implement': 'build',
  'implement-spec': 'build',
  'tdd': 'build',
  'diagnosing-bugs': 'build',
  'prototype': 'build',
  'research': 'build',
  'wizard': 'build',

  'codebase-design': 'design',
  'domain-modeling': 'design',
  'improve-codebase-architecture': 'design',
  'code-review': 'design',
  'pr': 'design',

  'handoff': 'workflow',
  'retro': 'workflow',
  'teach': 'workflow',
  'wait-what': 'workflow',
  'writing-for-agents': 'workflow',

  'setup-matt-pocock-skills': 'setup',
}

export const SKILL_DESCRIPTIONS = {
  'ask-matt': {
    zh: '按当前情况推荐合适的技能或流程',
    en: 'Route to the right skill or flow for your situation',
  },
  'grill-me': {
    zh: '用连续追问把计划或想法问清楚',
    en: 'Interview you relentlessly to sharpen a plan or design',
  },
  'grilling': {
    zh: '用分轮追问压测计划、决策或想法',
    en: 'Stress-test a plan, decision, or idea with relentless questions',
  },
  'grill-with-docs': {
    zh: '边追问边写 ADR 与术语表',
    en: 'Grill a plan while writing ADRs and a glossary',
  },
  'to-questionnaire': {
    zh: '把答不出的决策写成给他人填写的问卷',
    en: 'Turn a decision you cannot answer into a questionnaire for someone else',
  },

  'to-spec': {
    zh: '把当前对话整理成规格并发布到 issue tracker',
    en: 'Turn the conversation into a spec on the issue tracker',
  },
  'to-tickets': {
    zh: '把计划或规格拆成带阻塞关系的 tracer-bullet 工单',
    en: 'Break a plan or spec into tracer-bullet tickets with blocking edges',
  },
  'triage': {
    zh: '分类、核实 issue 与 PR 并写出可交给智能体的简报',
    en: 'Move issues and PRs through triage roles into agent-ready briefs',
  },
  'wayfinder': {
    zh: '为跨会话大任务建立决策地图',
    en: 'Map huge multi-session work as decision tickets on the issue tracker',
  },

  'implement': {
    zh: '按规格或工单实现，配合 TDD 与代码审查',
    en: 'Implement planned work from a spec or tickets with TDD and review',
  },
  'implement-spec': {
    zh: '按任务图并行实现整份规格并合入集成分支',
    en: 'Implement a whole spec through a task graph on an integration branch',
  },
  'tdd': {
    zh: '测试先行，按红-绿-重构推进',
    en: 'Drive delivery test-first through red, green, refactor',
  },
  'diagnosing-bugs': {
    zh: '先建立可复现反馈环，再诊断疑难 bug 与性能回归',
    en: 'Build a tight feedback loop, then diagnose hard bugs and regressions',
  },
  'prototype': {
    zh: '用一次性原型回答一个设计问题',
    en: 'Answer one design question with a throwaway prototype',
  },
  'research': {
    zh: '委派后台子代理查一手资料并写出带引用的文档',
    en: 'Delegate primary-source research into a cited Markdown document',
  },
  'wizard': {
    zh: '生成交互式 bash 向导，带用户完成只能由人做的步骤',
    en: 'Generate an interactive bash wizard for steps only a human can do',
  },

  'codebase-design': {
    zh: '深层模块设计的统一词汇与原则',
    en: 'Shared vocabulary and principles for deep module design',
  },
  'domain-modeling': {
    zh: '持续打磨领域语言，并更新术语表与 ADR',
    en: 'Sharpen the domain model and write GLOSSARY.md and ADRs',
  },
  'improve-codebase-architecture': {
    zh: '扫描代码库的深化机会并生成 HTML 报告',
    en: 'Survey a codebase for deepening opportunities and output an HTML report',
  },
  'code-review': {
    zh: '从代码标准与规格两条线并行审查改动',
    en: 'Review changes against standards and spec in parallel',
  },
  'pr': {
    zh: '按摘要、证据与合并风险组织 PR 说明',
    en: 'Shape a PR body with summary, evidence, and merge risk',
  },

  'handoff': {
    zh: '把当前对话压缩成交接文档，交给另一个智能体',
    en: 'Compress the conversation into a handoff document for another agent',
  },
  'retro': {
    zh: '基于编码会话复盘智能体工作环境的改进建议',
    en: 'Retrospect on a coding session and suggest environment improvements',
  },
  'teach': {
    zh: '把当前工作区当作教学空间，教授一个新技能或概念',
    en: 'Teach a new skill or concept within this workspace',
  },
  'wait-what': {
    zh: '让助手换种说法重讲上一条消息，补齐上下文',
    en: 'Re-pitch the last message when it did not land',
  },
  'writing-for-agents': {
    zh: '写给智能体看的文档写作指南',
    en: 'Write documents for agents, including skills and AGENTS.md',
  },

  'setup-matt-pocock-skills': {
    zh: '一次配置仓库的 issue tracker、triage 标签与文档布局',
    en: 'Configure the repo issue tracker, triage labels, and docs layout',
  },
} satisfies Record<string, LocalizedSkillText>

export type KnownSkillName = keyof typeof SKILL_DESCRIPTIONS

export const SKILL_NAMES = Object.keys(SKILL_DESCRIPTIONS) as KnownSkillName[]

export function skillGroup(name: string): SkillGroup {
  return SKILL_GROUP_MAP[name] ?? 'other'
}

export function isKnownSkill(name: string): name is KnownSkillName {
  return Object.hasOwn(SKILL_DESCRIPTIONS, name)
}

export function orderedSkillNames(): KnownSkillName[] {
  const groupIndex = new Map<SkillGroup, number>(SKILL_GROUP_ORDER.map((group, index) => [group, index]))
  return [...SKILL_NAMES].sort((left, right) => {
    const groupDelta = (groupIndex.get(skillGroup(left)) ?? 0) - (groupIndex.get(skillGroup(right)) ?? 0)
    return groupDelta !== 0 ? groupDelta : left.localeCompare(right)
  })
}

export function groupSkills<T extends { name: string }>(skills: readonly T[]): Array<{ group: SkillGroup, skills: T[] }> {
  const byGroup = new Map<SkillGroup, T[]>()
  for (const skill of skills) {
    const group = skillGroup(skill.name)
    const bucket = byGroup.get(group)
    if (bucket === undefined)
      byGroup.set(group, [skill])
    else
      bucket.push(skill)
  }
  return SKILL_GROUP_ORDER
    .filter(group => byGroup.has(group))
    .map(group => ({
      group,
      skills: [...byGroup.get(group)!].sort((left, right) => left.name.localeCompare(right.name)),
    }))
}
