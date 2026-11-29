// Planificateur du jour : combine verrous, feu du matin, contraintes des jours d'avant et rotation.
import { addDays, daysBetween, weekdayOf } from './dates'
import { activeLocks } from './locks'
import { morningLight } from './morning'
import { trainingLogs } from './mobility'
import { priorConstraints } from './prior'
import {
  classRank, dedup, isoWeek, isStale, lastDoneByQuality, minusHours, templateAllowed, type Quality,
} from './planner-helpers'
import { TEMPLATES, type SessionTemplate } from '../library/templates'
import type {
  ClubSlot, ISODate, Light, Lock, MedicalEvent, MorningCheck, Profile, SessionLog,
} from './types'

export interface PlannedOption {
  templateCode: string
  title: string
  durationMin: number
  rpeTarget: number
  volumeFactor: number
  why: string
}

export interface DayPlan {
  date: ISODate
  light: Light
  reasons: string[]
  club: ClubSlot | null
  options: PlannedOption[]
  locks: Lock[]
  clubNote?: string
}

export interface PlanInput {
  today: ISODate
  profile: Profile
  check?: MorningCheck
  checks: MorningCheck[]
  logs: SessionLog[]
  events: MedicalEvent[]
}

/** Ordre de préférence quand on choisit parmi les modèles permis : distance, garde, puis force. */
const PREFERENCE = [
  'T2_distance', 'T1_garde', 'T3_jambes', 'T4_pattes_partenaire', 'F2_force', 'F1_fondations',
  'C2_4x4', 'C4_sprints_sac', 'C6_rythme_combat', 'C1_footing', 'M1_routine_mentale',
  'P1_mobilite_epaule', 'R1_recup',
]
const CLUB_CANDIDATES = ['T1_garde', 'T3_jambes', 'M1_routine_mentale', 'P1_mobilite_epaule']
const RECOVERY = ['R1_recup', 'P1_mobilite_epaule']
/** Option B préférée selon le jour (finisher garde le mardi, distance le jeudi, shadow le samedi). */
const B_BY_WEEKDAY: Partial<Record<number, string>> = { 2: 'T1_garde', 4: 'T2_distance', 6: 'T1_garde' }

const QUALITY_WHY: Record<Quality, string> = {
  technique: 'Technique : ta distance et ta garde, tes deux priorités.',
  cardio_dur: 'Cardio dur : le moteur pour tenir 3 rounds.',
  cardio_facile: 'Cardio facile : du fond sans fatigue.',
  force: 'Force : des jambes et un tronc plus solides.',
  mobilite: 'Mobilité : une épaule qui bouge bien.',
  mental: 'Mental : ta routine pour rester calme.',
  recup: 'Récupération douce pour recharger.',
}
const QUALITY_LABEL: Record<Quality, string> = {
  technique: 'Technique légère', cardio_dur: 'Cardio', cardio_facile: 'Cardio facile', force: 'Force',
  mobilite: 'Mobilité', mental: 'Routine mentale', recup: 'Récupération',
}
const WHY_ORANGE = 'Feu orange : version courte et plus légère.'
const WHY_FALLBACK = "La séance prévue n'est pas permise aujourd'hui : voici la meilleure option permise."
const WHY_STALE = "Tu n'as pas travaillé ça depuis plus de 10 jours."
const REST_REASON = "Repos complet aujourd'hui."
const NO_OPTION_REASON = "Aucune séance n'est permise aujourd'hui avec tes verrous : repos."
const CLUB_NOTE = 'Mercredi ça a appuyé : demande au coach du sparring à thème ou technique ce soir.'

