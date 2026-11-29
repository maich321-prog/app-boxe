import { describe, expect, it } from 'vitest'
import { mobilityDay } from '../src/domain/mobility'
import { dayClass, weekLoad } from '../src/domain/load'
import { planDay } from '../src/domain/planner'
import { priorConstraints } from '../src/domain/prior'
import { trainingStreak } from '../src/domain/streak'
import type { Profile, SessionLog } from '../src/domain/types'
import { defaultProfile } from '../src/storage/db'

const profile = { ...defaultProfile('2026-11-29'), startDate: '2026-12-01' } as Profile
const log = (date: string, over: Partial<SessionLog> = {}): SessionLog => ({
  id: date + (over.templateCode ?? ''), date, origin: 'solo', durationMin: 10, rpe: 2, pains: [], ...over,
})
const mob = (date: string) => log(date, { templateCode: 'MOB1' })

describe('mobilityDay', () => {
  it('jour 1 sans routine notée', () => {
    expect(mobilityDay('2026-12-01', profile, [])).toBe(1)
  })
  it('avance d’un cran par routine notée, sans sauter quand un matin est manqué', () => {
    expect(mobilityDay('2026-12-02', profile, [mob('2026-12-01')])).toBe(2)
    expect(mobilityDay('2026-12-09', profile, [mob('2026-12-01'), mob('2026-12-05')])).toBe(3)
  })
  it('revient au jour 1 après 7', () => {
    const logs = Array.from({ length: 7 }, (_, i) => mob(`2026-12-0${i + 1}`))
    expect(mobilityDay('2026-12-08', profile, logs)).toBe(1)
    expect(mobilityDay('2026-12-09', profile, [...logs, mob('2026-12-08')])).toBe(2)
  })
  it('ignore les séances normales et les routines d’avant le début', () => {
    expect(mobilityDay('2026-12-02', profile, [log('2026-12-01', { templateCode: 'T1_garde' }), mob('2026-11-20')])).toBe(1)
  })
})

describe('la mobilité n’est pas de l’entraînement', () => {
  it('ne compte pas dans la série', () => {
    expect(trainingStreak('2026-12-02', [mob('2026-12-01'), mob('2026-12-02')], 7)).toBe(0)
    expect(trainingStreak('2026-12-02', [mob('2026-12-01'), log('2026-12-02')], 7)).toBe(1)
  })
  it('ne compte pas dans la charge ni la classe du jour', () => {
    expect(weekLoad('2026-11-30', [mob('2026-12-01')])).toBe(0)
    expect(dayClass('2026-12-01', [mob('2026-12-01')])).toBe('repos')
  })
  it('ne déclenche aucune contrainte du planificateur (6 jours de suite)', () => {
    const logs = ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01'].map(mob)
    const r = priorConstraints('2026-12-02', [log('2026-11-20'), ...logs], profile)
    expect(r.forceRest).toBe(false)
    expect(r.maxClass).toBe('sommet')
  })
  it('le planificateur donne le même plan avec ou sans routines MOB', () => {
    const base = [log('2026-11-25', { templateCode: 'T1_garde', rpe: 4, durationMin: 40 })]
    const run = (logs: SessionLog[]) => planDay({ today: '2026-12-02', profile, check: undefined, checks: [], logs, events: [] })
    expect(run([...base, mob('2026-12-01')])).toEqual(run(base))
  })
})
