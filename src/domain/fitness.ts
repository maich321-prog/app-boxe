// Tests physiques : formats, dernier résultat et progrès.
import type { FitnessKind, FitnessTest } from './types'

export const FITNESS_KINDS: Record<FitnessKind, { label: string; time: boolean; lowerIsBetter: boolean }> = {
  '1km': { label: '1 km', time: true, lowerIsBetter: true },
  '3km': { label: '3 km', time: true, lowerIsBetter: true },
  '5km': { label: '5 km', time: true, lowerIsBetter: true },
  sac: { label: 'Test au sac', time: false, lowerIsBetter: false },
  rounds: { label: 'Rounds tenus', time: false, lowerIsBetter: false },
}
export const KIND_ORDER: FitnessKind[] = ['1km', '3km', '5km', 'sac', 'rounds']

/** « m:ss » ou « h:mm:ss » → secondes (> 0) ; null si illisible. */
export function parseDuration(text: string): number | null {
  const m = /^(?:(\d+):([0-5]\d):([0-5]\d)|(\d+):([0-5]\d))$/.exec(text.trim())
  if (!m) return null
  const s = m[1] !== undefined ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : Number(m[4]) * 60 + Number(m[5])
  return s > 0 ? s : null
}

const pad = (n: number) => String(n).padStart(2, '0')

export function formatDuration(sec: number): string {
  const s = Math.round(Math.abs(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`
}

export function formatValue(kind: FitnessKind, v: number): string {
  return FITNESS_KINDS[kind].time ? formatDuration(v) : String(v)
}

const MINUS = '−'

export function formatDelta(kind: FitnessKind, d: number): string {
  if (d === 0) return '='
  const sign = d < 0 ? MINUS : '+'
  if (!FITNESS_KINDS[kind].time) return `${sign}${Math.abs(d)}`
  return Math.abs(d) < 60 ? `${sign}${Math.abs(d)} s` : `${sign}${formatDuration(d)}`
}

export function sortTests(tests: FitnessTest[]): FitnessTest[] {
  return [...tests].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
}

export interface LatestResult {
  latest: FitnessTest
  previous?: FitnessTest
  delta?: number
  improved?: boolean
}

export function latestWithDelta(tests: FitnessTest[], kind: FitnessKind): LatestResult | null {
  const mine = sortTests(tests.filter((t) => t.kind === kind))
  const latest = mine.at(-1)
  if (!latest) return null
  const previous = mine.at(-2)
  if (!previous) return { latest }
  const delta = latest.value - previous.value
  const improved = FITNESS_KINDS[kind].lowerIsBetter ? delta < 0 : delta > 0
  return { latest, previous, delta, improved }
}

/** Les deux stats de l'accueil : course (1 km, sinon 3 km, sinon 5 km) et sac (sinon rounds tenus). */
export function homeStats(tests: FitnessTest[]): [FitnessKind, FitnessKind] {
  const has = (k: FitnessKind) => tests.some((t) => t.kind === k)
  const run = (['1km', '3km', '5km'] as const).find(has) ?? '1km'
  const power = (['sac', 'rounds'] as const).find(has) ?? 'sac'
  return [run, power]
}
