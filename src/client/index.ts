import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-locale/client'
import type {} from '@deepseek-ai/dsh-client-ui-input-trigger/client'
import type {} from '@deepseek-ai/dsh-client-ui-layout/client'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { PACKAGE_NAME } from '../shared'
import { MattPocockLiteConflictPrompt } from './conflict-dialog'
import { dicts, NS } from './locales'
import { createMattPocockLiteApi } from './remote'
import { MattPocockLiteSettings } from './settings-page'
import { createSkillAvailability, trackSnapshots } from './state'
import { mountStyles } from './styles'
import { createMattPocockTriggerSource } from './trigger-source'

export const inject = ['slots', 'connection', 'locale', 'inputTriggers']

export function apply(ctx: Context): void {
  ctx.effect(mountStyles)
  ctx.effect(() => ctx.locale.register(NS, dicts), 'mattpocock-lite: locale')
  const t = ctx.locale.bind(NS)
  const availability = createSkillAvailability()
  const api = trackSnapshots(createMattPocockLiteApi(ctx), availability)
  const ready = api.state().then(() => undefined, () => undefined)
  const source = createMattPocockTriggerSource(t, availability, ready)
  ctx.effect(() => ctx.inputTriggers.registerSource(source), 'mattpocock-lite: slash source')

  ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
    name: 'plugins.bundle.config',
    key: PACKAGE_NAME,
    locale: NS,
    inject: () => ({ api }),
  }, MattPocockLiteSettings))
  ctx.slots.inject('shell.overlay', () => ctx.slots.register({
    name: 'shell.overlay',
    id: 'mattpocock-lite.conflicts',
    locale: NS,
    inject: () => ({ api }),
  }, MattPocockLiteConflictPrompt))
}
