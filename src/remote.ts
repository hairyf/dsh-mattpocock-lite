import type { Context } from '@deepseek-ai/cordis'
import type { MattPocockLiteInstaller } from './lib/installer'
import type { Snapshot } from './types'
import { REMOTE_NAMESPACE } from './shared'

const REMOTE_METHODS = '@deepseek-ai/dsh-typert-protocol/remote-methods'

export class MattPocockLiteRemote {
  constructor(private readonly installer: MattPocockLiteInstaller) {}

  status(): Promise<Snapshot> {
    return this.installer.snapshot({ check: true })
  }

  state(): Promise<Snapshot> {
    return this.installer.snapshot({ check: false })
  }

  update(): Promise<Snapshot> {
    return this.installer.update()
  }

  setEnabled(name: string, enabled: boolean): Promise<Snapshot> {
    return this.installer.setEnabled(name, enabled)
  }

  replaceLocal(name: string): Promise<Snapshot> {
    return this.installer.replaceLocal(name)
  }

  replaceAllLocal(): Promise<Snapshot> {
    return this.installer.replaceAllLocal()
  }

  keepLocal(): Promise<Snapshot> {
    return this.installer.keepLocal()
  }
}

const METHOD_NAMES = [
  'status',
  'state',
  'update',
  'setEnabled',
  'replaceLocal',
  'replaceAllLocal',
  'keepLocal',
] as const

export function provideMattPocockLiteRemote(ctx: Context, installer: MattPocockLiteInstaller): void {
  Object.defineProperty(MattPocockLiteRemote.prototype, REMOTE_METHODS, {
    value: Object.freeze({
      version: 1,
      methods: Object.freeze(METHOD_NAMES.map(method => Object.freeze({
        method,
        invocation: Object.freeze({ kind: 'direct' }),
      }))),
    }),
    enumerable: false,
    configurable: true,
    writable: false,
  })
  const remote = new MattPocockLiteRemote(installer)
  Reflect.set(remote, 'typertRemote', Object.freeze({
    service: remote,
    serviceKey: REMOTE_NAMESPACE,
    namespace: REMOTE_NAMESPACE,
  }))
  ctx.provide(REMOTE_NAMESPACE, remote)
}
