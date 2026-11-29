import { describe, it, expect } from 'vitest'
import { morningLight } from '../src/domain/morning'
import { addDays } from '../src/domain/dates'
import type { MorningCheck } from '../src/domain/types'

const TODAY = '2026-03-30'

function check(date: string, o: Partial<MorningCheck> = {}): MorningCheck {
  return {
    date,
    sleepH: 7,
    muscle: 3,
    energy: 3,
    mood: 3,
    sick: false,
    headSymptoms: false,
    busyDay: false,
    pains: [],
    ...o,
  }
}

/** n jours d'historique avant TODAY, scores alternant 15 / 17 (moyenne 16, écart-type 1). */
function history(n: number, o: Partial<MorningCheck> = {}): MorningCheck[] {
  return Array.from({ length: n }, (_, i) => {
    const high = i % 2 === 0
    return check(addDays(TODAY, -(i + 1)), {
      muscle: high ? 4 : 3,
      energy: 5,
      mood: 4,
      ...o,
    })
  })
}

describe('morningLight', () => {
  it('sans bilan : inconnu', () => {
    const r = morningLight(undefined, [])
    expect(r.light).toBe('inconnu')
    expect(r.reasons).toEqual(['Pas de bilan ce matin : règles de base seulement.'])
  })

  it('malade : rouge', () => {
    const r = morningLight(check(TODAY, { sick: true }), [])
    expect(r.light).toBe('rouge')
    expect(r.reasons.join(' ')).toContain('malade')
  })

  it('symptômes à la tête : rouge', () => {
    expect(morningLight(check(TODAY, { headSymptoms: true }), []).light).toBe('rouge')
  })

  it('sommeil 5,5 h : orange', () => {
    expect(morningLight(check(TODAY, { sleepH: 5.5 }), []).light).toBe('orange')
  })

  it('énergie 2 : orange', () => {
    expect(morningLight(check(TODAY, { energy: 2 }), []).light).toBe('orange')
  })

  it('journée chargée : orange', () => {
    expect(morningLight(check(TODAY, { busyDay: true }), []).light).toBe('orange')
  })

  it('tout va bien : vert', () => {
    const r = morningLight(check(TODAY), [])
    expect(r.light).toBe('vert')
  })

  it('moins de 14 jours d\'historique : règle perso désactivée', () => {
    const h = history(10, { muscle: 5, energy: 5, mood: 5 }) // score 20
    expect(morningLight(check(TODAY), h).light).toBe('vert') // score 12
  })

  it('20 jours (moyenne 16, écart-type 1), aujourd\'hui 13 : orange', () => {
    const r = morningLight(check(TODAY, { muscle: 3, energy: 4, mood: 3 }), history(20))
    expect(r.light).toBe('orange')
  })

  it('20 jours, aujourd\'hui 11 : rouge', () => {
    const r = morningLight(check(TODAY, { muscle: 2, energy: 4, mood: 3 }), history(20))
    expect(r.light).toBe('rouge')
  })

  it('3e orange de suite : rouge', () => {
    const h = [
      check(addDays(TODAY, -1), { energy: 2 }),
      check(addDays(TODAY, -2), { energy: 2 }),
    ]
    const r = morningLight(check(TODAY, { energy: 2 }), h)
    expect(r.light).toBe('rouge')
  })

  it('2 oranges de suite seulement : orange', () => {
    const h = [check(addDays(TODAY, -1), { energy: 2 })]
    expect(morningLight(check(TODAY, { energy: 2 }), h).light).toBe('orange')
  })

  it('2 nuits à 6,5 h avec moyenne perso 6,8 h : pas orange', () => {
    const h = history(20, { sleepH: 6.8, muscle: 4, energy: 5, mood: 4 })
    const r = morningLight(check(TODAY, { sleepH: 6.5, muscle: 4, energy: 5, mood: 4 }), [
      check(addDays(TODAY, -1), { sleepH: 6.5, muscle: 4, energy: 5, mood: 4 }),
      ...h.slice(1),
    ])
    expect(r.light).toBe('vert')
  })

  it('2 nuits sous la moyenne perso − 1 h : orange', () => {
    const h = history(20, { sleepH: 7.5, muscle: 4, energy: 5, mood: 4 })
    const r = morningLight(check(TODAY, { sleepH: 6.2, muscle: 4, energy: 5, mood: 4 }), [
      check(addDays(TODAY, -1), { sleepH: 6.2, muscle: 4, energy: 5, mood: 4 }),
      ...h.slice(1),
    ])
    expect(r.light).toBe('orange')
  })

  it('ignore les bilans d\'aujourd\'hui ou du futur dans l\'historique', () => {
    const h = [check(TODAY, { sick: true }), check(addDays(TODAY, 1), { sick: true })]
    expect(morningLight(check(TODAY), h).light).toBe('vert')
  })
})
