import type { Context } from '@deepseek-ai/cordis'
import type { MattPocockLiteInstaller } from '../src/lib/installer'
import type { Snapshot } from '../src/types'
import { describe, expect, it } from 'vitest'
import { createMattPocockLiteApi } from '../src/client/remote'
import { provideMattPocockLiteRemote } from '../src/remote'
import { REMOTE_NAMESPACE } from '../src/shared'

const snapshot: Snapshot = {
  source: { name: 'mattpocock/skills', url: '', installed: 'commit-1', latest: 'commit-1', outdated: false },
  skills: [{ name: 'tdd', description: 'Test-driven development', enabled: true, conflict: false }],
  conflicts: [],
  conflictsDismissed: true,
}

describe('host typert remote', () => {
  it('publishes the versioned direct-method metadata on the provided service', () => {
    const provided = new Map<string, unknown>()
    const installer = {} as MattPocockLiteInstaller
    const ctx = {
      provide(name: string, value: unknown): void {
        provided.set(name, value)
      },
    } as unknown as Context

    provideMattPocockLiteRemote(ctx, installer)

    const remote = provided.get(REMOTE_NAMESPACE) as object
    expect(remote).toBeDefined()
    expect(Reflect.get(remote, 'typertRemote')).toEqual({
      service: remote,
      serviceKey: REMOTE_NAMESPACE,
      namespace: REMOTE_NAMESPACE,
    })
    expect(Reflect.get(Object.getPrototypeOf(remote), '@deepseek-ai/dsh-typert-protocol/remote-methods')).toEqual({
      version: 1,
      methods: ['status', 'state', 'update', 'setEnabled', 'replaceLocal', 'replaceAllLocal', 'keepLocal'].map(method => ({
        method,
        invocation: { kind: 'direct' },
      })),
    })
  })

  it('delegates every remote method to the installer with its arguments', async () => {
    const calls: unknown[][] = []
    const installer = {
      snapshot: async (options: { check?: boolean }) => {
        calls.push(['snapshot', options])
        return snapshot
      },
      update: async () => {
        calls.push(['update'])
        return snapshot
      },
      setEnabled: async (name: string, enabled: boolean) => {
        calls.push(['setEnabled', name, enabled])
        return snapshot
      },
      replaceLocal: async (name: string) => {
        calls.push(['replaceLocal', name])
        return snapshot
      },
      replaceAllLocal: async () => {
        calls.push(['replaceAllLocal'])
        return snapshot
      },
      keepLocal: async () => {
        calls.push(['keepLocal'])
        return snapshot
      },
    } as unknown as MattPocockLiteInstaller
    const provided = new Map<string, unknown>()
    const ctx = {
      provide(name: string, value: unknown): void {
        provided.set(name, value)
      },
    } as unknown as Context

    provideMattPocockLiteRemote(ctx, installer)
    const remote = provided.get(REMOTE_NAMESPACE) as Record<string, (...args: unknown[]) => Promise<Snapshot>>

    await remote.status!()
    await remote.state!()
    await remote.update!()
    await remote.setEnabled!('tdd', false)
    await remote.replaceLocal!('tdd')
    await remote.replaceAllLocal!()
    await remote.keepLocal!()

    expect(calls).toEqual([
      ['snapshot', { check: true }],
      ['snapshot', { check: false }],
      ['update'],
      ['setEnabled', 'tdd', false],
      ['replaceLocal', 'tdd'],
      ['replaceAllLocal'],
      ['keepLocal'],
    ])
  })
})

describe('client remote caller', () => {
  it('calls the namespaced API endpoint for every method and unwraps the envelope', async () => {
    const calls: Array<{ path: string, endpoint: string, payload: { args: Record<string, unknown> } }> = []
    const ctx = {
      connection: {
        rpc: {
          async call(path: string, endpoint: string, payload: { args: Record<string, unknown> }) {
            calls.push({ path, endpoint, payload })
            return { ok: true, value: snapshot }
          },
        },
      },
    } as unknown as Context
    const api = createMattPocockLiteApi(ctx)

    expect(await api.status()).toEqual(snapshot)
    expect(await api.state()).toEqual(snapshot)
    expect(await api.update()).toEqual(snapshot)
    expect(await api.setEnabled('tdd', false)).toEqual(snapshot)
    expect(await api.replaceLocal('tdd')).toEqual(snapshot)
    expect(await api.replaceAllLocal()).toEqual(snapshot)
    expect(await api.keepLocal()).toEqual(snapshot)

    expect(calls).toEqual([
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/status`, payload: { args: {} } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/state`, payload: { args: {} } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/update`, payload: { args: {} } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/setEnabled`, payload: { args: { name: 'tdd', enabled: false } } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/replaceLocal`, payload: { args: { name: 'tdd' } } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/replaceAllLocal`, payload: { args: {} } },
      { path: '/api', endpoint: `${REMOTE_NAMESPACE}/keepLocal`, payload: { args: {} } },
    ])
  })

  it('surfaces the remote error message and rejects when the connection is missing', async () => {
    const failing = {
      connection: {
        rpc: {
          async call() {
            return { ok: false, error: { message: '未知技能：missing' } }
          },
        },
      },
    } as unknown as Context
    await expect(createMattPocockLiteApi(failing).setEnabled('missing', false)).rejects.toThrow('未知技能：missing')
    await expect(createMattPocockLiteApi({} as unknown as Context).status()).rejects.toThrow('连接服务不可用')
  })
})
