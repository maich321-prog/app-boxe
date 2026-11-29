import { describe, expect, it } from 'vitest'
import { planDay, type DayPlan } from '../src/domain/planner'
import { isoWeek, templateAllowed } from '../src/domain/planner-helpers'
import { addDays } from '../src/domain/dates'
import { EXERCISES } from '../src/library/exercises'
import { TEMPLATES } from '../src/library/templates'
import type { Lock, MedicalEvent, MorningCheck, Profile, SessionLog } from '../src/domain/types'

const profile: Profile = {
  birthYear: 2008,
  startWeightKg: 57,
  targetWeightKg: 60,
  weightPlanStart: '2026-11-29',
  gainKgPerWeek: 0.25,
  fightFormat: { rounds: 3, roundSec: 180, restSec: 60 },
  clubSlots: [
    { weekday: 1, start: '18:00', end: '19:30' },
    { weekday: 3, start: '19:30', end: '21:00' },
    { weekday: 5, start: '19:30', end: '21:00' },
  ],
  soloEarliest: { 1: '09:00', 2: '09:00', 3: '14:30', 4: '13:30', 5: '15:30', 6: '09:00', 7: null },
  restDay: 7,
  shoulderRestriction: false,
  partnerAvailable: true,
}

// 2026-11-30 = lundi (semaine ISO 49, impaire) ; 2026-12-07 = lundi (semaine 50, paire)
const MON = '2026-11-30'
const TUE = '2026-12-01'
const WED = '2026-12-02'
const THU = '2026-12-03'
const FRI = '2026-12-04'
const SUN = '2026-12-06'

function check(date: string, o: Partial<MorningCheck> = {}): MorningCheck {
  return { date, sleepH: 8, muscle: 4, energy: 4, mood: 4, sick: false, headSymptoms: false, busyDay: false, pains: [], ...o }
}

function log(date: string, o: Partial<SessionLog> = {}): SessionLog {
  return { id: `${date}-${Math.random()}`, date, origin: 'solo', durationMin: 60, rpe: 5, pains: [], ...o }
}

function plan(today: string, o: { check?: MorningCheck | null; logs?: SessionLog[]; events?: MedicalEvent[]; profile?: Partial<Profile> } = {}): DayPlan {
  const c = o.check === null ? undefined : (o.check ?? check(today))
  return planDay({
    today,
    profile: { ...profile, ...o.profile },
    check: c,
    checks: c ? [c] : [],
    logs: o.logs ?? [],
    events: o.events ?? [],
  })
}

const ORDER = ['repos', 'facile', 'moyen', 'dur', 'sommet']
const exercisesOf = (code: string) => TEMPLATES[code].steps.map((s) => EXERCISES[s.exerciseId])
const codes = (p: DayPlan) => p.options.map((o) => o.templateCode)

describe('isoWeek', () => {
  it('donne le numéro de semaine ISO', () => {
    expect(isoWeek(TUE)).toBe(49)
    expect(isoWeek('2026-12-08')).toBe(50)
    expect(isoWeek('2027-01-01')).toBe(53)
    expect(isoWeek('2027-01-04')).toBe(1)
  })
})

