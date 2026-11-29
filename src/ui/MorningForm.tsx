import { useEffect, useRef, useState } from 'preact/hooks'
import type { MorningCheck, PainEntry } from '../domain/types'
import { navigate } from './App'
import { CancelLink, Dots, PainChips, PainScores, cleanPains, painNoteError, Stepper, Top } from './controls'
import { longDate } from './format'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

type Score = 1 | 2 | 3 | 4 | 5

/** « 7 h 30 », « 8 h » */
function hours(h: number): string {
  const m = Math.round((h % 1) * 60)
  return m ? `${Math.floor(h)} h ${String(m).padStart(2, '0')}` : `${Math.floor(h)} h`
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
  const [pains, setPains] = useState<PainEntry[]>([])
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
        fill('weight', () => setWeight(c.weightKg === undefined ? '' : String(c.weightKg).replace('.', ',')))
        fill('sick', () => setSick(c.sick))
        fill('headSymptoms', () => setHeadSymptoms(c.headSymptoms))
        fill('busyDay', () => setBusyDay(c.busyDay))
        fill('pain', () => setPains(c.pains))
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
    const noteErr = painNoteError(pains)
    if (noteErr) return setError(noteErr)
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
      pains: cleanPains(pains),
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

  const flag = (key: string, text: string, value: boolean, set: (v: boolean) => void) => (
    <button type="button" class="chip" aria-pressed={value} onClick={() => edit(key, set)(!value)}>
      {text}
    </button>
  )
  const setSleep = edit('sleepH', setSleepH)

  return (
    <form onSubmit={save}>
      <Top left={longDate(today)} right={<CancelLink />} />
      <h1 class="d title">
        Bilan <br />
        du matin
      </h1>
      <p class="sub">30 secondes.</p>
      {error && (
        <p class="banner error" role="alert">
          {error}
        </p>
      )}
      <div class="row" style="margin-top:14px">
        <span>Sommeil</span>
        <Stepper
          label="Sommeil"
          minusDisabled={sleepH <= 0}
          onMinus={() => setSleep(Math.max(0, sleepH - 0.5))}
          onPlus={() => setSleep(Math.min(14, sleepH + 0.5))}
        >
          <output aria-live="polite">{hours(sleepH)}</output>
        </Stepper>
      </div>
      <Dots label="Muscles" value={muscle} onChange={edit('muscle', setMuscle)} />
      <Dots label="Énergie" value={energy} onChange={edit('energy', setEnergy)} />
      <Dots label="Envie" value={mood} onChange={edit('mood', setMood)} />
      <label class="row">
        <span>Poids</span>
        <span class="end">
          <input
            class="inline"
            type="text"
            inputMode="decimal"
            placeholder="—"
            aria-label="Poids du matin (kg, facultatif)"
            value={weight}
            onInput={(e) => edit('weight', setWeight)(e.currentTarget.value)}
          />
          <span class="unit">kg</span>
        </span>
      </label>
      <div class="group">
        <span class="caps">Quelque chose ne va pas ?</span>
        <div class="chips">
          {flag('sick', 'Malade', sick, setSick)}
          {flag('headSymptoms', 'Mal de tête, vertiges', headSymptoms, setHeadSymptoms)}
          {flag('busyDay', 'Journée chargée', busyDay, setBusyDay)}
          <PainChips pains={pains} onChange={edit('pain', setPains)} />
        </div>
        <PainScores pains={pains} onChange={edit('pain', setPains)} />
      </div>
      <div class="actions">
        <button type="submit" class="btn red" disabled={!loaded}>
          Enregistrer
        </button>
      </div>
    </form>
  )
}
