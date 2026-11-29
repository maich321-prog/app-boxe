import { addDays, weekdayOf } from './dates'
import { trainingLogs } from './mobility'
import type { DayClass, ISODate, SessionLog } from './types'

const ORDER: DayClass[] = ['repos', 'facile', 'moyen', 'dur', 'sommet']

export function sessionLoad(log: SessionLog): number {
  return log.rpe * log.durationMin
}

export function sessionClass(log: SessionLog): DayClass {
  if (log.rpe >= 8) return 'sommet'
  if (log.sparring?.headContact && log.sparring.intensity >= 3) return 'sommet'
  if (log.rpe >= 7) return 'dur'
  if (log.rpe >= 5) return 'moyen'
  return 'facile'
}

export function dayClass(date: ISODate, logs: SessionLog[]): DayClass {
  let best: DayClass = 'repos'
  for (const l of trainingLogs(logs)) {
    if (l.date !== date) continue
    const c = sessionClass(l)
    if (ORDER.indexOf(c) > ORDER.indexOf(best)) best = c
  }
  return best
}

export function weekLoad(weekStart: ISODate, logs: SessionLog[]): number {
  const end = addDays(weekStart, 6)
  return trainingLogs(logs)
    .filter((l) => l.date >= weekStart && l.date <= end)
    .reduce((sum, l) => sum + sessionLoad(l), 0)
}

export function chronicWeeklyMean(today: ISODate, logs: SessionLog[]): number {
  const currentWeekStart = addDays(today, -(weekdayOf(today) - 1))
  let total = 0
  for (let i = 1; i <= 4; i++) total += weekLoad(addDays(currentWeekStart, -7 * i), logs)
  return total / 4
}
