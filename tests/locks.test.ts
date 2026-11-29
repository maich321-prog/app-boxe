import { describe, it, expect } from 'vitest'
import { activeLocks } from '../src/domain/locks'
import type { MedicalEvent, MorningCheck, Profile, SessionLog } from '../src/domain/types'

const profile: Profile = {
  birthYear: 2008,
  startWeightKg: 57,
  targetWeightKg: 60,
  weightPlanStart: '2026-11-29',
  gainKgPerWeek: 0.25,
  fightFormat: { rounds: 3, roundSec: 180, restSec: 60 },
  clubSlots: [],
  soloEarliest: { 1: '09:00', 2: '09:00', 3: '14:30', 4: '13:30', 5: '15:30', 6: '09:00', 7: null },
  restDay: 7,
  shoulderRestriction: false,
  partnerAvailable: true,
}

const ev = (id: string, date: string, type: MedicalEvent['type'], extra: Partial<MedicalEvent> = {}): MedicalEvent => ({
  id, date, type, ...extra,
})

function check(date: string, o: Partial<MorningCheck> = {}): MorningCheck {
  return { date, sleepH: 7, muscle: 3, energy: 3, mood: 3, sick: false, headSymptoms: false, busyDay: false, pains: [], ...o }
}

function log(date: string, o: Partial<SessionLog> = {}): SessionLog {
  return { id: date, date, origin: 'club', durationMin: 90, rpe: 7, pains: [], ...o }
}

