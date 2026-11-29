// Mobilité du matin : cycle de 7 routines (MOB1…MOB7), une par matin.
import type { ISODate, Profile, SessionLog } from './types'

export function isMobilityCode(code: string | undefined): boolean {
  return !!code && code.startsWith('MOB')
}

export const isMobilityLog = (l: SessionLog): boolean => isMobilityCode(l.templateCode)

/** Les séances d'entraînement : la mobilité du matin n'est pas comptée (série, charge, règles du planificateur). */
export function trainingLogs(logs: SessionLog[]): SessionLog[] {
  return logs.filter((l) => !isMobilityLog(l))
}

/**
 * Routine du jour (1 à 7) : on avance d'un cran à chaque routine MOB notée depuis le début du programme.
 * Un matin sauté ne saute donc pas de routine.
 */
export function mobilityDay(_today: ISODate, profile: Profile, logs: SessionLog[]): number {
  const done = logs.filter((l) => isMobilityLog(l) && (!profile.startDate || l.date >= profile.startDate)).length
  return (done % 7) + 1
}
