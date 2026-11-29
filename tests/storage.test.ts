import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import type { MedicalEvent, MorningCheck, SessionLog } from '../src/domain/types'
import { lastBackupDate, setLastBackupDate } from '../src/storage/backup'
import { defaultProfile, openDB, readAll, replaceAll, saveLog } from '../src/storage/db'
import { createIdbStore, createMemoryStore, type Store } from '../src/storage/store'

const check: MorningCheck = {
  date: '2026-11-29', sleepH: 8, muscle: 2, energy: 4, mood: 4, weightKg: 58.2,
  sick: false, headSymptoms: false, busyDay: false, pains: [{ zone: 'epaule', score: 2 }],
}
const log: SessionLog = {
  id: 'l1', date: '2026-11-28', origin: 'club', durationMin: 90, rpe: 7, pains: [],
}
const event: MedicalEvent = { id: 'e1', date: '2026-11-28', type: 'points' }

const B = (over: Record<string, unknown>) =>
  JSON.stringify({ app: 'app-boxe', version: 1, profile: null, checks: [], logs: [], events: [], ...over })

let n = 0
const factories: Record<string, () => Promise<Store>> = {
  idb: () => createIdbStore(`test-db-${++n}`),
  memory: async () => createMemoryStore(),
}

describe('defaultProfile', () => {
  it('uses today as weightPlanStart and the agreed values', () => {
    const p = defaultProfile('2026-12-01')
    expect(p.weightPlanStart).toBe('2026-12-01')
    expect(p.birthYear).toBe(2008)
    expect(p.startWeightKg).toBe(58)
    expect(p.targetWeightKg).toBe(60)
    expect(p.gainKgPerWeek).toBe(0.25)
    expect(p.fightFormat).toEqual({ rounds: 3, roundSec: 180, restSec: 60 })
    expect(p.clubSlots).toHaveLength(3)
    expect(p.soloEarliest[7]).toBeNull()
    expect(p.soloEarliest[3]).toBe('14:30')
    expect(p.restDay).toBe(7)
    expect(p.shoulderRestriction).toBe(true)
    expect(p.partnerAvailable).toBe(false)
  })
})

