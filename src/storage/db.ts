import { addDays } from '../domain/dates'
import { openDB as idbOpen, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  FitnessTest,
  ISODate,
  MedicalEvent,
  MobilityTest,
  MorningCheck,
  Profile,
  SessionLog,
} from '../domain/types'

export const DEFAULT_DB_NAME = 'app-boxe'

interface BoxeSchema extends DBSchema {
  profile: { key: string; value: Profile }
  checks: { key: string; value: MorningCheck }
  logs: { key: string; value: SessionLog }
  events: { key: string; value: MedicalEvent }
  tests: { key: string; value: FitnessTest }
  mobTests: { key: string; value: MobilityTest }
}

export type DB = IDBPDatabase<BoxeSchema>

export interface AllData {
  profile: Profile | undefined
  checks: MorningCheck[]
  logs: SessionLog[]
  events: MedicalEvent[]
  tests: FitnessTest[]
  mobTests: MobilityTest[]
}

const PROFILE_KEY = 'main'

export function defaultProfile(today: ISODate): Profile {
  return {
    birthYear: 2008,
    startWeightKg: 58,
    targetWeightKg: 60,
    weightPlanStart: today,
    gainKgPerWeek: 0.25,
    fightFormat: { rounds: 3, roundSec: 180, restSec: 60 },
    clubSlots: [
      { weekday: 1, start: '18:00', end: '19:30' },
      { weekday: 3, start: '19:30', end: '21:00' },
      { weekday: 5, start: '19:30', end: '21:00' },
    ],
    soloEarliest: {
      1: '09:00',
      2: '09:00',
      3: '14:30',
      4: '13:30',
      5: '15:30',
      6: '09:00',
      7: null,
    },
    restDay: 7,
    shoulderRestriction: true,
    partnerAvailable: false,
    startDate: addDays(today, 1),
  }
}

export function openDB(name: string = DEFAULT_DB_NAME): Promise<DB> {
  return idbOpen<BoxeSchema>(name, 3, {
    // Migrations cumulatives : les données des versions précédentes sont gardées.
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        db.createObjectStore('profile')
        db.createObjectStore('checks', { keyPath: 'date' })
        db.createObjectStore('logs', { keyPath: 'id' })
        db.createObjectStore('events', { keyPath: 'id' })
      }
      if (oldVersion < 2) db.createObjectStore('tests', { keyPath: 'id' })
      if (oldVersion < 3) db.createObjectStore('mobTests', { keyPath: 'id' })
    },
    // Une version plus récente de l'app veut mettre la base à jour : on libère la base
    // et on recharge, pour ne jamais la bloquer (sinon l'autre fenêtre reste vide).
    blocking(_current, _next, event) {
      ;(event.target as IDBDatabase).close()
      if (typeof location !== 'undefined' && typeof location.reload === 'function') location.reload()
    },
  })
}

export const getProfile = (db: DB) => db.get('profile', PROFILE_KEY)
export const saveProfile = async (db: DB, p: Profile) => {
  await db.put('profile', p, PROFILE_KEY)
}
export const listChecks = (db: DB) => db.getAll('checks')
export const saveCheck = async (db: DB, c: MorningCheck) => {
  await db.put('checks', c)
}
export const listLogs = (db: DB) => db.getAll('logs')
export const saveLog = async (db: DB, l: SessionLog) => {
  await db.put('logs', l)
}
export const deleteLog = (db: DB, id: string) => db.delete('logs', id)
export const listEvents = (db: DB) => db.getAll('events')
export const deleteEvent = (db: DB, id: string) => db.delete('events', id)
export const saveEvent = async (db: DB, e: MedicalEvent) => {
  await db.put('events', e)
}

export const listTests = (db: DB) => db.getAll('tests')
export const saveTest = async (db: DB, t: FitnessTest) => {
  await db.put('tests', t)
}
export const deleteTest = (db: DB, id: string) => db.delete('tests', id)

export const listMobTests = (db: DB) => db.getAll('mobTests')
export const saveMobTest = async (db: DB, t: MobilityTest) => {
  await db.put('mobTests', t)
}
export const deleteMobTest = (db: DB, id: string) => db.delete('mobTests', id)

export async function readAll(db: DB): Promise<AllData> {
  const tx = db.transaction(['profile', 'checks', 'logs', 'events', 'tests', 'mobTests'], 'readonly')
  const [profile, checks, logs, events, tests, mobTests] = await Promise.all([
    tx.objectStore('profile').get(PROFILE_KEY),
    tx.objectStore('checks').getAll(),
    tx.objectStore('logs').getAll(),
    tx.objectStore('events').getAll(),
    tx.objectStore('tests').getAll(),
    tx.objectStore('mobTests').getAll(),
    tx.done,
  ])
  return { profile, checks, logs, events, tests, mobTests }
}

/**
 * Replace everything in a single transaction: all or nothing.
 * A missing profile in `data` keeps the existing one.
 */
export async function replaceAll(db: DB, data: AllData): Promise<void> {
  const tx = db.transaction(['profile', 'checks', 'logs', 'events', 'tests', 'mobTests'], 'readwrite')
  tx.done.catch(() => {})
  try {
    const profile = tx.objectStore('profile')
    const checks = tx.objectStore('checks')
    const logs = tx.objectStore('logs')
    const events = tx.objectStore('events')
    const tests = tx.objectStore('tests')
    const mobTests = tx.objectStore('mobTests')
    const ops: Promise<unknown>[] = []
    // Swallow per-request rejections: a failure surfaces through the first
    // rejection (or a synchronous throw) and the abort below.
    const q = (p: Promise<unknown>) => {
      p.catch(() => {})
      ops.push(p)
    }
    q(checks.clear())
    q(logs.clear())
    q(events.clear())
    q(tests.clear())
    q(mobTests.clear())
    if (data.profile) q(profile.put(data.profile, PROFILE_KEY))
    for (const c of data.checks) q(checks.put(c))
    for (const l of data.logs) q(logs.put(l))
    for (const e of data.events) q(events.put(e))
    for (const t of data.tests) q(tests.put(t))
    for (const t of data.mobTests) q(mobTests.put(t))
    await Promise.all(ops)
  } catch (err) {
    try {
      tx.abort()
    } catch {
      /* already finished */
    }
    throw err
  }
  await tx.done
}
