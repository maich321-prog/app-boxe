// Test au sac : 3 × 30 s à fond, 30 s de repos entre. Compteur du partenaire réparti par série.
import type { Segment } from './timeline'

export const SAC_PREP_SEC = 10
export const SAC_SERIES = 3

const work = (i: number): Segment => ({ exerciseId: 'sac', kind: 'travail', durationSec: 30, roundIndex: i, roundsTotal: SAC_SERIES })
const rest = (i: number): Segment => ({ exerciseId: 'sac', kind: 'repos', durationSec: 30, roundIndex: i, roundsTotal: SAC_SERIES })

/** 10 s pour se mettre en place, puis travail / repos / travail / repos / travail. */
export const SAC_TIMELINE: Segment[] = [
  { exerciseId: 'preparation', kind: 'repos', durationSec: SAC_PREP_SEC, roundIndex: 0, roundsTotal: SAC_SERIES },
  work(0), rest(0), work(1), rest(1), work(2),
]

/** Série qui reçoit un appui au segment `index` : null pendant la préparation. */
export function seriesAt(timeline: Segment[], index: number): number | null {
  for (let i = index; i >= 0; i--) if (timeline[i].kind === 'travail') return timeline[i].roundIndex
  return null
}

/** Appuis (numéro de série de chacun) → total par série. */
export function countsFrom(taps: number[]): number[] {
  const out = Array.from({ length: SAC_SERIES }, () => 0)
  for (const s of taps) if (s >= 0 && s < SAC_SERIES) out[s]++
  return out
}
