import { describe, expect, it } from 'vitest'
import {
  formatDelta, formatValue, homeStats, latestWithDelta, parseDuration, FITNESS_KINDS,
} from '../src/domain/fitness'
import { countsFrom, SAC_TIMELINE, seriesAt } from '../src/domain/sacTest'
import type { FitnessTest } from '../src/domain/types'

const t = (id: string, date: string, kind: FitnessTest['kind'], value: number): FitnessTest => ({ id, date, kind, value })

describe('durées', () => {
  it('lit mm:ss et h:mm:ss', () => {
    expect(parseDuration('3:58')).toBe(238)
    expect(parseDuration(' 12:05 ')).toBe(725)
    expect(parseDuration('1:02:03')).toBe(3723)
    expect(parseDuration('65:00')).toBe(3900)
  })
  it('refuse le reste', () => {
    for (const bad of ['', 'abc', '3:7', '3:60', '0:00', '1:60:00', '-1:00', '3']) expect(parseDuration(bad)).toBeNull()
  })
  it('affiche m:ss ou h:mm:ss', () => {
    expect(formatValue('1km', 238)).toBe('3:58')
    expect(formatValue('5km', 3723)).toBe('1:02:03')
    expect(formatValue('sac', 142)).toBe('142')
    expect(formatValue('rounds', 4)).toBe('4')
  })
})

describe('dernier résultat et écart', () => {
  it('null sans résultat', () => {
    expect(latestWithDelta([], '1km')).toBeNull()
  })
  it('un seul résultat : pas d’écart', () => {
    const r = latestWithDelta([t('a', '2026-11-02', '1km', 250)], '1km')
    expect(r?.latest.value).toBe(250)
    expect(r?.previous).toBeUndefined()
    expect(r?.delta).toBeUndefined()
  })
  it('compare au précédent du même type, par date puis id', () => {
    const tests = [
      t('2026-11-29-2', '2026-11-29', '1km', 238),
      t('2026-11-02-1', '2026-11-02', '1km', 250),
      t('2026-11-20-1', '2026-11-20', 'sac', 124),
      t('2026-11-29-1', '2026-11-29', '1km', 245),
    ]
    const r = latestWithDelta(tests, '1km')!
    expect(r.latest.id).toBe('2026-11-29-2')
    expect(r.previous?.id).toBe('2026-11-29-1')
    expect(r.delta).toBe(-7)
    expect(r.improved).toBe(true)
  })
  it('plus haut = mieux pour le sac et les rounds', () => {
    const r = latestWithDelta([t('a', '2026-11-01', 'sac', 124), t('b', '2026-11-29', 'sac', 142)], 'sac')!
    expect(r.delta).toBe(18)
    expect(r.improved).toBe(true)
    expect(FITNESS_KINDS.rounds.lowerIsBetter).toBe(false)
    expect(FITNESS_KINDS['3km'].lowerIsBetter).toBe(true)
  })
  it('un temps plus long n’est pas un progrès', () => {
    const r = latestWithDelta([t('a', '2026-11-01', '1km', 240), t('b', '2026-11-29', '1km', 250)], '1km')!
    expect(r.improved).toBe(false)
  })
  it('écarts lisibles', () => {
    expect(formatDelta('1km', -12)).toBe('−12 s')
    expect(formatDelta('3km', 75)).toBe('+1:15')
    expect(formatDelta('sac', 18)).toBe('+18')
    expect(formatDelta('rounds', -1)).toBe('−1')
    expect(formatDelta('sac', 0)).toBe('=')
  })
})

describe('stats de l’accueil', () => {
  it('1 km, puis 3 km, puis 5 km ; sac puis rounds', () => {
    expect(homeStats([])).toEqual(['1km', 'sac'])
    expect(homeStats([t('a', '2026-11-01', '5km', 1500), t('b', '2026-11-01', 'rounds', 3)])).toEqual(['5km', 'rounds'])
    expect(homeStats([t('a', '2026-11-01', '5km', 1500), t('c', '2026-11-01', '3km', 800)])).toEqual(['3km', 'sac'])
    expect(
      homeStats([t('c', '2026-11-01', '3km', 800), t('d', '2026-11-02', '1km', 240), t('e', '2026-11-02', 'sac', 120), t('f', '2026-11-02', 'rounds', 3)]),
    ).toEqual(['1km', 'sac'])
  })
})

describe('test au sac : minuteur', () => {
  it('préparation, puis 3 × 30 s de travail avec 30 s de repos entre', () => {
    const work = SAC_TIMELINE.filter((s) => s.kind === 'travail')
    expect(work.map((s) => s.durationSec)).toEqual([30, 30, 30])
    expect(work.map((s) => s.roundIndex)).toEqual([0, 1, 2])
    expect(SAC_TIMELINE[0].kind).toBe('repos')
    expect(SAC_TIMELINE.at(-1)?.kind).toBe('travail')
    expect(SAC_TIMELINE.slice(1).map((s) => `${s.kind}:${s.durationSec}`)).toEqual([
      'travail:30', 'repos:30', 'travail:30', 'repos:30', 'travail:30',
    ])
  })
})

describe('test au sac : compteur du partenaire', () => {
  it('chaque appui va dans la série en cours ; pendant un repos, dans la série qui vient de finir', () => {
    expect(seriesAt(SAC_TIMELINE, 0)).toBeNull() // préparation
    expect(seriesAt(SAC_TIMELINE, 1)).toBe(0)
    expect(seriesAt(SAC_TIMELINE, 2)).toBe(0)
    expect(seriesAt(SAC_TIMELINE, 3)).toBe(1)
    expect(seriesAt(SAC_TIMELINE, 5)).toBe(2)
  })
  it('compte par série, −1 retire le dernier appui', () => {
    expect(countsFrom([])).toEqual([0, 0, 0])
    expect(countsFrom([0, 0, 1, 2, 2, 2])).toEqual([2, 1, 3])
    expect(countsFrom([0, 0, 1, 2, 2, 2].slice(0, -1))).toEqual([2, 1, 2])
  })
})
