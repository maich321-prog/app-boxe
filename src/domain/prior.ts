import { addDays, daysBetween, weekdayOf } from './dates'
import { dayClass, weekLoad, chronicWeeklyMean } from './load'
import { trainingLogs } from './mobility'
import type { DayClass, ISODate, Profile, SessionLog, Weekday } from './types'

const ORDER: DayClass[] = ['repos', 'facile', 'moyen', 'dur', 'sommet']
const WEEKDAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7]
/** RPE supposé d'une séance de club non notée (R18 : 6, « moyen ») ; un vrai log le remplace. */
const DEFAULT_CLUB_RPE = 6

export interface PriorConstraints {
  maxClass: DayClass
  volumeFactor: number
  forceRest: boolean
  clubAssumption: Record<Weekday, number>
  reasons: string[]
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function mostRestrictive(a: DayClass, b: DayClass): DayClass {
  return ORDER.indexOf(a) <= ORDER.indexOf(b) ? a : b
}

function buildClubAssumption(today: ISODate, logs: SessionLog[]): Record<Weekday, number> {
  const club = logs.filter((l) => l.origin === 'club' && l.date < today)
  const mature = club.some((l) => daysBetween(l.date, today) >= 28)
  const result = {} as Record<Weekday, number>
  for (const wd of WEEKDAYS) {
    let rpe = DEFAULT_CLUB_RPE
    if (mature) {
      const own = club.filter((l) => weekdayOf(l.date) === wd && daysBetween(l.date, today) <= 28)
      if (own.length > 0) rpe = Math.round(own.reduce((s, l) => s + l.rpe, 0) / own.length)
    }
    result[wd] = rpe
  }
  return result
}

export function priorConstraints(today: ISODate, allLogs: SessionLog[], profile: Profile): PriorConstraints {
  const logs = trainingLogs(allLogs)
  const clubAssumption = buildClubAssumption(today, logs)
  const result: PriorConstraints = {
    maxClass: 'sommet',
    volumeFactor: 1,
    forceRest: false,
    clubAssumption,
    reasons: [],
  }
  if (logs.length === 0) return result

  // Séances de club non loguées : on suppose le RPE habituel.
  const all: SessionLog[] = [...logs]
  const first = logs.reduce((m, l) => (l.date < m ? l.date : m), logs[0].date)
  const from = profile.startDate && profile.startDate > first ? profile.startDate : first
  for (let d = from; d < today; d = addDays(d, 1)) {
    const wd = weekdayOf(d)
    const slot = profile.clubSlots.find((s) => s.weekday === wd)
    if (!slot) continue
    if (logs.some((l) => l.date === d && l.origin === 'club')) continue
    all.push({
      id: `club-assumed-${d}`,
      date: d,
      origin: 'club',
      durationMin: minutes(slot.end) - minutes(slot.start),
      rpe: clubAssumption[wd],
      pains: [],
      estimated: true,
    })
  }

  const limit = (c: DayClass) => {
    result.maxClass = mostRestrictive(result.maxClass, c)
  }
  const yesterday = addDays(today, -1)
  const weekStart = addDays(today, -(weekdayOf(today) - 1))

  // C1
  const yClass = dayClass(yesterday, all)
  if (yClass === 'sommet') {
    limit('facile')
    result.reasons.push('Hier c\'était un sommet : aujourd\'hui facile seulement.')
  } else if (yClass === 'dur') {
    limit('moyen')
    result.reasons.push('Hier c\'était dur : aujourd\'hui on reste sur du moyen maximum.')
  }

  // C3
  if (all.some((l) => l.date === yesterday && l.plannedRpe !== undefined && l.rpe >= l.plannedRpe + 2)) {
    result.volumeFactor = Math.min(result.volumeFactor, 0.7)
    result.reasons.push('Hier c\'était bien plus dur que prévu : on baisse le volume.')
  }

  // C4 (raison seulement)
  let notEasy = 0
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i)
    if (all.some((l) => l.date === d && l.plannedRpe !== undefined && l.plannedRpe < 5 && l.rpe >= 6)) notEasy++
  }
  if (notEasy >= 2) result.reasons.push('Tes jours faciles ne sont plus faciles : ralentis sur les jours légers.')

  // C5
  let streak = 0
  for (let i = 1; i <= 6; i++) {
    const d = addDays(today, -i)
    if (all.some((l) => l.date === d)) streak++
    else break
  }
  if (streak >= 6) {
    result.forceRest = true
    limit('repos')
    result.reasons.push('Tu t\'es entraîné 6 jours de suite : repos obligatoire aujourd\'hui.')
  }

  // C6
  let sommets = 0
  for (let d = weekStart; d < today; d = addDays(d, 1)) if (dayClass(d, all) === 'sommet') sommets++
  if (sommets >= 2) {
    limit('moyen')
    result.reasons.push('Déjà 2 jours au sommet cette semaine : on reste sur du moyen jusqu\'à lundi.')
  }

  // D
  const chronic = chronicWeeklyMean(today, all)
  if (chronic > 0) {
    const target = chronic >= 1500 ? chronic * 1.1 : chronic + 300
    let projected = weekLoad(weekStart, all.filter((l) => l.date < today))
    for (let d = today; d <= addDays(weekStart, 6); d = addDays(d, 1)) {
      const wd = weekdayOf(d)
      const slot = profile.clubSlots.find((s) => s.weekday === wd)
      if (slot) projected += clubAssumption[wd] * (minutes(slot.end) - minutes(slot.start))
    }
    if (projected > 1.15 * target) {
      result.volumeFactor = Math.min(result.volumeFactor, 0.7)
      result.reasons.push('Ta semaine est déjà très chargée : on baisse le volume.')
    }
  }

  return result
}