describe('activeLocks', () => {
  it('KO: aucune_boxe 30 jours, active à J15 avec rappel médical', () => {
    const events = [ev('a', '2026-12-05', 'ko')]
    const locks = activeLocks('2026-12-20', events, [], [], profile)
    const boxe = locks.filter((l) => l.kind === 'aucune_boxe')
    expect(boxe).toHaveLength(1)
    expect(boxe[0].until).toBe('2027-01-04')
    expect(boxe[0].reason).toContain('J14')
    expect(activeLocks('2027-01-04', events, [], [], profile)).toEqual([])
    expect(activeLocks('2027-01-03', events, [], [], profile)).toHaveLength(1)
  })

  it('pas de rappel médical hors J14-J20', () => {
    const l = activeLocks('2026-12-10', [ev('a', '2026-12-05', 'rsc_tete')], [], [], profile)
    expect(l[0].reason).not.toContain('J14')
    const l2 = activeLocks('2026-12-26', [ev('a', '2026-12-05', 'rsc_tete')], [], [], profile)
    expect(l2[0].reason).not.toContain('J14')
  })

  it('deux KO d’affilée: 60 jours; trois: 182 jours', () => {
    const two = [ev('a', '2026-06-01', 'ko'), ev('b', '2026-12-05', 'rsc_tete')]
    expect(activeLocks('2026-12-06', two, [], [], profile)[0].until).toBe('2027-02-03')
    const three = [ev('z', '2026-03-01', 'ko'), ...two]
    expect(activeLocks('2026-12-06', three, [], [], profile)[0].until).toBe('2027-06-05')
  })

  it('une victoire aux points casse la chaîne', () => {
    const events = [ev('a', '2026-06-01', 'ko'), ev('p', '2026-09-01', 'points'), ev('b', '2026-12-05', 'ko')]
    expect(activeLocks('2026-12-06', events, [], [], profile)[0].until).toBe('2027-01-04')
  })

  it('abandon: 14 jours', () => {
    const l = activeLocks('2026-12-06', [ev('a', '2026-12-05', 'abandon')], [], [], profile)
    expect(l).toHaveLength(1)
    expect(l[0].until).toBe('2026-12-19')
  })

  it('défaite aux points: aucun verrou', () => {
    expect(activeLocks('2026-12-06', [ev('a', '2026-12-05', 'points')], [], [], profile)).toEqual([])
  })

  it('perte de connaissance: 90 jours', () => {
    const l = activeLocks('2026-12-06', [ev('a', '2026-12-05', 'perte_connaissance')], [], [], profile)
    expect(l[0].kind).toBe('aucune_boxe')
    expect(l[0].until).toBe('2027-03-05')
  })

  it('blessure non validée: sans fin; validée: rien', () => {
    const l = activeLocks('2026-12-06', [ev('a', '2026-12-05', 'blessure')], [], [], profile)
    expect(l).toHaveLength(1)
    expect(l[0].until).toBeNull()
    expect(activeLocks('2026-12-06', [ev('a', '2026-12-05', 'blessure', { clearedByDoctor: true })], [], [], profile)).toEqual([])
  })

  it('symptômes à la tête aujourd’hui: aucune_opposition + repos', () => {
    const l = activeLocks('2026-12-06', [], [check('2026-12-06', { headSymptoms: true })], [], profile)
    expect(l.map((x) => x.kind).sort()).toEqual(['aucune_opposition', 'repos'])
    expect(l[0].reason).toContain('consulte un médecin')
  })

  it('douleur épaule 4 aujourd’hui: frappe lourde + au-dessus de la tête', () => {
    const l = activeLocks('2026-12-06', [], [check('2026-12-06', { pains: [{ zone: 'epaule', score: 4 }] })], [], profile)
    expect(l.map((x) => x.kind).sort()).toEqual(['pas_au_dessus_tete', 'pas_de_frappe_lourde'])
  })

  it('douleur main 3: seulement frappe lourde', () => {
    const l = activeLocks('2026-12-06', [], [check('2026-12-06', { pains: [{ zone: 'main', score: 3 }] })], [], profile)
    expect(l.map((x) => x.kind)).toEqual(['pas_de_frappe_lourde'])
  })

  it('douleur levée après 2 jours consécutifs à 0', () => {
    const checks = [
      check('2026-12-04', { pains: [{ zone: 'epaule', score: 4 }] }),
      check('2026-12-05'),
      check('2026-12-06'),
    ]
    expect(activeLocks('2026-12-06', [], checks, [], profile)).toEqual([])
    expect(activeLocks('2026-12-05', [], checks, [], profile)).toHaveLength(2)
  })

  it('un seul jour sans douleur, ou jours non consécutifs: verrou maintenu', () => {
    const checks = [check('2026-12-03', { pains: [{ zone: 'main', score: 5 }] }), check('2026-12-04'), check('2026-12-06')]
    expect(activeLocks('2026-12-06', [], checks, [], profile)).toHaveLength(1)
  })

  it('shoulderRestriction du profil', () => {
    const l = activeLocks('2026-12-06', [], [], [], { ...profile, shoulderRestriction: true })
    expect(l).toHaveLength(1)
    expect(l[0].kind).toBe('pas_au_dessus_tete')
    expect(l[0].until).toBeNull()
  })

  it('sparring avec contact à la tête: aucune_opposition 48 h (jours J, J+1 et J+2)', () => {
    const logs = [log('2026-12-05', { sparring: { rounds: 4, intensity: 3, headContact: true } })]
    const l = activeLocks('2026-12-06', [], [], logs, profile)
    expect(l).toHaveLength(1)
    expect(l[0].kind).toBe('aucune_opposition')
    expect(l[0].until).toBe('2026-12-08')
    expect(activeLocks('2026-12-05', [], [], logs, profile)).toHaveLength(1)
    expect(activeLocks('2026-12-07', [], [], logs, profile)).toHaveLength(1)
    expect(activeLocks('2026-12-08', [], [], logs, profile)).toEqual([])
  })

  it('douleur notée dans une séance (sans douleur au bilan): verrou frappe lourde', () => {
    const logs = [log('2026-12-05', { pains: [{ zone: 'main', score: 4 }] })]
    const checks = [check('2026-12-05')]
    expect(activeLocks('2026-12-05', [], checks, logs, profile).map((x) => x.kind)).toEqual(['pas_de_frappe_lourde'])
    expect(activeLocks('2026-12-06', [], [...checks, check('2026-12-06')], logs, profile).map((x) => x.kind)).toEqual(['pas_de_frappe_lourde'])
  })

  it('douleur de séance: levée seulement après 2 bilans de suite sans douleur', () => {
    const logs = [log('2026-12-05', { pains: [{ zone: 'epaule', score: 5 }] })]
    const checks = [check('2026-12-05'), check('2026-12-06'), check('2026-12-07')]
    expect(activeLocks('2026-12-06', [], checks, logs, profile)).toHaveLength(2)
    expect(activeLocks('2026-12-07', [], checks, logs, profile)).toEqual([])
  })

  it('douleur de séance un jour sans bilan: compte aussi', () => {
    const logs = [log('2026-12-06', { pains: [{ zone: 'main', score: 3 }] })]
    const checks = [check('2026-12-04'), check('2026-12-05')]
    expect(activeLocks('2026-12-06', [], checks, logs, profile).map((x) => x.kind)).toEqual(['pas_de_frappe_lourde'])
  })

  it('sparring sans contact: rien', () => {
    const logs = [log('2026-12-05', { sparring: { rounds: 4, intensity: 3, headContact: false } })]
    expect(activeLocks('2026-12-06', [], [], logs, profile)).toEqual([])
  })

  describe('verrous jamais effaçables (R7)', () => {
    it('KO puis points 10 jours plus tard: le verrou KO reste actif au jour 20', () => {
      const events = [ev('a', '2026-12-05', 'ko'), ev('p', '2026-12-15', 'points')]
      const l = activeLocks('2026-12-25', events, [], [], profile)
      expect(l).toHaveLength(1)
      expect(l[0].until).toBe('2027-01-04')
    })

    it('3 KO puis points 30 jours après: le verrou de 182 jours reste actif', () => {
      const events = [
        ev('a', '2026-03-01', 'ko'), ev('b', '2026-06-01', 'ko'), ev('c', '2026-09-01', 'ko'),
        ev('p', '2026-10-01', 'points'),
      ]
      const l = activeLocks('2026-10-02', events, [], [], profile)
      expect(l.some((x) => x.until === '2027-03-02')).toBe(true)
    })

    it('abandon puis KO: 60 jours pour le KO', () => {
      const events = [ev('a', '2026-12-01', 'abandon'), ev('b', '2026-12-05', 'ko')]
      const l = activeLocks('2026-12-06', events, [], [], profile)
      expect(l.map((x) => x.until).sort()).toEqual(['2026-12-15', '2027-02-03'])
    })

    it('rappel médical présent aux jours 14 et 20, absent aux jours 13 et 21', () => {
      const events = [ev('a', '2026-12-05', 'ko')]
      const has = (d: string) => activeLocks(d, events, [], [], profile)[0].reason.includes('J14')
      expect(has('2026-12-19')).toBe(true)
      expect(has('2026-12-25')).toBe(true)
      expect(has('2026-12-18')).toBe(false)
      expect(has('2026-12-26')).toBe(false)
    })

    it('un événement daté après aujourd’hui est ignoré', () => {
      expect(activeLocks('2026-12-01', [ev('a', '2026-12-05', 'ko')], [], [], profile)).toEqual([])
    })
  })
})
