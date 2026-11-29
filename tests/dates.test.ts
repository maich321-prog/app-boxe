import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatDateFR, toLocalISO, weekdayOf } from '../src/domain/dates'

describe('dates', () => {
  it('toLocalISO uses local components, not UTC', () => {
    expect(toLocalISO(new Date(2026, 10, 28, 23, 30))).toBe('2026-11-28')
  })
  it('weekdayOf: lundi=1, dimanche=7', () => {
    expect(weekdayOf('2026-11-30')).toBe(1)
    expect(weekdayOf('2026-11-29')).toBe(7)
  })
  it('addDays crosses year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
  it('daysBetween', () => {
    expect(daysBetween('2026-11-28', '2026-12-28')).toBe(30)
  })
  it('formatDateFR: jj/mm/aaaa', () => {
    expect(formatDateFR('2026-12-05')).toBe('05/12/2026')
  })
})
