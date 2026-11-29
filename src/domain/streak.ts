// Série de jours d'entraînement : jours d'affilée avec au moins une séance notée.
import { addDays, weekdayOf } from './dates'
import { trainingLogs } from './mobility'
import type { ISODate, SessionLog, Weekday } from './types'

/**
 * Jours consécutifs finissant aujourd'hui (ou hier si rien n'est encore noté aujourd'hui)
 * avec au moins une séance. Le jour de repos du profil, s'il est vide, est sauté :
 * il ne casse pas la série et ne s'y ajoute pas.
 */
export function trainingStreak(today: ISODate, logs: SessionLog[], restDay: Weekday): number {
  const trained = new Set(trainingLogs(logs).map((l) => l.date))
  let day = trained.has(today) ? today : addDays(today, -1)
  let count = 0
  for (let guard = 0; guard < 5000; guard++) {
    if (trained.has(day)) count++
    else if (weekdayOf(day) !== restDay) break
    day = addDays(day, -1)
  }
  return count
}
