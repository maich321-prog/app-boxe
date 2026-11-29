import { useRef, useState } from 'preact/hooks'
import { addDays, weekdayOf } from '../domain/dates'
import { morningLight } from '../domain/morning'
import type { Light, PainEntry, Profile, SessionLog, Sparring } from '../domain/types'
import { TEMPLATES } from '../library/templates'
import { navigate } from './App'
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
const INTENSITY_LABELS = ['contact minimal', 'modéré', 'intense', 'comme en combat']
const GUARD_LABELS = ['je baisse souvent', 'parfois', 'toujours haute']
const DISTANCE_LABELS = ['subie', 'moyenne', 'maîtrisée']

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

function Choice({
  label, options, value, onChange, prefix,
}: {
  label: string
  options: string[]
  value: number | undefined
  onChange: (v: number) => void
  prefix: number
}) {
  return (
    <fieldset class="scale">
      <legend>{label}</legend>
      <div class="choice-col">
        {options.map((text, i) => (
          <button
            type="button"
            key={i}
            class={value === i + prefix ? 'pick wide selected' : 'pick wide'}
            aria-label={`${label} ${i + prefix}`}
            aria-pressed={value === i + prefix}
            onClick={() => onChange(i + prefix)}
          >
            {i + prefix} · {text}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

export function LogForm({ profile, today, code, plannedRpe, origin }: LogFormProps) {
  const store = useStore()
  const template = code ? TEMPLATES[code] : undefined
  const startOrigin = origin ?? (code ? 'solo' : 'club')
  const defaultDuration = (o: 'club' | 'solo', d: string) =>
    String(o === 'club' ? clubMinutes(profile, d) : template ? template.durationMin : 60)
  const startDate = defaultDate(profile, today, startOrigin)
  const [org, setOrg] = useState<'club' | 'solo'>(startOrigin)
  const [date, setDate] = useState(startDate)
  const [duration, setDuration] = useState(() => defaultDuration(startOrigin, startDate))
  const [rpe, setRpe] = useState<number | null>(null)
  const [spar, setSpar] = useState(false)
  const [rounds, setRounds] = useState('3')
  const [intensity, setIntensity] = useState<number | undefined>()
  const [headContact, setHeadContact] = useState(false)
  const [firstAttacks, setFirstAttacks] = useState('')
  const [guard, setGuard] = useState<number | undefined>()
  const [distance, setDistance] = useState<number | undefined>()
  const [painZone, setPainZone] = useState<'' | 'main' | 'epaule' | 'autre'>('')
  const [painScore, setPainScore] = useState(0)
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
    const roundsN = parseInt(rounds, 10)
    if (spar && (!Number.isFinite(roundsN) || roundsN <= 0)) return setError('Le nombre de rounds doit être un nombre.')
    if (spar && intensity === undefined) return setError("Choisis l'intensité du sparring.")
    const pains: PainEntry[] = painZone ? [{ zone: painZone, score: painScore }] : []
    const log: SessionLog = { id: id.current, date, origin: org, durationMin, rpe, pains }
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

  return (
    <form onSubmit={save}>
      <h1>Noter une séance</h1>
      {template && <p class="muted">{template.title}</p>}
      {error && (
        <p class="banner error" role="alert">
          {error}
        </p>
      )}
      <fieldset class="scale">
        <legend>Où ?</legend>
        <div class="scale-row">
          {(['club', 'solo'] as const).map((o) => (
            <button
              type="button"
              key={o}
              class={org === o ? 'pick selected' : 'pick'}
              aria-pressed={org === o}
              onClick={() => changeOrigin(o)}
            >
              {o === 'club' ? 'Club' : 'Seul'}
            </button>
          ))}
        </div>
      </fieldset>
      <label class="field">
        Date
        <input type="date" value={date} max={today} onInput={(e) => changeDate(e.currentTarget.value || today)} />
      </label>
      <label class="field">
        Durée (minutes)
        <input
          type="text"
          inputMode="numeric"
          value={duration}
          onInput={(e) => {
            durationEdited.current = true
            setDuration(e.currentTarget.value)
          }}
        />
      </label>
      <fieldset class="scale">
        <legend>Effort (0 à 10)</legend>
        <div class="rpe-grid">
          {Object.entries(RPE_ANCHORS).map(([n, text]) => (
            <button
              type="button"
              key={n}
              class={rpe === Number(n) ? 'pick rpe selected' : 'pick rpe'}
              aria-label={`Effort ${n}`}
              aria-pressed={rpe === Number(n)}
              onClick={() => setRpe(Number(n))}
            >
              <span>{n}</span>
              <small>{text}</small>
            </button>
          ))}
        </div>
      </fieldset>
      <label class="toggle">
        <input type="checkbox" checked={spar} onChange={(e) => setSpar(e.currentTarget.checked)} />
        <span>J'ai fait du sparring</span>
      </label>
      {spar && (
        <div class="card">
          <label class="field">
            Rounds de sparring
            <input type="text" inputMode="numeric" value={rounds} onInput={(e) => setRounds(e.currentTarget.value)} />
          </label>
          <Choice label="Intensité" options={INTENSITY_LABELS} value={intensity} prefix={1} onChange={setIntensity} />
          <label class="toggle">
            <input type="checkbox" checked={headContact} onChange={(e) => setHeadContact(e.currentTarget.checked)} />
            <span>Contact à la tête</span>
          </label>
          <label class="field">
            Attaques lancées en premier (total)
            <input type="text" inputMode="numeric" value={firstAttacks} onInput={(e) => setFirstAttacks(e.currentTarget.value)} />
          </label>
          <Choice label="Garde" options={GUARD_LABELS} value={guard} prefix={0} onChange={setGuard} />
          <Choice label="Distance" options={DISTANCE_LABELS} value={distance} prefix={0} onChange={setDistance} />
        </div>
      )}
      <label class="field">
        Douleur
        <select value={painZone} onChange={(e) => setPainZone(e.currentTarget.value as typeof painZone)}>
          <option value="">Aucune</option>
          <option value="main">Main</option>
          <option value="epaule">Épaule</option>
          <option value="autre">Autre</option>
        </select>
      </label>
      {painZone && (
        <label class="field">
          Intensité de la douleur (0 à 10) : {painScore}
          <input type="range" min="0" max="10" value={painScore} onInput={(e) => setPainScore(parseInt(e.currentTarget.value, 10))} />
        </label>
      )}
      <button type="submit" class="btn primary" disabled={saving}>
        Enregistrer la séance
      </button>
    </form>
  )
}
