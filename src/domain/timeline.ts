// Chronologie d'une séance : liste de segments travail/repos, position dérivée de l'horloge.
import type { SessionTemplate } from '../library/templates'

export interface Segment {
  exerciseId: string
  kind: 'travail' | 'repos'
  durationSec: number
  roundIndex: number
  roundsTotal: number
  cue?: string
}

export function buildTimeline(t: SessionTemplate, volumeFactor: number): Segment[] {
  const out: Segment[] = []
  const last = t.steps.length - 1
  t.steps.forEach((step, i) => {
    const edge = i === 0 || i === last // échauffement et retour au calme : volume inchangé
    const rounds = edge ? step.rounds : Math.max(1, Math.floor(step.rounds * volumeFactor))
    for (let r = 0; r < rounds; r++) {
      out.push({ exerciseId: step.exerciseId, kind: 'travail', durationSec: step.workSec, roundIndex: r, roundsTotal: rounds, cue: step.cue })
      const isVeryLast = i === last && r === rounds - 1
      if (step.restSec > 0 && !isVeryLast) {
        out.push({ exerciseId: step.exerciseId, kind: 'repos', durationSec: step.restSec, roundIndex: r, roundsTotal: rounds })
      }
    }
  })
  return out
}

// Fonction pure de l'horloge : reste exacte après un verrouillage du téléphone.
export function positionAt(
  timeline: Segment[],
  startedAtMs: number,
  pausedTotalMs: number,
  nowMs: number,
): { index: number; remainingSec: number; done: boolean } {
  const elapsedMs = Math.max(0, nowMs - startedAtMs - pausedTotalMs)
  let startMs = 0
  for (let index = 0; index < timeline.length; index++) {
    const endMs = startMs + timeline[index].durationSec * 1000
    if (elapsedMs < endMs) return { index, remainingSec: Math.ceil((endMs - elapsedMs) / 1000), done: false }
    startMs = endMs
  }
  return { index: Math.max(0, timeline.length - 1), remainingSec: 0, done: true }
}