describe.each(Object.keys(factories))('Store contract (%s)', (kind) => {
  let store: Store
  beforeEach(async () => {
    store = await factories[kind]()
  })

  it('round-trips profile, checks, logs, events', async () => {
    expect(await store.getProfile()).toBeUndefined()
    const p = defaultProfile('2026-11-29')
    await store.saveProfile(p)
    await store.saveCheck(check)
    await store.saveLog(log)
    await store.saveEvent(event)
    expect(await store.getProfile()).toEqual(p)
    expect(await store.listChecks()).toEqual([check])
    expect(await store.listLogs()).toEqual([log])
    expect(await store.listEvents()).toEqual([event])
  })

  it('overwrites by key and deletes logs', async () => {
    await store.saveCheck(check)
    await store.saveCheck({ ...check, energy: 1 })
    expect(await store.listChecks()).toHaveLength(1)
    await store.saveLog(log)
    await store.deleteLog('l1')
    expect(await store.listLogs()).toEqual([])
  })

  it('deletes events by id', async () => {
    await store.saveEvent(event)
    await store.saveEvent({ ...event, id: 'e2', type: 'blessure' })
    await store.deleteEvent('e1')
    expect((await store.listEvents()).map((e) => e.id)).toEqual(['e2'])
  })

  it('export then import into an empty store restores the same data', async () => {
    const p = defaultProfile('2026-11-29')
    await store.saveProfile(p)
    await store.saveCheck(check)
    await store.saveLog(log)
    await store.saveEvent(event)
    const json = await store.exportBackup()
    const parsed = JSON.parse(json)
    expect(parsed.app).toBe('app-boxe')
    expect(parsed.version).toBe(1)
    expect(typeof parsed.exportedAt).toBe('string')

    const other = await factories[kind]()
    expect(await other.importBackup(json)).toEqual({ ok: true })
    expect(await other.getProfile()).toEqual(p)
    expect(await other.listChecks()).toEqual([check])
    expect(await other.listLogs()).toEqual([log])
    expect(await other.listEvents()).toEqual([event])
  })

  it('import replaces existing data', async () => {
    const src = await factories[kind]()
    await src.saveProfile(defaultProfile('2026-11-29'))
    const json = await src.exportBackup()
    await store.saveLog(log)
    expect(await store.importBackup(json)).toEqual({ ok: true })
    expect(await store.listLogs()).toEqual([])
  })

  it.each([
    ['wrong app', '{"foo":1}'],
    ['invalid JSON', 'pas du json {'],
    ['wrong version', '{"app":"app-boxe","version":2,"profile":null,"checks":[],"logs":[],"events":[]}'],
    ['logs not array', '{"app":"app-boxe","version":1,"profile":null,"checks":[],"logs":{},"events":[]}'],
    ['log missing keys', '{"app":"app-boxe","version":1,"profile":null,"checks":[],"logs":[{"id":"x"}],"events":[]}'],
    ['log id null', B({ logs: [{ ...log, id: null }] })],
    ['log id object', B({ logs: [{ ...log, id: {} }] })],
    ['log id true', B({ logs: [{ ...log, id: true }] })],
    ['check date null', B({ checks: [{ ...check, date: null }] })],
    ['check date object', B({ checks: [{ ...check, date: {} }] })],
    ['bad date format', B({ logs: [{ ...log, date: '29/11/2026' }] })],
    ['rpe string', B({ logs: [{ ...log, rpe: '7' }] })],
    ['duration NaN as null', B({ logs: [{ ...log, durationMin: null }] })],
    ['muscle out of range', B({ checks: [{ ...check, muscle: 9 }] })],
    ['weight string', B({ checks: [{ ...check, weightKg: 'x' }] })],
    ['pains not array', B({ logs: [{ ...log, pains: 'non' }] })],
    ['pain bad zone', B({ logs: [{ ...log, pains: [{ zone: 'dos', score: 1 }] }] })],
    ['sparring bad shape', B({ logs: [{ ...log, sparring: { rounds: 'a' } }] })],
    ['event bad type', B({ events: [{ ...event, type: 'chute' }] })],
    ['profile bad weekday', B({ profile: { ...defaultProfile('2026-11-29'), restDay: 9 } })],
    ['profile bad slot', B({ profile: { ...defaultProfile('2026-11-29'), clubSlots: [{ weekday: 1, start: '6h', end: '19:30' }] } })],
    ['profile missing solo day', B({ profile: { ...defaultProfile('2026-11-29'), soloEarliest: { 1: '09:00' } } })],
    ['profile bool as string', B({ profile: { ...defaultProfile('2026-11-29'), partnerAvailable: 'non' } })],
  ])('rejects %s with a French error and leaves data untouched', async (_n, bad) => {
    await store.saveLog(log)
    await store.saveCheck(check)
    const res = await store.importBackup(bad)
    expect(res.ok).toBe(false)
    if (!res.ok) expect(res.error).toMatch(/sauvegarde|fichier|Version/i)
    expect(await store.listLogs()).toEqual([log])
    expect(await store.listChecks()).toEqual([check])
  })

  it('import with profile null keeps the existing profile', async () => {
    const p = defaultProfile('2026-11-29')
    await store.saveProfile(p)
    await store.saveLog(log)
    expect(await store.importBackup(B({ logs: [] }))).toEqual({ ok: true })
    expect(await store.getProfile()).toEqual(p)
    expect(await store.listLogs()).toEqual([])
  })
})

describe('last backup date', () => {
  it('is null until set, then persists in localStorage', () => {
    localStorage.clear()
    expect(lastBackupDate()).toBeNull()
    setLastBackupDate('2026-11-29')
    expect(lastBackupDate()).toBe('2026-11-29')
    expect(localStorage.getItem('app-boxe-last-backup')).toBe('2026-11-29')
  })
})

describe('replaceAll atomicity (bypassing validation)', () => {
  it('leaves existing data untouched when a put throws on an invalid key', async () => {
    const d = await openDB('test-db-atomic')
    await saveLog(d, log)
    const bad = { profile: undefined, checks: [], logs: [{ ...log, id: null } as never], events: [] }
    await expect(replaceAll(d, bad)).rejects.toBeDefined()
    expect((await readAll(d)).logs).toEqual([log])
  })
})
