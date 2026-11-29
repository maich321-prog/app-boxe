// Outils purs du planificateur : ordre des classes, semaine ISO, filtre des modèles, rotation.
import { addDays, daysBetween, weekdayOf } from './dates'
import { EXERCISES } from '../library/exercises'
import { TEMPLATES, type SessionTemplate } from '../library/templates'
import type { DayClass, ISODate, Lock, Profile, SessionLog } from './types'

const CLASS_ORDER: DayClass[] = ['repos', 'facile', 'moyen', 'dur', 'sommet']
export const classRank = (c: DayClass) => CLASS_ORDER.indexOf(c)

export type Quality = SessionTemplate['quality']

/** Numéro de semaine ISO 8601 (la semaine appartient à l'année de son jeudi). */
export function isoWeek(d: ISODate): number {
  const thursday = addDays(d, 4 - weekdayOf(d))
  return Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1
}

const BOXING_TAGS = ['technique', 'garde', 'distance'] as const
const RECOVERY = ['R1_recup', 'P1_mobilite_epaule']

/** Un modèle est permis si aucun de ses exercices ne viole un verrou, et si le matériel est là. */
export function templateAllowed(tpl: SessionTemplate, locks: Lock[], profile: Profile): boolean {
  const kinds = new Set(locks.map((l) => l.kind))
  if (kinds.has('repos') && !RECOVERY.includes(tpl.code)) return false
  return tpl.steps.every(({ exerciseId }) => {
    const e = EXERCISES[exerciseId]
    if (!e) return false
    if (!profile.partnerAvailable && e.equipment.includes('partenaire')) return false
    // Douleur (pas de frappe lourde) : pas d'opposition non plus, les coups reçus ne se dosent pas.
    const noOpposition = kinds.has('aucune_opposition') || kinds.has('aucune_boxe') || kinds.has('pas_de_frappe_lourde')
    if (noOpposition && e.opposition) return false
    if ((kinds.has('pas_de_frappe_lourde') || kinds.has('aucune_boxe')) && e.heavyPunch) return false
    if (kinds.has('pas_au_dessus_tete') && e.overhead) return false
    if (kinds.has('aucune_boxe') && e.tags.some((t) => (BOXING_TAGS as readonly string[]).includes(t))) return false
    return true
  })
}

/** Date du dernier log (avant aujourd'hui) par qualité, d'après `templateCode`. */
export function lastDoneByQuality(today: ISODate, logs: SessionLog[]): Partial<Record<Quality, ISODate>> {
  const last: Partial<Record<Quality, ISODate>> = {}
  for (const l of logs) {
    if (l.date >= today || !l.templateCode) continue
    const q = TEMPLATES[l.templateCode]?.quality
    if (q && (!last[q] || last[q]! < l.date)) last[q] = l.date
  }
  return last
}

/** Qualités d'entraînement suivies par la rotation C11 (pas récup, mobilité ni mental). */
const ROTATION_QUALITIES: Quality[] = ['technique', 'cardio_dur', 'cardio_facile', 'force']

/** C11 : une qualité d'entraînement sans log depuis plus de 10 jours passe devant. */
export function isStale(q: Quality, today: ISODate, last: Partial<Record<Quality, ISODate>>): boolean {
  if (!ROTATION_QUALITIES.includes(q)) return false
  const d = last[q]
  return !d || daysBetween(d, today) > 10
}

export function dedup(xs: string[]): string[] {
  return [...new Set(xs)]
}

export function minusHours(hhmm: string, h: number): string {
  const [hh, mm] = hhmm.split(':').map(Number)
  const t = Math.max(0, hh * 60 + mm - h * 60)
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}
