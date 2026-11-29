import { useEffect, useMemo, useRef, useState } from 'preact/hooks'
import { buildTimeline, positionAt } from '../domain/timeline'
import { EXERCISES } from '../library/exercises'
import { TEMPLATES } from '../library/templates'
import { beep, keepAwake, say, unlockAudio } from './audio'
import { IconChevron, IconPause, IconPlay, IconSkip, IconSquare, QualityChip } from './icons'

const UNKNOWN = "Cette séance n'existe pas."

interface Saved {
  startedAt: number | null
  pausedTotal: number
  pausedAt: number | null
  vf: number
  savedAt: number
}

const GRACE_MS = 10 * 60 * 1000
const MAX_AGE_MS = 12 * 3600 * 1000

const key = (code: string) => `seance:${code}`

function fresh(vf: number): Saved {
  return { startedAt: null, pausedTotal: 0, pausedAt: null, vf, savedAt: Date.now() }
}

// Reprend l'état sauvegardé seulement s'il est récent et cohérent ; sinon séance neuve.
function load(code: string, vf: number, totalMs: number): Saved {
  try {
    const raw = sessionStorage.getItem(key(code))
    if (raw) {
      const s = JSON.parse(raw) as Saved
      const now = Date.now()
      const ref = s.pausedAt ?? now
      const ok =
        typeof s.startedAt === 'number' &&
        s.vf === vf &&
        typeof s.savedAt === 'number' &&
        now - s.savedAt <= MAX_AGE_MS &&
        ref <= s.startedAt + s.pausedTotal + totalMs + GRACE_MS
      if (ok) return s
      sessionStorage.removeItem(key(code))
    }
  } catch {
    /* ignoré */
  }
  return fresh(vf)
}

