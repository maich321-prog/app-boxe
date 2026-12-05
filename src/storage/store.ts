import type { FitnessTest, MedicalEvent, MobilityTest, MorningCheck, Profile, SessionLog } from '../domain/types'
import { parseBackup, serializeBackup, type ImportResult } from './backup'
import * as db from './db'

export interface Store {
  getProfile(): Promise<Profile | undefined>
  saveProfile(p: Profile): Promise<void>
  listChecks(): Promise<MorningCheck[]>
  saveCheck(c: MorningCheck): Promise<void>
  listLogs(): Promise<SessionLog[]>
  saveLog(l: SessionLog): Promise<void>
  deleteLog(id: string): Promise<void>
  listEvents(): Promise<MedicalEvent[]>
  saveEvent(e: MedicalEvent): Promise<void>
  deleteEvent(id: string): Promise<void>
  listTests(): Promise<FitnessTest[]>
  saveTest(t: FitnessTest): Promise<void>
  deleteTest(id: string): Promise<void>
  listMobTests(): Promise<MobilityTest[]>
  saveMobTest(t: MobilityTest): Promise<void>
  deleteMobTest(id: string): Promise<void>
  exportBackup(): Promise<string>
  importBackup(json: string): Promise<ImportResult>
}

const WRITE_FAILED = "Impossible d'écrire la sauvegarde. Tes données actuelles sont intactes."

export async function createIdbStore(name: string = db.DEFAULT_DB_NAME): Promise<Store> {
  const d = await db.openDB(name)
  return {
    getProfile: () => db.getProfile(d),
    saveProfile: (p) => db.saveProfile(d, p),
    listChecks: () => db.listChecks(d),
    saveCheck: (c) => db.saveCheck(d, c),
    listLogs: () => db.listLogs(d),
    saveLog: (l) => db.saveLog(d, l),
    deleteLog: (id) => db.deleteLog(d, id),
    listEvents: () => db.listEvents(d),
    saveEvent: (e) => db.saveEvent(d, e),
    deleteEvent: (id) => db.deleteEvent(d, id),
    listTests: () => db.listTests(d),
    saveTest: (t) => db.saveTest(d, t),
    deleteTest: (id) => db.deleteTest(d, id),
    listMobTests: () => db.listMobTests(d),
    saveMobTest: (t) => db.saveMobTest(d, t),
    deleteMobTest: (id) => db.deleteMobTest(d, id),
    async exportBackup() {
      return serializeBackup(await db.readAll(d))
    },
    async importBackup(json) {
      const parsed = parseBackup(json)
      if (!parsed.ok) return parsed
      try {
        await db.replaceAll(d, parsed.data)
        return { ok: true }
      } catch {
        return { ok: false, error: WRITE_FAILED }
      }
    },
  }
}

export interface MemorySeed {
  profile?: Profile
  checks?: MorningCheck[]
  logs?: SessionLog[]
  events?: MedicalEvent[]
  tests?: FitnessTest[]
  mobTests?: MobilityTest[]
}

export function createMemoryStore(seed: MemorySeed = {}): Store {
  let profile = seed.profile
  const checks = new Map((seed.checks ?? []).map((c) => [c.date, c]))
  const logs = new Map((seed.logs ?? []).map((l) => [l.id, l]))
  const events = new Map((seed.events ?? []).map((e) => [e.id, e]))
  const tests = new Map((seed.tests ?? []).map((t) => [t.id, t]))
  const mobTests = new Map((seed.mobTests ?? []).map((t) => [t.id, t]))
  const sorted = <T>(m: Map<string, T>) =>
    [...m.entries()]
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([, v]) => structuredClone(v))
  return {
    getProfile: async () => (profile ? structuredClone(profile) : undefined),
    saveProfile: async (p) => {
      profile = structuredClone(p)
    },
    listChecks: async () => sorted(checks),
    saveCheck: async (c) => {
      checks.set(c.date, structuredClone(c))
    },
    listLogs: async () => sorted(logs),
    saveLog: async (l) => {
      logs.set(l.id, structuredClone(l))
    },
    deleteLog: async (id) => {
      logs.delete(id)
    },
    listEvents: async () => sorted(events),
    saveEvent: async (e) => {
      events.set(e.id, structuredClone(e))
    },
    deleteEvent: async (id) => {
      events.delete(id)
    },
    listTests: async () => sorted(tests),
    saveTest: async (t) => {
      tests.set(t.id, structuredClone(t))
    },
    deleteTest: async (id) => {
      tests.delete(id)
    },
    listMobTests: async () => sorted(mobTests),
    saveMobTest: async (t) => {
      mobTests.set(t.id, structuredClone(t))
    },
    deleteMobTest: async (id) => {
      mobTests.delete(id)
    },
    async exportBackup() {
      return serializeBackup({
        profile,
        checks: sorted(checks),
        logs: sorted(logs),
        events: sorted(events),
        tests: sorted(tests),
        mobTests: sorted(mobTests),
      })
    },
    async importBackup(json) {
      const parsed = parseBackup(json)
      if (!parsed.ok) return parsed
      profile = parsed.data.profile ?? profile
      checks.clear()
      logs.clear()
      events.clear()
      tests.clear()
      mobTests.clear()
      parsed.data.checks.forEach((c) => checks.set(c.date, c))
      parsed.data.logs.forEach((l) => logs.set(l.id, l))
      parsed.data.events.forEach((e) => events.set(e.id, e))
      parsed.data.tests.forEach((t) => tests.set(t.id, t))
      parsed.data.mobTests.forEach((t) => mobTests.set(t.id, t))
      return { ok: true }
    },
  }
}
