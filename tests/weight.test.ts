import { describe, expect, it } from 'vitest'
import { canMakeWeight, plannedWeight, rollingWeight, weightStatus } from '../src/domain/weight'
import type { MorningCheck, Profile } from '../src/domain/types'

const profile = {
  startWeightKg: 58,
  targetWeightKg: 60,
  weightPlanStart: '2026-11-30',
  gainKgPerWeek: 0.25,
} as Profile

const check = (date: string, weightKg?: number): MorningCheck => ({
  date,
  sleepH: 8,
  muscle: 1,
  energy: 3,
  mood: 3,
  weightKg,
  sick: false,
  headSymptoms: false,
  busyDay: false,
  pains: [],
})

describe('plannedWeight', () => {
  it('grows linearly from the start date', () => {
    expect(plannedWeight(profile, '2027-01-11')).toBeCloseTo(59.5, 5)
  })
  it('is capped at the target', () => {
    expect(plannedWeight(profile, '2027-03-01')).toBe(60)
  })
  it('returns the start weight before the plan starts', () => {
    expect(plannedWeight(profile, '2026-11-01')).toBe(58)
  })
})

describe('rollingWeight', () => {
  it('averages the 7 days ending at date', () => {
    const checks = [check('2027-01-01', 57), check('2027-01-05', 58), check('2027-01-07', 59)]
    expect(rollingWeight(checks, '2027-01-07')).toBeCloseTo(58, 5)
  })
  it('ignores values outside the window and missing weights', () => {
    const checks = [check('2027-01-01', 50), check('2027-01-02', 57), check('2027-01-03'), check('2027-01-05', 58), check('2027-01-08', 59)]
    expect(rollingWeight(checks, '2027-01-08')).toBeCloseTo(58, 5)
  })
  it('returns null with fewer than 3 values', () => {
    expect(rollingWeight([check('2027-01-06', 58), check('2027-01-07', 58)], '2027-01-07')).toBeNull()
  })
})

describe('weightStatus', () => {
  it('alerts when the average is more than 1 kg under the plan', () => {
    const checks = [check('2027-01-09', 57.8), check('2027-01-10', 57.8), check('2027-01-11', 57.8)]
    const s = weightStatus(profile, checks, '2027-01-11')
    expect(s.avg).toBeCloseTo(57.8, 5)
    expect(s.planned).toBeCloseTo(59.5, 5)
    expect(s.alert).not.toBeNull()
  })
  it('has no alert when close to the plan', () => {
    const checks = [check('2027-01-09', 59.3), check('2027-01-10', 59.4), check('2027-01-11', 59.5)]
    expect(weightStatus(profile, checks, '2027-01-11').alert).toBeNull()
  })
  it('has no alert without an average', () => {
    const s = weightStatus(profile, [], '2027-01-11')
    expect(s.avg).toBeNull()
    expect(s.alert).toBeNull()
  })
})

describe('canMakeWeight', () => {
  it('refuses -55 with 28 days and advises -60', () => {
    const r = canMakeWeight(60, 55, 28)
    expect(r.ok).toBe(false)
    expect(r.message).toContain('-60')
  })
  it('accepts -55 with 42 days', () => {
    expect(canMakeWeight(60, 55, 42).ok).toBe(true)
  })
  it('accepts 0.1 kg to lose in 3 days for -60', () => {
    expect(canMakeWeight(59.9, 60, 3).ok).toBe(true)
  })
  it('refuses a loss that is too fast for -60', () => {
    const r = canMakeWeight(63, 60, 7)
    expect(r.ok).toBe(false)
    expect(r.message).toContain('coach')
  })
  it('is ok when already under the target', () => {
    expect(canMakeWeight(59, 60, 1).ok).toBe(true)
  })
  it('refuses -55 within 35 days even when the loss is small', () => {
    const r = canMakeWeight(55.5, 55, 30)
    expect(r.ok).toBe(false)
    expect(r.message).toContain('-60')
  })
})
