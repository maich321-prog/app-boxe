import { describe, expect, it } from 'vitest'
import { trainingStreak } from '../src/domain/streak'
import type { SessionLog } from '../src/domain/types'

// 2026-11-29 est un dimanche (jour de repos 7).
const log = (date: string, id = date): SessionLog => ({ id, date, origin: 'solo', durationMin: 30, rpe: 5, pains: [] })

describe('trainingStreak', () => {
  it('0 sans séance', () => {
    expect(trainingStreak('2026-11-26', [], 7)).toBe(0)
  })

  it("compte les jours d'affilée jusqu'à aujourd'hui", () => {
    const logs = ['2026-11-24', '2026-11-25', '2026-11-26'].map((d) => log(d))
    expect(trainingStreak('2026-11-26', logs, 7)).toBe(3)
  })

  it("aujourd'hui sans séance : la série finit hier et reste valable", () => {
    const logs = ['2026-11-24', '2026-11-25'].map((d) => log(d))
    expect(trainingStreak('2026-11-26', logs, 7)).toBe(2)
  })

  it('un jour vide (hors repos) casse la série', () => {
    const logs = ['2026-11-23', '2026-11-25', '2026-11-26'].map((d) => log(d))
    expect(trainingStreak('2026-11-26', logs, 7)).toBe(2)
  })

  it('le jour de repos ne casse pas la série et ne compte pas', () => {
    // sam 28, dim 29 (repos, rien), lun 30
    const logs = ['2026-11-27', '2026-11-28', '2026-11-30'].map((d) => log(d))
    expect(trainingStreak('2026-11-30', logs, 7)).toBe(3)
  })

  it('le jour de repos avec une séance compte', () => {
    const logs = ['2026-11-28', '2026-11-29', '2026-11-30'].map((d) => log(d))
    expect(trainingStreak('2026-11-30', logs, 7)).toBe(3)
  })

  it('hier jour de repos vide, aujourd’hui vide : on remonte avant le repos', () => {
    const logs = ['2026-11-27', '2026-11-28'].map((d) => log(d))
    expect(trainingStreak('2026-11-30', logs, 7)).toBe(2)
  })

  it('plusieurs séances le même jour comptent pour un jour ; le futur est ignoré', () => {
    const logs = [log('2026-11-26', 'a'), log('2026-11-26', 'b'), log('2026-11-27')]
    expect(trainingStreak('2026-11-26', logs, 7)).toBe(1)
  })
})
