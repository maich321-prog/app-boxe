// Tests physiques : derniers résultats, nouveau test (dont le test au sac guidé) et historique.
import { useEffect, useRef, useState } from 'preact/hooks'
import { FITNESS_KINDS, formatDelta, formatValue, KIND_ORDER, latestWithDelta, parseDuration, sortTests } from '../domain/fitness'
import type { FitnessKind, FitnessTest } from '../domain/types'
import { Stepper, SwitchRow, Top } from './controls'
import { shortDate } from './format'
import { IconClose } from './icons'
import { SacTimer } from './SacTimer'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

const SAC_TIP = 'Pose ton téléphone et filme-toi : tu recompteras tes coups sur la vidéo, au ralenti si besoin.'
const ROUNDS_HINT = "Rounds de 3 min à rythme de combat, 1 min de repos, jusqu'à ce que tu ne tiennes plus le rythme."

function newId(date: string): string {
  return `${date}-${Date.now().toString(36)}`
}

/** Accepte aussi « 3.58 », « 3,58 » ou « 3 58 » (clavier numérique de l'iPhone). */
const readTime = (v: string) => parseDuration(v.trim().replace(/[.,h' ]+/g, ':'))

export function Tests({ today }: { today: string }) {
  const store = useStore()
  const [tests, setTests] = useState<FitnessTest[] | null>(null)
  const [error, setError] = useState('')
  const [kind, setKind] = useState<FitnessKind>('1km')
  const [date, setDate] = useState(today)
  const [time, setTime] = useState('')
  const [rounds, setRounds] = useState(3)
  const [series, setSeries] = useState(['', '', ''])
  const [sacStep, setSacStep] = useState<'intro' | 'run' | 'form'>('intro')
  const [partner, setPartner] = useState(false)
  const [saved, setSaved] = useState('')
  const saving = useRef(false)

  const reload = () =>
    store.listTests().then(
      (all) => setTests(all),
      () => setError(LOAD_ERROR),
    )
  useEffect(() => {
    reload()
  }, [store])

  const choose = (k: FitnessKind) => {
    setKind(k)
    setError('')
    setSaved('')
    setSacStep('intro')
  }

  async function save(e: Event) {
    e.preventDefault()
    if (saving.current) return
    let value: number | null = null
    if (FITNESS_KINDS[kind].time) {
      value = readTime(time)
      if (value === null) return setError('Écris ton temps en minutes:secondes, par exemple 4:05.')
    } else if (kind === 'rounds') {
      value = rounds
    } else {
      const n = series.map((s) => Number(s.trim()))
      if (n.some((x, i) => series[i].trim() === '' || !Number.isInteger(x) || x < 0)) return setError('Écris le nombre de coups de chaque série.')
      value = n.reduce((a, b) => a + b, 0)
    }
    if (!date) return setError('Choisis la date du test.')
    saving.current = true
    try {
      await store.saveTest({ id: newId(date), date, kind, value })
    } catch {
      setError(SAVE_ERROR)
      return
    } finally {
      saving.current = false
    }
    setError('')
    setTime('')
    setSeries(['', '', ''])
    setSacStep('intro')
    setSaved(`${FITNESS_KINDS[kind].label} : ${formatValue(kind, value)} enregistré.`)
    await reload()
  }

  async function remove(t: FitnessTest) {
    if (!window.confirm('Supprimer ce résultat ?')) return
    try {
      await store.deleteTest(t.id)
    } catch {
      setError(SAVE_ERROR)
      return
    }
    await reload()
  }

  if (kind === 'sac' && sacStep === 'run') {
    return (
      <SacTimer
        partner={partner}
        onCancel={() => setSacStep('intro')}
        onDone={(counts) => {
          setSeries(counts ? counts.map(String) : ['', '', ''])
          setSacStep('form')
        }}
      />
    )
  }

  const total = series.reduce((a, s) => a + (Number.isInteger(Number(s)) && s.trim() !== '' ? Number(s) : 0), 0)
  const showSave = kind !== 'sac' || sacStep === 'form'

  return (
    <section>
      <Top left="Tests physiques" right={<a class="caps top-link" href="#/">Retour</a>} />
      <h1 class="d title">
        Mes <br />
        tests
      </h1>

      {tests === null ? (
        <p class="muted">{error || 'Chargement…'}</p>
      ) : (
        <div class="hist" style="margin-top:10px">
          {KIND_ORDER.map((k) => {
            const r = latestWithDelta(tests, k)
            return (
              <div class="row" key={k}>
                <span>
                  {FITNESS_KINDS[k].label}
                  <small>{r ? `le ${shortDate(r.latest.date)}` : 'Pas encore fait'}</small>
                </span>
                <span class="end">
                  {r?.delta !== undefined && <span class="small" style="color:var(--red-text);font-weight:600">{formatDelta(k, r.delta)}</span>}
                  <b>{r ? formatValue(k, r.latest.value) : '—'}</b>
                </span>
              </div>
            )
          })}
        </div>
      )}

      <form class="group" onSubmit={save}>
        <span class="caps">Nouveau test</span>
        <div class="chips" role="group" aria-label="Type de test">
          {KIND_ORDER.map((k) => (
            <button type="button" key={k} class="chip" aria-pressed={kind === k} onClick={() => choose(k)}>
              {FITNESS_KINDS[k].label}
            </button>
          ))}
        </div>
        {error && (
          <p class="banner error" role="alert">
            {error}
          </p>
        )}
        {saved && (
          <p class="banner" role="status">
            {saved}
          </p>
        )}

        <label class="row" style="margin-top:8px">
          <span>Date</span>
          <input class="inline wide" type="date" aria-label="Date du test" value={date} max={today} onInput={(e) => setDate(e.currentTarget.value)} />
        </label>

        {FITNESS_KINDS[kind].time && (
          <>
            <label class="row">
              <span>Temps</span>
              <input
                class="inline"
                type="text"
                inputMode="decimal"
                placeholder={kind === '5km' ? 'mm:ss' : 'm:ss'}
                aria-label="Temps (minutes:secondes)"
                value={time}
                onInput={(e) => setTime(e.currentTarget.value)}
              />
            </label>
            {kind === '5km' && <p class="hint">Plus d'une heure : h:mm:ss.</p>}
          </>
        )}

        {kind === 'rounds' && (
          <>
            <div class="row">
              <span>Rounds tenus</span>
              <Stepper narrow label="Rounds tenus" minusDisabled={rounds <= 0} onMinus={() => setRounds(Math.max(0, rounds - 1))} onPlus={() => setRounds(rounds + 1)}>
                <output aria-live="polite">{rounds}</output>
              </Stepper>
            </div>
            <p class="hint">{ROUNDS_HINT}</p>
          </>
        )}

        {kind === 'sac' && sacStep === 'intro' && (
          <>
            <p class="hint">3 × 30 s à fond au sac, 30 s de repos entre les séries.</p>
            <p class="tip">{SAC_TIP}</p>
            <div style="margin-top:8px">
              <SwitchRow label="Un partenaire compte" checked={partner} onChange={setPartner} />
            </div>
            <div class="actions">
              <button type="button" class="btn red" onClick={() => setSacStep('run')}>
                Lancer le minuteur
              </button>
            </div>
            <p style="margin-top:10px;text-align:center">
              <button type="button" class="textbtn" onClick={() => setSacStep('form')}>
                J'ai déjà mes chiffres
              </button>
            </p>
          </>
        )}

        {kind === 'sac' && sacStep === 'form' && (
          <>
            {series.map((v, i) => (
              <label class="row" key={i}>
                <span>Série {i + 1}</span>
                <span class="end">
                  <input
                    class="inline"
                    type="text"
                    inputMode="numeric"
                    placeholder="—"
                    aria-label={`Coups série ${i + 1}`}
                    value={v}
                    onInput={(e) => setSeries(series.map((x, j) => (j === i ? e.currentTarget.value : x)))}
                  />
                  <span class="unit">coups</span>
                </span>
              </label>
            ))}
            <div class="row">
              <span>Total</span>
              <span class="d" style="font-size:30px">{total}</span>
            </div>
          </>
        )}

        {showSave && (
          <div class="actions">
            <button type="submit" class="btn red">
              Enregistrer
            </button>
          </div>
        )}
      </form>

      {tests && tests.length > 0 && (
        <div class="group hist">
          <span class="caps">Historique</span>
          {sortTests(tests)
            .reverse()
            .map((t) => (
              <div class="row" key={t.id}>
                <span>
                  {FITNESS_KINDS[t.kind].label}
                  <small>{shortDate(t.date)}</small>
                </span>
                <span class="end">
                  <b>{formatValue(t.kind, t.value)}</b>
                  <button type="button" class="iconbtn" style="margin:-10px -12px -10px 0" aria-label={`Supprimer ${FITNESS_KINDS[t.kind].label} du ${shortDate(t.date)}`} onClick={() => remove(t)}>
                    <IconClose size={16} />
                  </button>
                </span>
              </div>
            ))}
        </div>
      )}
    </section>
  )
}
