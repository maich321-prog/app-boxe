import { addDays, daysBetween } from './dates'
import type { ISODate, Lock, MedicalEvent, MorningCheck, Profile, SessionLog } from './types'

const CHAIN_TYPES: ReadonlyArray<MedicalEvent['type']> = ['abandon', 'ko', 'rsc_tete']
const OUTCOME_TYPES: ReadonlyArray<MedicalEvent['type']> = ['points', ...CHAIN_TYPES]

const isActive = (today: ISODate, l: Lock) => l.until === null || today < l.until

function fightLocks(today: ISODate, events: MedicalEvent[]): Lock[] {
  const past = events.filter((e) => e.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const locks: Lock[] = []

  const outcomes = past.filter((e) => OUTCOME_TYPES.includes(e.type))
  let chain = 0
  for (let i = outcomes.length - 1; i >= 0 && CHAIN_TYPES.includes(outcomes[i].type); i--) chain++
  if (chain > 0) {
    const last = outcomes[outcomes.length - 1]
    let days: number
    let label: string
    if (chain >= 3) { days = 182; label = `${chain} KO/arrêts de suite` }
    else if (chain === 2) { days = 60; label = '2 KO/arrêts de suite' }
    else if (last.type === 'abandon') { days = 14; label = 'abandon' }
    else { days = 30; label = last.type === 'ko' ? 'KO' : 'arrêt pour coup à la tête' }
    let reason = `Pas de boxe : ${label}, ${days} jours depuis le ${last.date}.`
    const since = daysBetween(last.date, today)
    if (last.type !== 'abandon' && since >= 14 && since <= 20) {
      reason += ' Fais ton examen médical entre J14 et J20.'
    }
    locks.push({ kind: 'aucune_boxe', until: addDays(last.date, days), reason })
  }

  for (const e of past) {
    if (e.type === 'perte_connaissance') {
      locks.push({
        kind: 'aucune_boxe',
        until: addDays(e.date, 90),
        reason: `Pas de boxe : perte de connaissance le ${e.date}, 90 jours.`,
      })
    } else if (e.type === 'blessure' && !e.clearedByDoctor) {
      locks.push({
        kind: 'aucune_boxe',
        until: null,
        reason: `Pas de boxe : blessure du ${e.date}, jusqu'à l'accord du médecin.`,
      })
    }
  }
  return locks
}

function painLocks(today: ISODate, checks: MorningCheck[]): Lock[] {
  const past = checks.filter((c) => c.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const score = (c: MorningCheck, zone: string) =>
    c.pains.filter((p) => p.zone === zone).reduce((m, p) => Math.max(m, p.score), 0)
  const locks: Lock[] = []
  for (const zone of ['main', 'epaule'] as const) {
    let lastIdx = -1
    past.forEach((c, i) => { if (score(c, zone) >= 3) lastIdx = i })
    if (lastIdx < 0) continue
    const after = past.slice(lastIdx + 1).slice(-2)
    const cleared =
      after.length === 2 &&
      daysBetween(after[0].date, after[1].date) === 1 &&
      after.every((c) => score(c, zone) < 3)
    if (cleared) continue
    const where = zone === 'main' ? 'à la main' : "à l'épaule"
    const reason = `Douleur ${where} : pas de frappe lourde jusqu'à 2 jours de suite sans douleur.`
    locks.push({ kind: 'pas_de_frappe_lourde', until: null, reason })
    if (zone === 'epaule') {
      locks.push({
        kind: 'pas_au_dessus_tete',
        until: null,
        reason: "Douleur à l'épaule : pas de travail au-dessus de la tête jusqu'à 2 jours de suite sans douleur.",
      })
    }
  }
  return locks
}

export function activeLocks(
  today: ISODate,
  events: MedicalEvent[],
  checks: MorningCheck[],
  logs: SessionLog[],
  profile: Profile,
): Lock[] {
  const locks: Lock[] = [...fightLocks(today, events)]

  if (checks.some((c) => c.date === today && c.headSymptoms)) {
    const until = addDays(today, 1)
    const reason = 'Symptômes à la tête : consulte un médecin avant de t\'entraîner.'
    locks.push({ kind: 'aucune_opposition', until, reason }, { kind: 'repos', until, reason })
  }

  locks.push(...painLocks(today, checks))

  if (profile.shoulderRestriction) {
    locks.push({
      kind: 'pas_au_dessus_tete',
      until: null,
      reason: "Restriction d'épaule dans ton profil : pas de travail au-dessus de la tête.",
    })
  }

  const headLog = logs
    .filter((l) => l.sparring?.headContact && l.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))[0]
  if (headLog) {
    locks.push({
      kind: 'aucune_opposition',
      until: addDays(headLog.date, 2),
      reason: 'Coups à la tête reçus il y a moins de 48 h : pas d\'opposition en solo.',
    })
  }

  return locks.filter((l) => isActive(today, l))
}
