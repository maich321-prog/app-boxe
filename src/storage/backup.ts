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
    },
    null,
    2,
  )
}

type Rec = Record<string, unknown>
const isObj = (v: unknown): v is Rec =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const PROFILE_KEYS = [
  'birthYear',
  'startWeightKg',
  'targetWeightKg',
  'weightPlanStart',
  'gainKgPerWeek',
  'fightFormat',
  'clubSlots',
  'soloEarliest',
  'restDay',
  'shoulderRestriction',
  'partnerAvailable',
]

function arrayWithKeys(v: unknown, keys: string[], label: string): string | null {
  if (!Array.isArray(v)) return `Sauvegarde invalide : « ${label} » doit être une liste.`
  for (const item of v) {
    if (!isObj(item) || keys.some((k) => !(k in item) || item[k] === undefined)) {
      return `Sauvegarde invalide : un élément de « ${label} » est incomplet.`
    }
  }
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
  if (profile !== null && profile !== undefined) {
    if (!isObj(profile) || PROFILE_KEYS.some((k) => !(k in profile))) {
      return { ok: false, error: 'Sauvegarde invalide : le profil est incomplet.' }
    }
  }
  const err =
    arrayWithKeys(raw.checks, ['date', 'sleepH', 'pains'], 'checks') ??
    arrayWithKeys(raw.logs, ['id', 'date', 'origin', 'durationMin', 'rpe', 'pains'], 'logs') ??
    arrayWithKeys(raw.events, ['id', 'date', 'type'], 'events')
  if (err) return { ok: false, error: err }
  return {
    ok: true,
    data: {
      profile: (profile ?? undefined) as AllData['profile'],
      checks: raw.checks as AllData['checks'],
      logs: raw.logs as AllData['logs'],
      events: raw.events as AllData['events'],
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
