import { describe, expect, it } from 'vitest'
import { buildTimeline, positionAt, type Segment } from '../src/domain/timeline'
import { TEMPLATES } from '../src/library/templates'

const seg = (kind: 'travail' | 'repos', durationSec: number): Segment => ({
  exerciseId: 'x', kind, durationSec, roundIndex: 0, roundsTotal: 1,
})

describe('buildTimeline', () => {
  const c6 = TEMPLATES['C6_rythme_combat']
  it('C6 : 3 rounds de travail, 2 repos entre rounds, échauffement et retour au calme', () => {
    const tl = buildTimeline(c6, 1)
    const core = tl.filter((s) => s.exerciseId === 'rounds_rythme_combat')
    expect(core.filter((s) => s.kind === 'travail')).toHaveLength(3)
    expect(core.filter((s) => s.kind === 'repos' && s.roundIndex < 2)).toHaveLength(2)
    expect(tl[0].exerciseId).toBe('echauffement_corde')
    expect(tl[tl.length - 1].exerciseId).toBe('retour_calme')
  })
  it('C6 : suite exacte des types, 9 repos, rien après le dernier travail', () => {
    const tl = buildTimeline(c6, 1)
    const kinds = tl.map((s) => (s.kind === 'travail' ? 'T' : 'R')).join('')
    // corde 3 rounds, épaules 1 (0 repos), shadow 2, rythme 3, retour calme 1
    expect(kinds).toBe('TRTRT' + 'RT' + 'TRTR' + 'TRTRTR' + 'T')
    expect(tl.filter((s) => s.kind === 'repos')).toHaveLength(8)
    expect(tl.filter((s) => s.kind === 'travail')).toHaveLength(10)
    expect(tl[tl.length - 1]).toMatchObject({ kind: 'travail', exerciseId: 'retour_calme' })
  })
  it('pas de repos après le tout dernier segment de travail', () => {
    const tl = buildTimeline(c6, 1)
    expect(tl[tl.length - 1].kind).toBe('travail')
  })
  it('volumeFactor 0.7 sur 4 rounds : 2 rounds ; échauffement inchangé ; minimum 1', () => {
    const t = TEMPLATES['T2_distance']
    const work = (code: string, f: number, id: string) =>
      buildTimeline(TEMPLATES[code], f).filter((s) => s.exerciseId === id && s.kind === 'travail').length
    expect(work('T2_distance', 0.7, 'sac_zones_distance')).toBe(2)
    expect(work('T2_distance', 0.3, 'sac_zones_distance')).toBe(1)
    expect(work('T2_distance', 0.5, 'echauffement_corde')).toBe(t.steps[0].rounds)
  })
})

describe('positionAt', () => {
  const tl = [seg('travail', 180), seg('repos', 60)]
  const t0 = 1_000_000
  it('200 s après le départ : repos, 40 s restantes', () => {
    expect(positionAt(tl, t0, 0, t0 + 200_000)).toEqual({ index: 1, remainingSec: 40, done: false })
  })
  it('les pauses décalent la position', () => {
    expect(positionAt(tl, t0, 30_000, t0 + 200_000)).toEqual({ index: 0, remainingSec: 10, done: false })
  })
  it('après la fin : terminé', () => {
    expect(positionAt(tl, t0, 0, t0 + 241_000).done).toBe(true)
  })
})
