import type { MattPocockLiteApi } from '../src/client/remote'
import type { Snapshot } from '../src/types'
import { describe, expect, it } from 'vitest'
import { createSkillAvailability, trackSnapshots } from '../src/client/state'

function snapshot(skills: Array<{ name: string, enabled: boolean, conflict?: boolean }>): Snapshot {
  return {
    source: { name: 'mattpocock/skills', url: '', installed: 'commit', latest: 'commit', outdated: false },
    skills: skills.map(skill => ({
      name: skill.name,
      description: '',
      enabled: skill.enabled,
      conflict: skill.conflict ?? false,
    })),
    conflicts: skills.filter(skill => skill.conflict).map(skill => skill.name),
    conflictsDismissed: false,
  }
}

function fakeApi(initial: Snapshot): { api: MattPocockLiteApi, calls: string[] } {
  const calls: string[] = []
  let current = initial
  const api: MattPocockLiteApi = {
    status: async () => {
      calls.push('status')
      return current
    },
    state: async () => {
      calls.push('state')
      return current
    },
    update: async () => {
      calls.push('update')
      return current
    },
    setEnabled: async (name, enabled) => {
      calls.push(`setEnabled:${name}:${enabled}`)
      current = {
        ...current,
        skills: current.skills.map(skill => skill.name === name ? { ...skill, enabled } : skill),
      }
      return current
    },
    replaceLocal: async (name) => {
      calls.push(`replaceLocal:${name}`)
      current = {
        ...current,
        conflicts: current.conflicts.filter(item => item !== name),
        skills: current.skills.map(skill => skill.name === name ? { ...skill, conflict: false } : skill),
      }
      return current
    },
    replaceAllLocal: async () => {
      calls.push('replaceAllLocal')
      current = { ...current, conflicts: [], skills: current.skills.map(skill => ({ ...skill, conflict: false })) }
      return current
    },
    keepLocal: async () => {
      calls.push('keepLocal')
      return current
    },
  }
  return { api, calls }
}

describe('client skill availability', () => {
  it('makes enabled and conflicted skills available while hiding disabled ones', () => {
    const availability = createSkillAvailability()
    expect(availability.isAvailable('tdd')).toBe(false)

    availability.update(snapshot([
      { name: 'tdd', enabled: true },
      { name: 'grill-me', enabled: true, conflict: true },
      { name: 'prototype', enabled: false },
      { name: 'handoff', enabled: false, conflict: true },
    ]))

    expect(availability.isAvailable('tdd')).toBe(true)
    expect(availability.isAvailable('grill-me')).toBe(true)
    expect(availability.isAvailable('prototype')).toBe(false)
    expect(availability.isAvailable('handoff')).toBe(true)
    expect(availability.isAvailable('missing')).toBe(false)
  })

  it('replaces the availability set instead of merging stale names', () => {
    const availability = createSkillAvailability()
    availability.update(snapshot([{ name: 'tdd', enabled: true }]))
    availability.update(snapshot([{ name: 'tdd', enabled: false }, { name: 'prototype', enabled: true }]))
    expect(availability.isAvailable('tdd')).toBe(false)
    expect(availability.isAvailable('prototype')).toBe(true)
  })
})

describe('tracked snapshot API', () => {
  it('updates availability after every wrapped call and preserves arguments', async () => {
    const initial = snapshot([
      { name: 'tdd', enabled: true },
      { name: 'grill-me', enabled: true, conflict: true },
      { name: 'prototype', enabled: false },
    ])
    const { api, calls } = fakeApi(initial)
    const availability = createSkillAvailability()
    const tracked = trackSnapshots(api, availability)

    await tracked.status()
    expect(availability.isAvailable('tdd')).toBe(true)
    expect(availability.isAvailable('grill-me')).toBe(true)
    expect(availability.isAvailable('prototype')).toBe(false)

    await tracked.setEnabled('tdd', false)
    expect(availability.isAvailable('tdd')).toBe(false)

    await tracked.replaceLocal('grill-me')
    expect(availability.isAvailable('grill-me')).toBe(true)

    await tracked.state()
    await tracked.update()
    await tracked.keepLocal()
    expect(calls).toEqual([
      'status',
      'setEnabled:tdd:false',
      'replaceLocal:grill-me',
      'state',
      'update',
      'keepLocal',
    ])
  })

  it('does not update availability when the underlying call rejects', async () => {
    const base = snapshot([{ name: 'tdd', enabled: true }])
    const availability = createSkillAvailability()
    availability.update(base)
    const tracked = trackSnapshots({
      status: async () => base,
      state: async () => base,
      update: async () => base,
      setEnabled: async () => {
        throw new Error('rpc failed')
      },
      replaceLocal: async () => base,
      replaceAllLocal: async () => base,
      keepLocal: async () => base,
    }, availability)
    await expect(tracked.setEnabled('tdd', false)).rejects.toThrow('rpc failed')
    expect(availability.isAvailable('tdd')).toBe(true)
  })
})
