import { describe, expect, it } from 'vitest'
import { priorConstraints } from '../src/domain/prior'
import type { Profile, SessionLog } from '../src/domain/types'

const profile = {
  clubSlots: [
    { weekday: 1, start: '18:00', end: '19:30' },
    { weekday: 3, start: '19:30', end: '21:00' },
    { weekday: 5, start: '19:30', end: '21:00' },
  ],
} as Profile

const log = (over: Partial<SessionLog> = {}): SessionLog => ({
  id: Math.random().toString(),
  date: '2026-12-02',
  origin: 'solo',
  durationMin: 60,
  rpe: 5,
  pains: [],
  ...over,
})

// 2026-11-30 = lundi ; jeudi = 2026-12-03
const THU = '2026-12-03'

describe('priorConstraints', () => {
  it('historique vide → aucune contrainte', () => {
    const r = priorConstraints(THU, [], profile)
    expect(r).toMatchObject({ maxClass: 'sommet', volumeFactor: 1, forceRest: false, reasons: [] })
    expect(r.clubAssumption[3]).toBe(6)
  })

  it('hier solo rpe 8 (sommet) → maxClass facile', () => {
    const r = priorConstraints(THU, [log({ rpe: 8 })], profile)
    expect(r.maxClass).toBe('facile')
    expect(r.reasons).toContain("Hier c'était un sommet : aujourd'hui facile seulement.")
  })

  it('hier club avec sparring appuyé à la tête (sommet) → maxClass facile', () => {
    const r = priorConstraints(THU, [log({ origin: 'club', rpe: 6, durationMin: 90, sparring: { rounds: 4, intensity: 3, headContact: true } })], profile)
    expect(r.maxClass).toBe('facile')
  })

  it('hier dur (rpe 7) → maxClass moyen', () => {
    const r = priorConstraints(THU, [log({ rpe: 7 })], profile)
    expect(r.maxClass).toBe('moyen')
    expect(r.reasons.some((s) => s.includes('moyen maximum'))).toBe(true)
  })

  it('club de mercredi non loggé → rpe 6 supposé (moyen) → pas de limite', () => {
    const r = priorConstraints(THU, [log({ date: '2026-12-01', rpe: 3 })], profile)
    expect(r.maxClass).toBe('sommet')
  })

  it('club de mercredi loggé rpe 5 → pas de limite', () => {
    const r = priorConstraints(THU, [log({ origin: 'club', rpe: 5, durationMin: 90 })], profile)
    expect(r.maxClass).toBe('sommet')
  })

  it('6 jours consécutifs → repos forcé', () => {
    const logs = ['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02'].map((date) =>
      log({ date, rpe: 4, origin: 'solo' }),
    )
    const r = priorConstraints(THU, logs, profile)
    expect(r.forceRest).toBe(true)
    expect(r.maxClass).toBe('repos')
  })

  it('2 sommets lundi + mercredi → jeudi moyen max', () => {
    const logs = [
      log({ date: '2026-11-30', rpe: 8 }),
      log({ date: '2026-12-02', rpe: 8 }),
    ]
    const r = priorConstraints('2026-12-04', logs, profile)
    expect(r.maxClass).toBe('moyen')
    expect(r.reasons.some((s) => s.includes('2 jours'))).toBe(true)
  })

  it('hier bien plus dur que prévu → volume 0.7', () => {
    const r = priorConstraints(THU, [log({ rpe: 6, plannedRpe: 4 })], profile)
    expect(r.volumeFactor).toBe(0.7)
  })

  it('jours faciles ≥ 6 deux fois → raison seulement', () => {
    const logs = [
      log({ date: '2026-11-28', rpe: 6, plannedRpe: 3 }),
      log({ date: '2026-12-01', rpe: 7, plannedRpe: 3 }),
    ]
    const r = priorConstraints(THU, logs, profile)
    expect(r.reasons.some((s) => s.includes('plus faciles'))).toBe(true)
  })

  it('semaine projetée trop chargée → volume 0.7', () => {
    // chronique 4 semaines de 600 ; cette semaine : lundi énorme
    const logs = [
      ...['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-23'].map((date) =>
        log({ date, rpe: 5, durationMin: 120 }),
      ),
      log({ date: '2026-11-30', rpe: 6, durationMin: 400, origin: 'club' }),
    ]
    const r = priorConstraints('2026-12-02', logs, profile)
    expect(r.volumeFactor).toBe(0.7)
  })

  it('après 28 jours de logs club → moyenne par jour de la semaine', () => {
    const logs = [
      log({ date: '2026-11-11', origin: 'club', rpe: 4 }),
      log({ date: '2026-11-18', origin: 'club', rpe: 5 }),
      log({ date: '2026-11-25', origin: 'club', rpe: 6 }),
      log({ date: '2026-10-28', origin: 'club', rpe: 9 }),
    ]
    const r = priorConstraints(THU, logs, profile)
    expect(r.clubAssumption[3]).toBe(5)
    expect(r.clubAssumption[1]).toBe(6)
  })
})

describe('priorConstraints : date de début', () => {
  // Club mercredi habituellement à RPE 9 (log vieux de plus de 28 jours) : le mercredi supposé serait un sommet.
  const hard = ['2026-10-28', '2026-11-18'].map((date) => log({ id: date, date, origin: 'club', rpe: 9, durationMin: 90 }))
  it('ne crée pas de club virtuel avant startDate', () => {
    const assumed = priorConstraints('2026-12-03', hard, profile)
    expect(assumed.maxClass).toBe('facile') // hier = mercredi supposé sommet
    const withStart = priorConstraints('2026-12-03', hard, { ...profile, startDate: '2026-12-03' })
    expect(withStart.maxClass).toBe('sommet')
  })
  it('garde la règle « pas avant le premier vrai log » même avec un startDate plus ancien', () => {
    // le premier log est le jeudi 12/03 : aucun club supposé avant, même avec un startDate ancien
    const r = priorConstraints('2026-12-04', [log({ date: '2026-12-03', rpe: 3, id: 'z' })], { ...profile, startDate: '2026-11-01' })
    expect(r.maxClass).toBe('sommet')
  })
})
