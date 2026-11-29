import { describe, expect, it } from 'vitest'
import { chronicWeeklyMean, dayClass, sessionClass, sessionLoad, weekLoad } from '../src/domain/load'
import type { SessionLog } from '../src/domain/types'

const log = (over: Partial<SessionLog> = {}): SessionLog => ({
  id: 'x',
  date: '2026-11-28',
  origin: 'solo',
  durationMin: 60,
  rpe: 5,
  pains: [],
  ...over,
})

describe('sessionLoad', () => {
  it('= rpe × durée', () => {
    expect(sessionLoad(log({ durationMin: 90, rpe: 6 }))).toBe(540)
  })
})

describe('sessionClass', () => {
  it('rpe ≥ 8 → sommet', () => expect(sessionClass(log({ rpe: 8 }))).toBe('sommet'))
  it('rpe 7 → dur', () => expect(sessionClass(log({ rpe: 7 }))).toBe('dur'))
  it('rpe 5-6 → moyen', () => {
    expect(sessionClass(log({ rpe: 5 }))).toBe('moyen')
    expect(sessionClass(log({ rpe: 6 }))).toBe('moyen')
  })
  it('rpe ≤ 4 → facile', () => expect(sessionClass(log({ rpe: 4 }))).toBe('facile'))
  it('sparring tête intensité 3 → sommet', () => {
    const s = log({ rpe: 6, sparring: { rounds: 3, intensity: 3, headContact: true } })
    expect(sessionClass(s)).toBe('sommet')
  })
  it('sparring tête intensité 2 → moyen', () => {
    const s = log({ rpe: 6, sparring: { rounds: 3, intensity: 2, headContact: true } })
    expect(sessionClass(s)).toBe('moyen')
  })
})

describe('dayClass', () => {
  it('max des séances du jour', () => {
    const logs = [log({ rpe: 3 }), log({ rpe: 7 })]
    expect(dayClass('2026-11-28', logs)).toBe('dur')
  })
  it('repos sans séance', () => expect(dayClass('2026-11-27', [log()])).toBe('repos'))
  it('une séance datée 28/11 saisie à 21h30 compte pour le 28/11', () => {
    const created = new Date(2026, 10, 28, 21, 30)
    const l = log({ date: '2026-11-28', rpe: 8 })
    expect(created.getDate()).toBe(28)
    expect(dayClass('2026-11-28', [l])).toBe('sommet')
    expect(dayClass('2026-11-29', [l])).toBe('repos')
  })
})

describe('weekLoad / chronicWeeklyMean', () => {
  // semaine du lundi 2026-11-23 au dimanche 2026-11-29
  it('weekLoad lundi-dimanche', () => {
    const logs = [
      log({ date: '2026-11-22', rpe: 5, durationMin: 60 }), // dimanche d'avant : exclu
      log({ date: '2026-11-23', rpe: 5, durationMin: 60 }), // 300
      log({ date: '2026-11-29', rpe: 6, durationMin: 60 }), // 360
      log({ date: '2026-11-30', rpe: 9, durationMin: 60 }), // exclu
    ]
    expect(weekLoad('2026-11-23', logs)).toBe(660)
  })
  it('chronicWeeklyMean : 4 semaines pleines avant la semaine courante', () => {
    const logs = [
      log({ date: '2026-11-30', rpe: 10, durationMin: 100 }), // semaine courante : exclue
      log({ date: '2026-11-25', rpe: 5, durationMin: 100 }), // 500 (S-1)
      log({ date: '2026-11-18', rpe: 5, durationMin: 100 }), // 500 (S-2)
      log({ date: '2026-11-11', rpe: 5, durationMin: 100 }), // 500 (S-3)
      log({ date: '2026-11-04', rpe: 5, durationMin: 200 }), // 1000 (S-4)
      log({ date: '2026-10-28', rpe: 9, durationMin: 100 }), // S-5 : exclue
    ]
    expect(chronicWeeklyMean('2026-12-02', logs)).toBe(625)
  })
})
