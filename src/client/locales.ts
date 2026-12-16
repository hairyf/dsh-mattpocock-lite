import type { KnownSkillName, SkillGroup } from '../catalogue'
import { SKILL_DESCRIPTIONS, SKILL_GROUP_LABELS, SKILL_GROUP_ORDER } from '../catalogue'

export const NS = 'mattpocockLite' as const

const uiZh = {
  'settings.label': 'Matt Pocock Lite 设置',
  'source.open': '在 GitHub 打开 {source}',
  'status.checking': '检查中…',
  'status.upToDate': '已是最新',
  'status.notInstalled': '未安装',
  'action.install': '安装',
  'action.installing': '安装中…',
  'action.update': '更新',
  'action.updating': '更新中…',
  'action.retry': '重试',
  'action.replaceLocal': '替换本地',
  'action.replacing': '替换中…',
  'conflict.label': '本地冲突',
  'switch.load': '加载 {skill}',
  'dialog.title': '本地技能冲突',
  'dialog.description': '检测到本地已安装的 Matt Pocock 技能与 dsh-mattpocock-lite 冲突。',
  'dialog.question': '是否替换本地？删除本地并改由 DSH Matt Pocock 插件管理。',
  'dialog.close': '关闭',
  'dialog.conflictsLabel': '冲突技能',
} as const

type UiKey = keyof typeof uiZh

const uiEn: Record<UiKey, string> = {
  'settings.label': 'Matt Pocock Lite settings',
  'source.open': 'Open {source} on GitHub',
  'status.checking': 'Checking…',
  'status.upToDate': 'Up to date',
  'status.notInstalled': 'Not installed',
  'action.install': 'Install',
  'action.installing': 'Installing…',
  'action.update': 'Update',
  'action.updating': 'Updating…',
  'action.retry': 'Retry',
  'action.replaceLocal': 'Replace local',
  'action.replacing': 'Replacing…',
  'conflict.label': 'Local conflict',
  'switch.load': 'Load {skill}',
  'dialog.title': 'Local skill conflict',
  'dialog.description': 'Locally installed Matt Pocock skills conflict with dsh-mattpocock-lite.',
  'dialog.question': 'Replace local copies? Delete them and let the DSH Matt Pocock plugin manage these skills.',
  'dialog.close': 'Close',
  'dialog.conflictsLabel': 'Conflicting skills',
}

export type SkillLocaleKey = `skill.${KnownSkillName}`
export type GroupLocaleKey = `group.${SkillGroup}`
export type MattPocockLiteKey = UiKey | SkillLocaleKey | GroupLocaleKey
export type MattPocockLiteTranslate = (key: MattPocockLiteKey, params?: Record<string, string | number>) => string

function buildDicts(language: 'zh' | 'en'): Record<MattPocockLiteKey, string> {
  const skills = Object.fromEntries(
    Object.entries(SKILL_DESCRIPTIONS).map(([name, text]) => [`skill.${name}`, text[language]]),
  ) as Record<SkillLocaleKey, string>
  const groups = Object.fromEntries(
    SKILL_GROUP_ORDER.map(group => [`group.${group}`, SKILL_GROUP_LABELS[group][language]]),
  ) as Record<GroupLocaleKey, string>
  return {
    ...(language === 'zh' ? uiZh : uiEn),
    ...groups,
    ...skills,
  } as Record<MattPocockLiteKey, string>
}

export const dicts = {
  zh: buildDicts('zh'),
  en: buildDicts('en'),
}

declare module '@deepseek-ai/dsh-client-ui-slots/client' {
  interface LocaleNamespaceMap {
    mattpocockLite: MattPocockLiteKey
  }
}