function mmss(sec: number): string {
  const s = Math.max(0, sec)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function Session({ code, volumeFactor }: { code: string; volumeFactor: number }) {
  if (!TEMPLATES[code]) {
    return (
      <section>
        <h1>Séance</h1>
        <p class="banner error" role="alert">{UNKNOWN}</p>
        <a class="btn" href="#/">Retour à Aujourd'hui</a>
      </section>
    )
  }
  return <Running code={code} volumeFactor={volumeFactor} />
}

function Running({ code, volumeFactor }: { code: string; volumeFactor: number }) {
  const template = TEMPLATES[code]
  const vf = Math.min(1, Math.max(0.3, Number.isFinite(volumeFactor) ? volumeFactor : 1))
  const timeline = useMemo(() => buildTimeline(template, vf), [template, vf])
  const [saved, setSaved] = useState<Saved>(() => load(code, vf, timeline.reduce((n, x) => n + x.durationSec * 1000, 0)))
  const [, setTick] = useState(0)
  const [muted, setMuted] = useState(false)
  const mutedRef = useRef(false)
  mutedRef.current = muted
  const announced = useRef(-1)
  const warned = useRef(-1)

  const update = (s: Saved) => {
    s = { ...s, vf, savedAt: Date.now() }
    setSaved(s)
    try {
      sessionStorage.setItem(key(code), JSON.stringify(s))
    } catch {
      /* ignoré */
    }
  }

  const started = saved.startedAt !== null
  const paused = saved.pausedAt !== null
  const pos = started
    ? positionAt(timeline, saved.startedAt!, saved.pausedTotal, saved.pausedAt ?? Date.now())
    : { index: 0, remainingSec: timeline[0].durationSec, done: false }
  const seg = timeline[pos.index]
  const running = started && !paused && !pos.done

  const stop = () => {
    if (window.confirm('Arrêter la séance ?')) finish()
  }
  const finish = () => {
    try {
      sessionStorage.removeItem(key(code))
    } catch {
      /* ignoré */
    }
    location.hash = `#/noter?code=${encodeURIComponent(code)}&prpe=${template.rpeTarget}`
  }

  // Le minuteur sert seulement à redessiner ; le temps vient de l'horloge.
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setTick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    if (!running) return
    let release: (() => void) | undefined
    let cancelled = false
    keepAwake()
      .then((r) => (cancelled ? r() : (release = r)))
      .catch(() => {})
    return () => {
      cancelled = true
      release?.()
    }
  }, [running])

  // Annonce et bip au début de chaque segment.
  useEffect(() => {
    if (!running || announced.current === pos.index) return
    announced.current = pos.index
    beep(seg.kind === 'travail' ? 'debut' : 'fin')
    const ex = EXERCISES[seg.exerciseId]
    if (mutedRef.current) return
    if (seg.kind === 'travail' && ex) say(`${ex.name}. ${seg.cue ?? ex.intensity.cue}`)
    else if (seg.kind === 'repos') say('Repos.')
  }, [running, pos.index])

  useEffect(() => {
    if (running && pos.remainingSec <= 10 && warned.current !== pos.index && seg.durationSec > 10) {
      warned.current = pos.index
      beep('10s')
    }
  }, [running, pos.index, pos.remainingSec])

  useEffect(() => {
    if (started && pos.done) {
      beep('fin')
      finish()
    }
  }, [started, pos.done])

  const start = () => {
    unlockAudio()
    update({ ...saved, startedAt: Date.now(), pausedTotal: 0, pausedAt: null })
  }
  const pause = () => update({ ...saved, pausedAt: Date.now() })
  const resume = () => {
    unlockAudio()
    update({ ...saved, pausedTotal: saved.pausedTotal + (Date.now() - saved.pausedAt!), pausedAt: null })
  }
  // Avance l'horloge de ce qui reste du segment courant.
  const skip = () => update({ ...saved, pausedTotal: saved.pausedTotal - pos.remainingSec * 1000 })

  const ex = EXERCISES[seg.exerciseId]
  const nextWork = timeline.slice(pos.index + 1).find((s) => s.kind === 'travail')
  const next = nextWork ? EXERCISES[nextWork.exerciseId] : undefined

  const phase = seg.kind === 'repos' ? 'rest' : 'work'
  const final = started && pos.remainingSec <= 10 && seg.durationSec > 10

  return (
    <section class={`session ph-${final ? 'final' : phase}`} onPointerDown={unlockAudio}>
      <div class="session-top">
        <QualityChip quality={template.quality} />
        <p class="muted">{template.title}</p>
      </div>
      <h1>{seg.kind === 'repos' ? 'Repos' : ex?.name ?? seg.exerciseId}</h1>
      <div class="clock">
        <p class="phase">{phase === 'rest' ? 'REPOS' : 'TRAVAIL'}</p>
        <div class="countdown" role="timer" aria-label="Temps restant">{mmss(pos.remainingSec)}</div>
        <p class="round">Round {seg.roundIndex + 1}/{seg.roundsTotal}</p>
      </div>

      <div class="session-tools">
        <label class="toggle">
          <input type="checkbox" checked={muted} onChange={(e) => setMuted((e.target as HTMLInputElement).checked)} />
          Couper la voix
        </label>
        <button class="btn small ghost" onClick={stop}>
          <IconSquare size={16} />
          Arrêter
        </button>
      </div>

      <div class="controls">
        {!started && <button class="btn primary grow" onClick={start}><IconPlay size={20} />Démarrer</button>}
        {started && !paused && <button class="btn grow" onClick={pause}><IconPause size={20} />Pause</button>}
        {started && paused && <button class="btn primary grow" onClick={resume}><IconPlay size={20} />Reprendre</button>}
        {started && <button class="btn" onClick={skip}><IconSkip size={20} />Passer</button>}
      </div>

      {seg.kind === 'travail' && ex && (
        <>
          <div class="card">
            <p><strong>{seg.cue ?? ex.intensity.cue}</strong></p>
            <p class="muted">Effort visé : {ex.intensity.rpe}/10</p>
          </div>
          <details class="howto" open>
            <summary><IconChevron size={20} />Comment faire</summary>
            <ul>{ex.howTo.map((h) => <li key={h}>{h}</li>)}</ul>
            <h2>Erreurs à éviter</h2>
            <ul>{ex.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
          </details>
        </>
      )}
      {nextWork && (
        <p class={seg.kind === 'repos' ? 'next strong' : 'muted'}>
          {seg.kind === 'repos' ? 'Après le repos' : 'Ensuite'} : {next?.name ?? nextWork.exerciseId} (round {nextWork.roundIndex + 1}/{nextWork.roundsTotal})
        </p>
      )}
    </section>
  )
}
