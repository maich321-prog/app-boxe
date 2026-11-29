import { addDays, daysBetween } from './dates'
import type { Light, MorningCheck } from './types'

const WINDOW_DAYS = 28
const MIN_HISTORY = 14

export interface MorningResult {
  light: Light
  reasons: string[]
}

const score = (c: MorningCheck): number => c.muscle * 2 + c.energy + c.mood

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const sd = (xs: number[]) => {
  const m = mean(xs)
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)))
}

/** Bilans strictement avant `date`, sur les 28 derniers jours. */
function windowBefore(date: string, all: MorningCheck[]): MorningCheck[] {
  return all.filter((c) => {
    const d = daysBetween(c.date, date)
    return d >= 1 && d <= WINDOW_DAYS
  })
}

/** Feu du jour sans l'escalade « 3e orange de suite ». */
function baseLight(check: MorningCheck, all: MorningCheck[]): MorningResult {
  const hist = windowBefore(check.date, all)
  const rouge: string[] = []
  const orange: string[] = []

  if (check.sick) rouge.push('Tu es malade : on ne s\'entraîne pas.')
  if (check.headSymptoms) rouge.push('Symptômes à la tête (maux de tête, vertiges…) : repos et avis médical.')

  if (check.muscle <= 2) orange.push('Muscles très courbaturés (≤ 2/5).')
  if (check.energy <= 2) orange.push('Énergie basse (≤ 2/5).')
  if (check.mood <= 2) orange.push('Moral bas (≤ 2/5).')
  if (check.sleepH < 6) orange.push('Moins de 6 h de sommeil.')
  if (check.busyDay) orange.push('Journée chargée : on allège.')

  if (hist.length >= MIN_HISTORY) {
    const scores = hist.map(score)
    const m = mean(scores)
    const s = sd(scores)
    const today = score(check)
    if (today <= m - 4 && today <= m - 2 * s) {
      rouge.push('Ton état du matin est très en dessous de ton habitude.')
    } else if (today <= m - 2 && today <= m - s) {
      orange.push('Ton état du matin est en dessous de ton habitude.')
    }

    const prev = hist.find((c) => c.date === addDays(check.date, -1))
    if (prev) {
      const sleepMean = mean(hist.map((c) => c.sleepH))
      const limit = sleepMean - 1
      if (check.sleepH < limit && prev.sleepH < limit) {
        orange.push('Deux nuits de suite bien en dessous de ton sommeil habituel.')
      }
    }
  }

  if (rouge.length) return { light: 'rouge', reasons: [...rouge, ...orange] }
  if (orange.length) return { light: 'orange', reasons: orange }
  return { light: 'vert', reasons: ['Tout est bon ce matin.'] }
}

export function morningLight(today: MorningCheck | undefined, history: MorningCheck[]): MorningResult {
  if (!today) {
    return { light: 'inconnu', reasons: ['Pas de bilan ce matin : règles de base seulement.'] }
  }
  const past = history.filter((c) => c.date < today.date)
  const base = baseLight(today, past)
  if (base.light !== 'orange') return base

  const streak = [1, 2].every((n) => {
    const date = addDays(today.date, -n)
    const c = past.find((x) => x.date === date)
    if (!c) return false
    return baseLight(c, past.filter((x) => x.date < date)).light === 'orange'
  })
  if (streak) {
    return { light: 'rouge', reasons: ['3e matin orange de suite : repos.', ...base.reasons] }
  }
  return base
}
