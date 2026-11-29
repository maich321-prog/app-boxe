import { addDays, daysBetween, formatDateFR } from './dates'
import type { ISODate, Lock, MedicalEvent, MorningCheck, PainEntry, Profile, SessionLog } from './types'

const CHAIN_TYPES: ReadonlyArray<MedicalEvent['type']> = ['abandon', 'ko', 'rsc_tete']

const isActive = (today: ISODate, l: Lock) => l.until === null || today < l.until

function fightLocks(today: ISODate, events: MedicalEvent[]): Lock[] {
  const past = events
    .filter((e) => e.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  const locks: Lock[] = []

  // Chaque abandon/ko/rsc_tete a son propre verrou ; un `points` ne fait que remettre le compteur à zéro.
  let chain = 0
  for (const e of past) {
    if (e.type === 'points') { chain = 0; continue }
    if (!CHAIN_TYPES.includes(e.type)) continue
    chain++
    let days: number
    let label: string
    if (chain >= 3) { days = 182; label = `${chain} KO/arrêts de suite` }
    else if (chain === 2) { days = 60; label = '2 KO/arrêts de suite' }
    else if (e.type === 'abandon') { days = 14; label = 'abandon' }
    else { days = 30; label = e.type === 'ko' ? 'KO' : 'arrêt pour coup à la tête' }
    let reason = `Pas de boxe : ${label}, ${days} jours depuis le ${formatDateFR(e.date)}.`
    const since = daysBetween(e.date, today)
    if (e.type !== 'abandon' && since >= 14 && since <= 20) {
      reason += ' Fais ton examen médical entre J14 et J20.'
    }
    locks.push({ kind: 'aucune_boxe', until: addDays(e.date, days), reason })
  }

  for (const e of past) {
    if (e.type === 'perte_connaissance') {
      locks.push({
        kind: 'aucune_boxe',
        until: addDays(e.date, 90),
        reason: `Pas de boxe : perte de connaissance le ${formatDateFR(e.date)}, 90 jours.`,
      })
    } else if (e.type === 'blessure' && !e.clearedByDoctor) {
      locks.push({
        kind: 'aucune_boxe',
        until: null,
        reason: `Pas de boxe : blessure du ${formatDateFR(e.date)}, jusqu'à l'accord du médecin (Réglages).`,
      })
    }
  }
  return locks
}

function painLocks(today: ISODate, checks: MorningCheck[], logs: SessionLog[]): Lock[] {
  const past = checks.filter((c) => c.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const pastLogs = logs.filter((l) => l.date <= today)
  const maxOf = (pains: PainEntry[], zone: string) =>
    pains.filter((p) => p.zone === zone).reduce((m, p) => Math.max(m, p.score), 0)
  // Score du jour = le plus haut entre le bilan et les séances notées ce jour-là.
  const dayScore = (date: ISODate, zone: string) => {
    let s = 0
    for (const c of past) if (c.date === date) s = Math.max(s, maxOf(c.pains, zone))
    for (const l of pastLogs) if (l.date === date) s = Math.max(s, maxOf(l.pains, zone))
    return s
  }
  const dates = [...new Set([...past.map((c) => c.date), ...pastLogs.map((l) => l.date)])].sort()
  const locks: Lock[] = []
  for (const zone of ['main', 'epaule'] as const) {
    const painDates = dates.filter((d) => dayScore(d, zone) >= 3)
    if (painDates.length === 0) continue
    const lastPain = painDates[painDates.length - 1]
    // Levée : les 2 derniers bilans après la douleur, consécutifs et sans douleur.
    const after = past.filter((c) => c.date > lastPain).slice(-2)
    const cleared =
      after.length === 2 &&
      daysBetween(after[0].date, after[1].date) === 1 &&
      after.every((c) => dayScore(c.date, zone) < 3)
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

  locks.push(...painLocks(today, checks, logs))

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
    // 48 h : le jour même, le lendemain et le surlendemain (until est exclusif).
    locks.push({
      kind: 'aucune_opposition',
      until: addDays(headLog.date, 3),
      reason: 'Coups à la tête reçus il y a moins de 48 h : pas d\'opposition en solo.',
    })
  }

  return locks.filter((l) => isActive(today, l))
}
