import type { AllData } from './db'

export type ImportResult = { ok: true } | { ok: false; error: string }

const LAST_BACKUP_KEY = 'app-boxe-last-backup'

export function serializeBackup(data: AllData, now: Date = new Date()): string {
  return JSON.stringify(
    {
      app: 'app-boxe',
      version: 1,
      exportedAt: now.toISOString(),
      profile: data.profile ?? null,
      checks: data.checks,
      logs: data.logs,
      events: data.events,
      tests: data.tests,
      mobTests: data.mobTests,
    },
    null,
    2,
  )
}

type Rec = Record<string, unknown>
const isObj = (v: unknown): v is Rec =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const bool = (v: unknown): v is boolean => typeof v === 'boolean'
const str = (v: unknown): v is string => typeof v === 'string' && v.length > 0
const date = (v: unknown): boolean =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const hhmm = (v: unknown): boolean =>
  typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)
const range = (lo: number, hi: number) => (v: unknown) => num(v) && v >= lo && v <= hi
const oneOf = (...xs: string[]) => (v: unknown) => typeof v === 'string' && xs.includes(v)
const opt = (f: (v: unknown) => boolean) => (v: unknown) => v === undefined || f(v)
const arr = (f: (v: unknown) => boolean) => (v: unknown) => Array.isArray(v) && v.every(f)

/** Each key of `shape` must satisfy its checker. */
const shaped = (shape: Record<string, (v: unknown) => boolean>) => (v: unknown) =>
  isObj(v) && Object.entries(shape).every(([k, f]) => f(v[k]))

const pain = shaped({ zone: oneOf('main', 'epaule', 'autre'), score: num, note: opt((v) => typeof v === 'string') })
const sparring = shaped({
  rounds: num,
  intensity: range(1, 4),
  headContact: bool,
  firstAttacks: opt(num),
  guard: opt(range(0, 2)),
  distance: opt(range(0, 2)),
})
const checkOk = shaped({
  date,
  sleepH: num,
  muscle: range(1, 5),
  energy: range(1, 5),
  mood: range(1, 5),
  weightKg: opt(num),
  sick: bool,
  headSymptoms: bool,
  busyDay: bool,
  pains: arr(pain),
})
const level = (v: unknown) => v === 1 || v === 2 || v === 3
const mobOk = shaped({
  version: oneOf('express', 'quotidienne', 'approfondie'),
  level,
  done: arr(str),
  total: num,
  ease: opt(range(1, 5)),
  control: opt(range(1, 5)),
  hard: opt(arr(str)),
  note: opt((v) => typeof v === 'string'),
})
const logOk = shaped({
  id: str,
  date,
  origin: oneOf('club', 'solo'),
  templateCode: opt(str),
  durationMin: num,
  rpe: num,
  plannedRpe: opt(num),
  sparring: opt(sparring),
  pains: arr(pain),
  estimated: opt(bool),
  overrideOfLight: opt(oneOf('vert', 'orange', 'rouge', 'inconnu')),
  mob: opt(mobOk),
})
const mobResultOk = shaped({ g: opt(num), d: opt(num), v: opt(num) })
const mobTestOk = shaped({
  id: str,
  date,
  results: (v) => isObj(v) && Object.values(v).every(mobResultOk),
  note: opt((v) => typeof v === 'string'),
})
const eventOk = shaped({
  id: str,
  date,
  type: oneOf('points', 'abandon', 'ko', 'rsc_tete', 'perte_connaissance', 'blessure'),
  clearedByDoctor: opt(bool),
})
const testOk = shaped({
  id: str,
  date,
  kind: oneOf('1km', '3km', '5km', 'sac', 'rounds'),
  value: (v) => num(v) && v >= 0,
})
const soloEarliestOk = (v: unknown) =>
  isObj(v) && [1, 2, 3, 4, 5, 6, 7].every((d) => v[d] === null || hhmm(v[d]))
const profileOk = shaped({
  birthYear: num,
  startWeightKg: num,
  targetWeightKg: num,
  weightPlanStart: date,
  gainKgPerWeek: num,
  fightFormat: shaped({ rounds: num, roundSec: num, restSec: num }),
  clubSlots: arr(shaped({ weekday: range(1, 7), start: hhmm, end: hhmm })),
  soloEarliest: soloEarliestOk,
  restDay: range(1, 7),
  shoulderRestriction: bool,
  partnerAvailable: bool,
  startDate: opt(date),
  mobLevel: opt(level),
  mobLevelSince: opt(date),
})

function listError(v: unknown, ok: (x: unknown) => boolean, label: string): string | null {
  if (!Array.isArray(v)) return `Sauvegarde invalide : « ${label} » doit être une liste.`
  if (!v.every(ok)) return `Sauvegarde invalide : un élément de « ${label} » est incorrect.`
  return null
}

/** Validates fully; never touches storage. */
export function parseBackup(
  json: string,
): { ok: true; data: AllData } | { ok: false; error: string } {
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    return { ok: false, error: "Ce fichier n'est pas une sauvegarde lisible (JSON invalide)." }
  }
  if (!isObj(raw) || raw.app !== 'app-boxe') {
    return { ok: false, error: "Ce fichier n'est pas une sauvegarde de l'app boxe." }
  }
  if (raw.version !== 1) {
    return { ok: false, error: 'Version de sauvegarde non prise en charge.' }
  }
  const profile = raw.profile
  if (profile !== null && profile !== undefined && !profileOk(profile)) {
    return { ok: false, error: 'Sauvegarde invalide : le profil est incorrect.' }
  }
  const err =
    listError(raw.checks, checkOk, 'checks') ??
    listError(raw.logs, logOk, 'logs') ??
    listError(raw.events, eventOk, 'events') ??
    // Les sauvegardes d'avant les tests physiques n'ont pas cette liste.
    (raw.tests === undefined ? null : listError(raw.tests, testOk, 'tests')) ??
    // Ni celles d'avant les bilans de mobilité.
    (raw.mobTests === undefined ? null : listError(raw.mobTests, mobTestOk, 'mobTests'))
  if (err) return { ok: false, error: err }
  return {
    ok: true,
    data: {
      profile: (profile ?? undefined) as AllData['profile'],
      checks: raw.checks as AllData['checks'],
      logs: raw.logs as AllData['logs'],
      events: raw.events as AllData['events'],
      tests: (raw.tests ?? []) as AllData['tests'],
      mobTests: (raw.mobTests ?? []) as AllData['mobTests'],
    },
  }
}

export function lastBackupDate(): string | null {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY)
  } catch {
    return null
  }
}

export function setLastBackupDate(date: string): void {
  try {
    localStorage.setItem(LAST_BACKUP_KEY, date)
  } catch {
    /* storage unavailable */
  }
}
