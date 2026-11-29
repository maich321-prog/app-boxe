import { useEffect, useRef, useState } from 'preact/hooks'
import type { MorningCheck, PainEntry } from '../domain/types'
import { navigate } from './App'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

type Score = 1 | 2 | 3 | 4 | 5
const SCORES: Score[] = [1, 2, 3, 4, 5]

function Scale({ label, value, onChange }: { label: string; value: Score; onChange: (v: Score) => void }) {
  return (
    <fieldset class="scale">
      <legend>{label}</legend>
      <div class="scale-row">
        {SCORES.map((n) => (
          <button
            type="button"
            key={n}
            class={n === value ? 'pick selected' : 'pick'}
            aria-label={`${label} ${n}`}
            aria-pressed={n === value}
            onClick={() => onChange(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <small class="muted">1 = très bas, 5 = au top</small>
    </fieldset>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label class="toggle">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
      <span>{label}</span>
    </label>
  )
}

export function MorningForm({ today }: { today: string }) {
  const store = useStore()
  const [sleepH, setSleepH] = useState(8)
  const [muscle, setMuscle] = useState<Score>(3)
  const [energy, setEnergy] = useState<Score>(3)
  const [mood, setMood] = useState<Score>(3)
  const [weight, setWeight] = useState('')
  const [sick, setSick] = useState(false)
  const [headSymptoms, setHeadSymptoms] = useState(false)
  const [busyDay, setBusyDay] = useState(false)
  const [painZone, setPainZone] = useState<'' | 'main' | 'epaule' | 'autre'>('')
  const [painScore, setPainScore] = useState(0)
  const [otherPains, setOtherPains] = useState<PainEntry[]>([])
  const [error, setError] = useState('')
  // Enregistrer reste bloqué tant que le bilan déjà noté n'est pas chargé (sinon on l'écraserait).
  const [loaded, setLoaded] = useState(false)
  // Champs déjà touchés : le chargement ne les écrase pas.
  const touched = useRef(new Set<string>())
  const edit = <T,>(key: string, setter: (v: T) => void) => (v: T) => {
    touched.current.add(key)
    setter(v)
  }

  useEffect(() => {
    let cancelled = false
    store.listChecks().then((all) => {
      if (cancelled) return
      const c = all.find((x) => x.date === today)
      if (c) {
        const fill = (key: string, apply: () => void) => {
          if (!touched.current.has(key)) apply()
        }
        fill('sleepH', () => setSleepH(c.sleepH))
        fill('muscle', () => setMuscle(c.muscle))
        fill('energy', () => setEnergy(c.energy))
        fill('mood', () => setMood(c.mood))
        fill('weight', () => setWeight(c.weightKg === undefined ? '' : String(c.weightKg)))
        fill('sick', () => setSick(c.sick))
        fill('headSymptoms', () => setHeadSymptoms(c.headSymptoms))
        fill('busyDay', () => setBusyDay(c.busyDay))
        fill('pain', () => {
          if (c.pains[0]) {
            setPainZone(c.pains[0].zone)
            setPainScore(c.pains[0].score)
          }
          setOtherPains(c.pains.slice(1))
        })
      }
      setLoaded(true)
    }).catch(() => {
      if (!cancelled) setError(LOAD_ERROR)
    })
    return () => {
      cancelled = true
    }
  }, [store, today])

  async function save(e: Event) {
    e.preventDefault()
    if (!loaded) return
    const w = parseFloat(weight.replace(',', '.'))
    const c: MorningCheck = {
      date: today,
      sleepH,
      muscle,
      energy,
      mood,
      sick,
      headSymptoms,
      busyDay,
      pains: [...(painZone ? [{ zone: painZone, score: painScore }] : []), ...otherPains],
    }
    if (Number.isFinite(w)) c.weightKg = w
    try {
      await store.saveCheck(c)
    } catch {
      setError(SAVE_ERROR)
      return
    }
    navigate('#/')
  }

  return (
    <form onSubmit={save}>
      <h1>Bilan du matin</h1>
      {error && (
        <p class="banner error" role="alert">
          {error}
        </p>
      )}
      <label class="field">
        Sommeil (heures)
        <input
          type="number"
          step="0.5"
          min="0"
          max="14"
          inputMode="decimal"
          value={sleepH}
          onInput={(e) => edit('sleepH', setSleepH)(parseFloat(e.currentTarget.value) || 0)}
        />
      </label>
      <Scale label="Muscles" value={muscle} onChange={edit('muscle', setMuscle)} />
      <Scale label="Énergie" value={energy} onChange={edit('energy', setEnergy)} />
      <Scale label="Humeur" value={mood} onChange={edit('mood', setMood)} />
      <label class="field">
        Poids du matin (kg, facultatif)
        <input type="text" inputMode="decimal" value={weight} onInput={(e) => edit('weight', setWeight)(e.currentTarget.value)} />
      </label>
      <Toggle label="Je suis malade" checked={sick} onChange={edit('sick', setSick)} />
      <Toggle label="Maux de tête, vertiges ou nausées" checked={headSymptoms} onChange={edit('headSymptoms', setHeadSymptoms)} />
      <Toggle label="Journée chargée" checked={busyDay} onChange={edit('busyDay', setBusyDay)} />
      <label class="field">
        Douleur
        <select value={painZone} onChange={(e) => edit('pain', setPainZone)(e.currentTarget.value as typeof painZone)}>
          <option value="">Aucune</option>
          <option value="main">Main</option>
          <option value="epaule">Épaule</option>
          <option value="autre">Autre</option>
        </select>
      </label>
      {painZone && (
        <label class="field">
          Intensité de la douleur (0 à 10) : {painScore}
          <input
            type="range"
            min="0"
            max="10"
            value={painScore}
            onInput={(e) => edit('pain', setPainScore)(parseInt(e.currentTarget.value, 10))}
          />
        </label>
      )}
      <button type="submit" class="btn primary" disabled={!loaded}>
        Enregistrer
      </button>
    </form>
  )
}
