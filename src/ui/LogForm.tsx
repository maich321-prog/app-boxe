import { isMobilityCode } from '../domain/mobility'
import { useRef, useState } from 'preact/hooks'
import { addDays, weekdayOf } from '../domain/dates'
import { morningLight } from '../domain/morning'
import type { Light, PainEntry, Profile, SessionLog, Sparring } from '../domain/types'
import { TEMPLATES } from '../library/templates'
import { navigate } from './App'
import { CancelLink, PainChips, PainScores, cleanPains, painNoteError, Scale, Seg, Stepper, SwitchRow, Top } from './controls'
import { SAVE_ERROR, useStore } from './storeContext'

export const RPE_ANCHORS: Record<number, string> = {
  0: 'repos',
  1: 'très facile',
  2: 'très facile',
  3: 'facile (on parle)',
  4: 'facile (on parle)',
  5: 'moyen',
  6: 'moyen',
  7: 'dur',
  8: 'très dur',
  9: 'presque max',
  10: 'maximum',
}
const INTENSITY = ['Léger', 'Modéré', 'Intense', 'Combat']
const GUARD = ['Baissée', 'Parfois', 'Haute']
const DISTANCE = ['Subie', 'Moyenne', 'Maîtrisée']

function newId(): string {
  const c = globalThis.crypto
  if (c && typeof c.randomUUID === 'function') return c.randomUUID()
  return `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function minutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

function clubMinutes(profile: Profile, date: string): number {
  const slot = profile.clubSlots.find((s) => s.weekday === weekdayOf(date))
  return slot ? minutes(slot.end) - minutes(slot.start) : 90
}

const isClubDay = (profile: Profile, date: string) => profile.clubSlots.some((s) => s.weekday === weekdayOf(date))

/** Club noté un jour sans club : on propose le dernier jour de club passé. */
function defaultDate(profile: Profile, today: string, org: 'club' | 'solo'): string {
  if (org !== 'club' || isClubDay(profile, today)) return today
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, -i)
    if (isClubDay(profile, d)) return d
  }
  return today
}

export interface LogFormProps {
  profile: Profile
  today: string
  code?: string
  plannedRpe?: number
  origin?: 'club' | 'solo'
}

export function LogForm({ profile, today, code, plannedRpe, origin }: LogFormProps) {
  const store = useStore()
  const template = code ? TEMPLATES[code] : undefined
  const isMob = isMobilityCode(code)
  const startOrigin = origin ?? (code ? 'solo' : 'club')
  const defaultDuration = (o: 'club' | 'solo', d: string) =>
    String(o === 'club' ? clubMinutes(profile, d) : isMob ? 10 : template ? template.durationMin : 60)
  const startDate = defaultDate(profile, today, startOrigin)
  const [org, setOrg] = useState<'club' | 'solo'>(startOrigin)
  const [date, setDate] = useState(startDate)
  const [duration, setDuration] = useState(() => defaultDuration(startOrigin, startDate))
  const [rpe, setRpe] = useState<number | null>(isMob ? 2 : null)
  const [spar, setSpar] = useState(false)
  const [rounds, setRounds] = useState('3')
  const [intensity, setIntensity] = useState<number | undefined>()
  const [headContact, setHeadContact] = useState(false)
  const [firstAttacks, setFirstAttacks] = useState('')
  const [guard, setGuard] = useState<number | undefined>()
  const [distance, setDistance] = useState<number | undefined>()
  const [pains, setPains] = useState<PainEntry[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  // Garde immédiate (l'état `saving` n'est visible qu'au rendu suivant).
  const savingRef = useRef(false)
  // Un seul id par formulaire : un nouvel essai après un échec réécrit la même séance.
  const id = useRef(newId())
  const dateEdited = useRef(false)
  const durationEdited = useRef(false)

  function changeOrigin(o: 'club' | 'solo') {
    setOrg(o)
    const d = dateEdited.current ? date : defaultDate(profile, today, o)
    setDate(d)
    if (!durationEdited.current) setDuration(defaultDuration(o, d))
  }

  function changeDate(d: string) {
    dateEdited.current = true
    setDate(d)
    if (!durationEdited.current) setDuration(defaultDuration(org, d))
  }

  async function save(e: Event) {
    e.preventDefault()
    if (savingRef.current) return
    const durationMin = parseInt(duration, 10)
    if (!Number.isFinite(durationMin) || durationMin <= 0) return setError('La durée doit être un nombre de minutes.')
    if (rpe === null) return setError('Choisis ton effort (0 à 10).')
    const noteErr = painNoteError(pains)
    if (noteErr) return setError(noteErr)
    const roundsN = parseInt(rounds, 10)
    if (spar && (!Number.isFinite(roundsN) || roundsN <= 0)) return setError('Le nombre de rounds doit être un nombre.')
    if (spar && intensity === undefined) return setError("Choisis l'intensité du sparring.")
    const log: SessionLog = { id: id.current, date, origin: org, durationMin, rpe, pains: cleanPains(pains) }
    if (code) log.templateCode = code
    if (plannedRpe !== undefined && Number.isFinite(plannedRpe)) log.plannedRpe = plannedRpe
    if (spar && intensity !== undefined) {
      const s: Sparring = { rounds: roundsN, intensity: intensity as 1 | 2 | 3 | 4, headContact }
      const fa = parseInt(firstAttacks, 10)
      if (Number.isFinite(fa)) s.firstAttacks = fa
      if (guard !== undefined) s.guard = guard as 0 | 1 | 2
      if (distance !== undefined) s.distance = distance as 0 | 1 | 2
      log.sparring = s
    }
    savingRef.current = true
    setSaving(true)
    try {
      if (org === 'solo' && rpe > 6 && date === today) {
        const checks = await store.listChecks()
        const light: Light = morningLight(checks.find((c) => c.date === today), checks).light
        if (light === 'orange' || light === 'rouge') log.overrideOfLight = light
      }
      await store.saveLog(log)
    } catch {
      setError(SAVE_ERROR)
      savingRef.current = false
      setSaving(false)
      return
    }
    navigate('#/')
  }

  const num = (v: string) => {
    const n = parseInt(v, 10)
    return Number.isFinite(n) ? n : 0
  }
  const setDurationBy = (d: number) => {
    durationEdited.current = true
    setDuration(String(Math.max(5, Math.round((num(duration) + d) / 5) * 5)))
  }

  return (
    <form onSubmit={save}>
      <Top left="Après la séance" right={<CancelLink />} />
      <h1 class="d title">
        Noter <br />
        la séance
      </h1>
      {template && <p class="sub">{template.title}</p>}
      {error && (
        <p class="banner error" role="alert">
          {error}
        </p>
      )}
      <Seg
        label="Où ?"
        options={[{ value: 'club' as const, text: 'Club' }, { value: 'solo' as const, text: 'Seul' }]}
        value={org}
        onChange={changeOrigin}
      />
      <div class="row" style="margin-top:6px">
        <span>Durée</span>
        <Stepper label="Durée" minusDisabled={num(duration) <= 5} onMinus={() => setDurationBy(-5)} onPlus={() => setDurationBy(5)}>
          <input
            type="text"
            inputMode="numeric"
            aria-label="Durée (minutes)"
            value={duration}
            onInput={(e) => {
              durationEdited.current = true
              setDuration(e.currentTarget.value)
            }}
          />
          <span>min</span>
        </Stepper>
      </div>

      <div class="group" style="margin-top:20px">
        <span class="caps">Effort ressenti</span>
        <Scale name="Effort" value={rpe} onChange={setRpe} />
        <p class="scale-l">
          <span>Repos</span>
          <span class="on" aria-live="polite">{rpe === null ? '' : `${rpe} · ${RPE_ANCHORS[rpe].charAt(0).toUpperCase()}${RPE_ANCHORS[rpe].slice(1)}`}</span>
          <span>Max</span>
        </p>
      </div>

      <div style="margin-top:8px">
        <SwitchRow label="Sparring" checked={spar} onChange={setSpar} />
      </div>
      {spar && (
        <>
          <div class="row">
            <span>Rounds</span>
            <Stepper narrow label="Rounds" minusDisabled={num(rounds) <= 1} onMinus={() => setRounds(String(Math.max(1, num(rounds) - 1)))} onPlus={() => setRounds(String(num(rounds) + 1))}>
              <input type="text" inputMode="numeric" aria-label="Rounds de sparring" value={rounds} onInput={(e) => setRounds(e.currentTarget.value)} />
            </Stepper>
          </div>
          <div class="group" style="margin-top:16px">
            <span class="caps">Intensité du sparring</span>
            <Seg label="Intensité" options={INTENSITY.map((text, i) => ({ value: i + 1, text }))} value={intensity} onChange={setIntensity} names={(v) => `Intensité ${v}`} />
          </div>
          <SwitchRow label="Coups à la tête" checked={headContact} onChange={setHeadContact} />
          <div class="row">
            <span>Attaques lancées en premier</span>
            <Stepper
              narrow
              label="Attaques"
              minusDisabled={num(firstAttacks) <= 0}
              onMinus={() => setFirstAttacks(String(Math.max(0, num(firstAttacks) - 1)))}
              onPlus={() => setFirstAttacks(String(num(firstAttacks) + 1))}
            >
              <input type="text" inputMode="numeric" placeholder="—" aria-label="Attaques lancées en premier (total)" value={firstAttacks} onInput={(e) => setFirstAttacks(e.currentTarget.value)} />
            </Stepper>
          </div>
          <div class="group" style="margin-top:16px">
            <span class="caps">Garde</span>
            <Seg label="Garde" options={GUARD.map((text, i) => ({ value: i, text }))} value={guard} onChange={setGuard} names={(v) => `Garde ${v}`} />
          </div>
          <div class="group" style="margin-top:16px">
            <span class="caps">Distance</span>
            <Seg label="Distance" options={DISTANCE.map((text, i) => ({ value: i, text }))} value={distance} onChange={setDistance} names={(v) => `Distance ${v}`} />
          </div>
        </>
      )}

      <div style="margin-top:8px">
        <label class="row">
          <span>Date</span>
          <input class="inline wide" type="date" aria-label="Date" value={date} max={today} onInput={(e) => changeDate(e.currentTarget.value || today)} />
        </label>
      </div>
      <div class="group">
        <span class="caps">Une douleur ?</span>
        <div class="chips">
          <PainChips pains={pains} onChange={setPains} />
        </div>
        <PainScores pains={pains} onChange={setPains} />
      </div>
      <div class="actions">
        <button type="submit" class="btn red" disabled={saving}>
          Enregistrer
        </button>
      </div>
    </form>
  )
}