export function planDay(input: PlanInput): DayPlan {
  const { today, profile, check, logs, events } = input
  const checks = check ? [...input.checks.filter((c) => c.date !== check.date), check] : input.checks
  const wd = weekdayOf(today)

  const morning = morningLight(check, checks)
  const light = morning.light
  const locks = activeLocks(today, events, checks, logs, profile)
  const prior = priorConstraints(today, logs, profile)
  const reasons = [...morning.reasons, ...prior.reasons, ...locks.map((l) => l.reason)]
  const slot = profile.clubSlots.find((s) => s.weekday === wd) ?? null
  const isRestDay = wd === profile.restDay
  const orange = light === 'orange'

  const option = (code: string, why: string): PlannedOption => {
    const t = TEMPLATES[code]
    const vf = orange && !code.endsWith('_court') ? Math.min(prior.volumeFactor, 0.7) : prior.volumeFactor
    return { templateCode: code, title: t.title, durationMin: t.durationMin, rpeTarget: t.rpeTarget, volumeFactor: vf, why }
  }
  const finish = (options: PlannedOption[], extra: string[] = []): DayPlan => {
    const plan: DayPlan = { date: today, light, reasons: dedup([...reasons, ...extra]), club: slot, options, locks }
    const note = clubNote(today, wd, trainingLogs(logs))
    if (note) plan.clubNote = note
    return plan
  }

  // 1. Repos.
  const restOptions = () => RECOVERY.map((c) => option(c, QUALITY_WHY[TEMPLATES[c].quality]))
  if (isRestDay) {
    if (light === 'rouge') return finish(restOptions())
    return finish([], [REST_REASON])
  }
  if (light === 'rouge' || prior.forceRest || locks.some((l) => l.kind === 'repos')) return finish(restOptions())

  // 2. Modèles permis aujourd'hui (orange : version courte, rpe ≤ 6, pas de cardio dur).
  const variant = (code: string) => (orange ? (TEMPLATES[code].short ?? code) : code)
  const allowed = (code: string): boolean => {
    const t = TEMPLATES[code]
    if (!t || classRank(t.dayClass) > classRank(prior.maxClass)) return false
    if (orange && (t.rpeTarget > 6 || t.quality === 'cardio_dur')) return false
    return templateAllowed(t, locks, profile)
  }
  const trained = trainingLogs(logs)
  const last = lastDoneByQuality(today, trained)
  const stale = (code: string) => isStale(TEMPLATES[code].quality, today, last)
  const pool = PREFERENCE.map(variant).filter(allowed)

  // 3. Option A.
  let a: PlannedOption | undefined
  if (slot) {
    const club = CLUB_CANDIDATES.map(variant).filter(
      (c) => allowed(c) && classRank(TEMPLATES[c].dayClass) <= classRank('moyen'),
    )
    const lastOf = (c: string) => last[TEMPLATES[c].quality] ?? ''
    const pickA = [...club].sort((x, y) => lastOf(x).localeCompare(lastOf(y)))[0]
    if (!pickA) return finish([], [NO_OPTION_REASON])
    const end = minusHours(slot.start, 3)
    const clubWhy = (c: string) =>
      `${QUALITY_LABEL[TEMPLATES[c].quality]} avant le club : finis avant ${end}, 3 h avant le début.`
    const bBase = TEMPLATES[pickA].quality === 'mobilite' ? 'M1_routine_mentale' : 'P1_mobilite_epaule'
    const pickB = [variant(bBase), TEMPLATES[pickA].short].find((c) => c && c !== pickA && club.includes(c))
    return finish(pickB ? [option(pickA, clubWhy(pickA)), option(pickB, clubWhy(pickB))] : [option(pickA, clubWhy(pickA))])
  }

  const main = skeleton(today, wd, trained, allowed)
  if (main && orange) {
    const short = variant(main)
    const tech = pool.find((c) => TEMPLATES[c].quality === 'technique')
    if (allowed(short)) a = option(short, WHY_ORANGE)
    else if (tech) a = option(tech, WHY_ORANGE)
  } else if (main && allowed(main)) {
    a = option(main, QUALITY_WHY[TEMPLATES[main].quality])
  }
  if (!a) {
    const best = [...pool].sort((x, y) =>
      classRank(TEMPLATES[y].dayClass) - classRank(TEMPLATES[x].dayClass) ||
      Number(stale(y)) - Number(stale(x)),
    )[0]
    if (!best) return finish([], [NO_OPTION_REASON])
    a = option(best, main ? (orange ? WHY_ORANGE : WHY_FALLBACK) : QUALITY_WHY[TEMPLATES[best].quality])
  }

  // 4. Option B : autre qualité permise (rotation d'abord), sinon la version courte de A.
  const aTpl: SessionTemplate = TEMPLATES[a.templateCode]
  const preferredB = B_BY_WEEKDAY[wd] ? variant(B_BY_WEEKDAY[wd]!) : undefined
  const bPool = pool.filter((c) => TEMPLATES[c].quality !== aTpl.quality)
  const b = [...bPool].sort((x, y) =>
    Number(stale(y)) - Number(stale(x)) || Number(y === preferredB) - Number(x === preferredB),
  )[0]
  const options = [a]
  if (b) options.push(option(b, stale(b) && Object.keys(last).length > 0 ? WHY_STALE : QUALITY_WHY[TEMPLATES[b].quality]))
  else if (aTpl.short && allowed(aTpl.short)) options.push(option(aTpl.short, 'Même travail, en version courte.'))
  return finish(options)
}

/** Squelette de la semaine pour les jours sans club. */
function skeleton(today: ISODate, wd: number, logs: SessionLog[], allowed: (c: string) => boolean): string | undefined {
  if (wd === 2) return isoWeek(today) % 2 === 0 ? 'C2_4x4' : 'C4_sprints_sac'
  if (wd === 4) {
    const recentForce = logs.some((l) => {
      const d = daysBetween(l.date, today)
      return d >= 1 && d <= 28 && !!l.templateCode && TEMPLATES[l.templateCode]?.quality === 'force'
    })
    return recentForce ? 'F2_force' : 'F1_fondations'
  }
  if (wd === 6) return allowed('C6_rythme_combat') || !allowed('C2_4x4') ? 'C6_rythme_combat' : 'C2_4x4'
  return undefined
}

function clubNote(today: ISODate, wd: number, logs: SessionLog[]): string | undefined {
  if (wd !== 5) return undefined
  const wed = addDays(today, -2)
  const hard = logs.some((l) => l.date === wed && l.sparring && l.sparring.intensity >= 3 && l.sparring.headContact)
  return hard ? CLUB_NOTE : undefined
}
