import { daysBetween } from './dates'
import type { ISODate, MorningCheck, Profile } from './types'

const ALERT_GAP_KG = 1.0
const MAX_LOSS_KG_PER_WEEK = 1
const MIN_DAYS_FOR_55 = 35
const WEIGH_IN_MARGIN_KG = 0.2

export function plannedWeight(profile: Profile, date: ISODate): number {
  const days = daysBetween(profile.weightPlanStart, date)
  if (days <= 0) return profile.startWeightKg
  const w = profile.startWeightKg + (profile.gainKgPerWeek * days) / 7
  return Math.min(w, profile.targetWeightKg)
}

export function rollingWeight(checks: MorningCheck[], date: ISODate): number | null {
  const values = checks
    .filter((c) => c.weightKg !== undefined)
    .filter((c) => {
      const d = daysBetween(c.date, date)
      return d >= 0 && d <= 6
    })
    .map((c) => c.weightKg as number)
  if (values.length < 3) return null
  return values.reduce((a, b) => a + b, 0) / values.length
}

export function weightStatus(
  profile: Profile,
  checks: MorningCheck[],
  date: ISODate,
): { planned: number; avg: number | null; alert: string | null } {
  const planned = plannedWeight(profile, date)
  const avg = rollingWeight(checks, date)
  let alert: string | null = null
  if (avg !== null && Math.abs(avg - planned) > ALERT_GAP_KG) {
    alert =
      avg < planned
        ? 'Ton poids moyen est en dessous du plan de plus de 1 kg. Mange un peu plus.'
        : 'Ton poids moyen est au-dessus du plan de plus de 1 kg. Parles-en à ton coach.'
  }
  return { planned, avg, alert }
}

export function canMakeWeight(
  currentAvg: number,
  limitKg: 55 | 60,
  daysToFight: number,
): { ok: boolean; message: string } {
  const target = limitKg - WEIGH_IN_MARGIN_KG
  const needed = Math.max(0, currentAvg - target)
  if (needed === 0) {
    return { ok: true, message: `Tu es déjà sous ${target.toFixed(1)} kg : tu passes la pesée.` }
  }
  const weeks = daysToFight / 7
  const allowed = weeks * MAX_LOSS_KG_PER_WEEK
  const enoughTime = limitKg !== 55 || daysToFight >= MIN_DAYS_FOR_55
  if (needed <= allowed && enoughTime) {
    const pace = weeks > 0 ? needed / weeks : needed
    return {
      ok: true,
      message: `Tu dois perdre ${needed.toFixed(1)} kg, soit ${pace.toFixed(1)} kg par semaine. C'est faisable.`,
    }
  }
  if (limitKg === 55) {
    return {
      ok: false,
      message: 'Pour le -55, il faut au moins 5 semaines et une perte lente. Vise plutôt le -60.',
    }
  }
  return {
    ok: false,
    message: 'Tu dois perdre trop vite (plus de 1 kg par semaine). Parles-en à ton coach.',
  }
}