describe('planDay', () => {
  it('mardi, vert, sans historique → 2 options, A cardio dur, B autre qualité', () => {
    const p = plan(TUE)
    expect(p.light).toBe('vert')
    expect(p.club).toBeNull()
    expect(p.options).toHaveLength(2)
    expect(TEMPLATES[p.options[0].templateCode].quality).toBe('cardio_dur')
    expect(TEMPLATES[p.options[1].templateCode].quality).not.toBe('cardio_dur')
    expect(p.options[0].volumeFactor).toBe(1)
    expect(p.options.every((o) => o.why.length > 0)).toBe(true)
  })

  it('mardi : C4 en semaine ISO impaire, C2 en semaine paire', () => {
    expect(plan(TUE).options[0].templateCode).toBe('C4_sprints_sac')
    expect(plan('2026-12-08').options[0].templateCode).toBe('C2_4x4')
  })

  it('mardi orange → aucun cardio dur, rpe ≤ 6', () => {
    const p = plan(TUE, { check: check(TUE, { busyDay: true }) })
    expect(p.light).toBe('orange')
    expect(p.options.length).toBeGreaterThan(0)
    for (const o of p.options) {
      expect(TEMPLATES[o.templateCode].quality).not.toBe('cardio_dur')
      expect(o.rpeTarget).toBeLessThanOrEqual(6)
    }
    expect(p.options[0].templateCode).toBe('T2_distance_court')
  })

  it('rouge → R1 et P1 seulement', () => {
    const p = plan(TUE, { check: check(TUE, { sick: true }) })
    expect(p.light).toBe('rouge')
    expect(codes(p)).toEqual(['R1_recup', 'P1_mobilite_epaule'])
  })

  it('dimanche → aucune option, raison repos', () => {
    const p = plan(SUN)
    expect(p.options).toEqual([])
    expect(p.reasons).toContain('Repos complet aujourd\'hui.')
  })

  it('lundi → club, options facile/moyen seulement, fin ≥ 3 h avant le club', () => {
    const p = plan(MON)
    expect(p.club).toEqual({ weekday: 1, start: '18:00', end: '19:30' })
    expect(p.options).toHaveLength(2)
    for (const o of p.options) {
      expect(ORDER.indexOf(TEMPLATES[o.templateCode].dayClass)).toBeLessThanOrEqual(ORDER.indexOf('moyen'))
      expect(o.rpeTarget).toBeLessThanOrEqual(6)
    }
    expect(codes(p)).toEqual(['T1_garde', 'P1_mobilite_epaule'])
    expect(p.options[0].why).toContain('3 h')
  })

  it('jour de club : la qualité la moins récente passe en premier', () => {
    const p = plan(MON, { logs: [log('2026-11-28', { templateCode: 'T1_garde', rpe: 4, durationMin: 40 })] })
    expect(codes(p)).toEqual(['M1_routine_mentale', 'P1_mobilite_epaule'])
  })

  it('mardi après club du lundi loggé rpe 9 (sommet) → 2 options faciles, A technique', () => {
    const p = plan(TUE, { logs: [log(MON, { origin: 'club', rpe: 9, durationMin: 90 })] })
    expect(p.options).toHaveLength(2)
    for (const o of p.options) expect(TEMPLATES[o.templateCode].dayClass).toBe('facile')
    expect(TEMPLATES[p.options[0].templateCode].quality).toBe('technique')
    expect(p.reasons).toContain("Hier c'était un sommet : aujourd'hui facile seulement.")
  })

  it('après un sommet : jamais la récup devant une technique facile permise', () => {
    const logs = [
      log('2026-11-27', { templateCode: 'T1_garde', rpe: 4, durationMin: 42 }),
      log('2026-11-28', { templateCode: 'C1_footing', rpe: 3, durationMin: 40 }),
      log(MON, { origin: 'club', rpe: 9, durationMin: 90 }),
    ]
    for (const c of [check(TUE), check(TUE, { busyDay: true })]) {
      const p = plan(TUE, { logs, check: c })
      expect(p.options).toHaveLength(2)
      for (const o of p.options) expect(TEMPLATES[o.templateCode].dayClass).toBe('facile')
      expect(TEMPLATES[p.options[0].templateCode].quality).toBe('technique')
    }
  })

  it('douleur main 4 → aucun exercice au sac, à frappe lourde ni avec opposition', () => {
    for (let i = 0; i < 7; i++) {
      const day = addDays(MON, i)
      const c = check(day, { pains: [{ zone: 'main', score: 4 }] })
      const p = plan(day, { check: c })
      for (const o of p.options) {
        for (const e of exercisesOf(o.templateCode)) {
          expect(e.heavyPunch, `${o.templateCode} → ${e.id}`).toBeFalsy()
          expect(e.opposition, `${o.templateCode} → ${e.id}`).toBeFalsy()
          expect(e.equipment.length === 1 && e.equipment[0] === 'sac', `${o.templateCode} → ${e.id}`).toBe(false)
        }
      }
    }
  })

  it('verrou KO → aucun modèle avec opposition ou frappe lourde, aucune technique', () => {
    const events: MedicalEvent[] = [{ id: 'k', date: '2026-11-20', type: 'ko' }]
    for (const day of [MON, TUE, WED, THU, FRI, '2026-12-05']) {
      const p = plan(day, { events })
      expect(p.locks.some((l) => l.kind === 'aucune_boxe')).toBe(true)
      expect(p.options.length).toBeGreaterThan(0)
      for (const o of p.options) {
        expect(exercisesOf(o.templateCode).some((e) => e.opposition || e.heavyPunch)).toBe(false)
        expect(TEMPLATES[o.templateCode].quality).not.toBe('technique')
      }
    }
  })

  it('verrou épaule → aucun exercice au-dessus de la tête', () => {
    for (let i = 0; i < 7; i++) {
      const day = addDays(MON, i)
      const p = plan(day, { profile: { shoulderRestriction: true } })
      expect(p.locks.some((l) => l.kind === 'pas_au_dessus_tete')).toBe(true)
      for (const o of p.options) expect(exercisesOf(o.templateCode).some((e) => e.overhead)).toBe(false)
    }
  })

  it('templateAllowed : verrous par exercice et partenaire', () => {
    const lock = (kind: Lock['kind']): Lock => ({ kind, until: null, reason: '' })
    expect(templateAllowed(TEMPLATES.T4_pattes_partenaire, [], profile)).toBe(true)
    expect(templateAllowed(TEMPLATES.T4_pattes_partenaire, [], { ...profile, partnerAvailable: false })).toBe(false)
    expect(templateAllowed(TEMPLATES.T4_pattes_partenaire, [lock('aucune_opposition')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.C4_sprints_sac, [lock('pas_de_frappe_lourde')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.T4_pattes_partenaire, [lock('pas_de_frappe_lourde')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.T2_distance, [lock('pas_de_frappe_lourde')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.C2_4x4, [lock('aucune_boxe')], profile)).toBe(true)
    expect(templateAllowed(TEMPLATES.T1_garde, [lock('aucune_boxe')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.T1_garde, [lock('repos')], profile)).toBe(false)
    expect(templateAllowed(TEMPLATES.R1_recup, [lock('repos')], profile)).toBe(true)
  })

  it('partenaire absent → jamais T4', () => {
    for (let i = 0; i < 14; i++) {
      const p = plan(addDays(MON, i), { profile: { partnerAvailable: false } })
      expect(codes(p).some((c) => c.startsWith('T4'))).toBe(false)
    }
  })

  it('pas de bilan ce matin → plan produit, feu inconnu', () => {
    const p = plan(TUE, { check: null })
    expect(p.light).toBe('inconnu')
    expect(p.options).toHaveLength(2)
    expect(p.reasons.some((r) => r.includes('Pas de bilan'))).toBe(true)
  })

  it('vendredi après sparring appuyé mercredi → clubNote', () => {
    const logs = [log(WED, { origin: 'club', rpe: 7, durationMin: 90, sparring: { rounds: 4, intensity: 3, headContact: true } })]
    const p = plan(FRI, { logs })
    expect(p.clubNote).toBe('Mercredi ça a appuyé : demande au coach du sparring à thème ou technique ce soir.')
    expect(plan(FRI).clubNote).toBeUndefined()
  })

  it('jeudi : F1 sans force récente, F2 si force dans les 28 jours', () => {
    expect(plan(THU).options[0].templateCode).toBe('F1_fondations')
    const logs = [
      log('2026-11-23', { templateCode: 'F1_fondations', rpe: 6, durationMin: 45 }),
      log(WED, { origin: 'club', rpe: 5, durationMin: 90 }),
    ]
    const p = plan(THU, { logs })
    expect(p.options[0].templateCode).toBe('F2_force')
    expect(p.options[1].templateCode).toBe('T2_distance')
  })

  it('samedi : C6, ou C2 si frappe lourde interdite', () => {
    expect(plan('2026-12-05').options[0].templateCode).toBe('C6_rythme_combat')
    const c = check('2026-12-05', { pains: [{ zone: 'main', score: 4 }] })
    expect(plan('2026-12-05', { check: c }).options[0].templateCode).toBe('C2_4x4')
  })

  it('jours hors repos : exactement 2 options, jamais de doublon', () => {
    const variants = [
      {},
      { check: null },
      { profile: { partnerAvailable: false, shoulderRestriction: true } },
      { events: [{ id: 'k', date: '2026-11-20', type: 'ko' as const }] },
    ]
    for (const v of variants) {
      for (let i = 0; i < 14; i++) {
        const day = addDays(MON, i)
        const p = plan(day, { ...v, check: 'check' in v ? null : check(day, { busyDay: i % 3 === 0 }) })
        expect(p.options).toHaveLength(day === SUN || day === '2026-12-13' ? 0 : 2)
        expect(new Set(codes(p)).size).toBe(p.options.length)
      }
    }
  })

  it('rotation C11 : récup, mobilité et mental ne passent jamais devant (option B = vraie alternative)', () => {
    const logs = [
      log('2026-11-26', { templateCode: 'F1_fondations', rpe: 6, durationMin: 45 }),
      log('2026-11-27', { templateCode: 'C1_footing', rpe: 3, durationMin: 40 }),
      log('2026-11-29', { templateCode: 'T1_garde', rpe: 4, durationMin: 42 }),
      log(MON, { origin: 'club', rpe: 5, durationMin: 90 }),
    ]
    const p = plan(TUE, { logs })
    expect(codes(p)).toEqual(['C4_sprints_sac', 'T1_garde'])
    expect(p.options[1].why).not.toContain('10 jours')
  })

  it('6 jours d\'entraînement de suite → R1 et P1 seulement', () => {
    const logs = [0, 1, 2, 3, 4, 5].map((i) => log(addDays(MON, -i), { rpe: 4, durationMin: 30 }))
    const p = plan(TUE, { logs })
    expect(codes(p)).toEqual(['R1_recup', 'P1_mobilite_epaule'])
  })

  it('verrou repos (symptômes à la tête, sans bilan passé en check) → R1 et P1', () => {
    const c = check(TUE, { headSymptoms: true })
    const p = planDay({ today: TUE, profile, checks: [c], logs: [], events: [] })
    expect(p.light).toBe('inconnu')
    expect(p.locks.some((l) => l.kind === 'repos')).toBe(true)
    expect(codes(p)).toEqual(['R1_recup', 'P1_mobilite_epaule'])
  })

  it('dimanche + rouge → R1 et P1', () => {
    const p = plan(SUN, { check: check(SUN, { sick: true }) })
    expect(codes(p)).toEqual(['R1_recup', 'P1_mobilite_epaule'])
  })

  it('orange avec un modèle non court → volumeFactor 0,7', () => {
    const logs = [0, 1, 2, 3, 4, 5].map((i) => log(addDays(MON, -i), { rpe: 4, durationMin: 30 }))
    const p = plan(TUE, { logs, check: check(TUE, { busyDay: true }) })
    expect(p.light).toBe('orange')
    expect(p.options[0].templateCode).toBe('R1_recup')
    expect(p.options[0].volumeFactor).toBe(0.7)
    expect(plan(TUE, { check: check(TUE, { busyDay: true }) }).options[0].volumeFactor).toBe(1)
  })

  it('templateAllowed : un exercice au-dessus de la tête est refusé sous pas_au_dessus_tete', () => {
    const tpl = { ...TEMPLATES.F1_fondations, code: 'X', steps: [{ exerciseId: 'developpe_militaire', rounds: 3, workSec: 60, restSec: 90 }] }
    expect(EXERCISES.developpe_militaire.overhead).toBe(true)
    expect(templateAllowed(tpl, [], profile)).toBe(true)
    expect(templateAllowed(tpl, [{ kind: 'pas_au_dessus_tete', until: null, reason: '' }], profile)).toBe(false)
  })

  it('R1 et P1 passent tous les verrous', () => {
    const kinds: Lock['kind'][] = ['aucune_opposition', 'aucune_boxe', 'pas_de_frappe_lourde', 'pas_au_dessus_tete', 'repos']
    const all = kinds.map((kind): Lock => ({ kind, until: null, reason: '' }))
    const noPartner = { ...profile, partnerAvailable: false }
    for (const code of ['R1_recup', 'P1_mobilite_epaule']) {
      for (const l of all) expect(templateAllowed(TEMPLATES[code], [l], noPartner)).toBe(true)
      expect(templateAllowed(TEMPLATES[code], all, noPartner)).toBe(true)
    }
  })
})
