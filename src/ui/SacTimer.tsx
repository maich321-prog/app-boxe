// Minuteur du test au sac (3 × 30 s, 30 s de repos) et, si un partenaire compte, grand bouton compteur.
import { useEffect, useRef, useState } from 'preact/hooks'
import { countsFrom, SAC_TIMELINE, seriesAt } from '../domain/sacTest'
import { positionAt } from '../domain/timeline'
import { beep, keepAwake, say, unlockAudio } from './audio'

function mmss(sec: number): string {
  const s = Math.max(0, sec)
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function SacTimer({
  partner,
  onDone,
  onCancel,
}: {
  partner: boolean
  onDone: (counts: number[] | null) => void
  onCancel: () => void
}) {
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [, setTick] = useState(0)
  const [taps, setTaps] = useState<number[]>([])
  const announced = useRef(-1)
  const warned = useRef(-1)
  const finished = useRef(false)

  const started = startedAt !== null
  const pos = started ? positionAt(SAC_TIMELINE, startedAt, 0, Date.now()) : { index: 0, remainingSec: SAC_TIMELINE[0].durationSec, done: false }
  const seg = SAC_TIMELINE[pos.index]
  const running = started && !pos.done
  const counts = countsFrom(taps)
  const current = seriesAt(SAC_TIMELINE, pos.index)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => setTick((n) => n + 1), 200)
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

  useEffect(() => {
    if (!running || announced.current === pos.index) return
    announced.current = pos.index
    if (pos.index === 0) {
      say('Prépare-toi.')
      return
    }
    beep(seg.kind === 'travail' ? 'debut' : 'fin')
    say(seg.kind === 'travail' ? `Série ${seg.roundIndex + 1}. À fond !` : 'Repos.')
  }, [running, pos.index])

  // Petit bip 3 s avant chaque série.
  useEffect(() => {
    if (running && seg.kind === 'repos' && pos.remainingSec <= 3 && warned.current !== pos.index) {
      warned.current = pos.index
      beep('10s')
    }
  }, [running, pos.index, pos.remainingSec])

  useEffect(() => {
    if (started && pos.done && !finished.current) {
      finished.current = true
      beep('fin')
      say('Terminé.')
      onDone(partner ? counts : null)
    }
  }, [started, pos.done])

  const start = () => {
    unlockAudio()
    setStartedAt(Date.now())
  }
  const quit = () => {
    if (!started || window.confirm('Arrêter le test ?')) onCancel()
  }
  const tap = () => {
    if (current !== null && running) setTaps((t) => [...t, current])
  }

  const phase = pos.index === 0 ? 'Prépare-toi' : seg.kind === 'travail' ? `Série ${seg.roundIndex + 1}` : 'Repos'
  const progress = started ? Math.min(100, (1 - pos.remainingSec / seg.durationSec) * 100) : 0

  return (
    <section class={`session sac${partner ? " partner" : ""} ${seg.kind === 'travail' && pos.index > 0 ? 'ph-work' : 'ph-rest'}`} onPointerDown={unlockAudio}>
      <div class="top">
        <span class="caps">Test au sac</span>
        <button type="button" class="caps top-link" onClick={quit}>
          Quitter
        </button>
      </div>
      <p class="d phase">{phase}</p>
      <div class="countdown" role="timer" aria-label="Temps restant">{mmss(pos.remainingSec)}</div>
      <div class="segbar" aria-hidden="true"><i style={`width:${progress}%`} /></div>
      <div class="rticks" role="img" aria-label={current === null ? 'Préparation' : `Série ${current + 1} sur 3`}>
        {[0, 1, 2].map((i) => (
          <i key={i} class={current === null ? '' : i < current || (i === current && seg.kind === 'repos') ? 'done' : i === current ? 'now' : ''} />
        ))}
      </div>

      {partner ? (
        <>
          <button
            type="button"
            class="tap"
            disabled={!running || current === null}
            aria-label={`Compter un coup. Série ${(current ?? 0) + 1} : ${counts[current ?? 0]}`}
            onPointerDown={(e) => {
              e.preventDefault()
              tap()
            }}
            onClick={(e) => {
              if (e.detail === 0) tap() // clavier
            }}
          >
            <span class="d">{counts[current ?? 0]}</span>
            <span class="caps">{current === null ? 'Attends le top' : 'Touche à chaque coup'}</span>
          </button>
          <div class="series" aria-live="polite">
            {counts.map((c, i) => (
              <div key={i} class={i === current ? 'now' : ''}>
                <b>{c}</b>
                Série {i + 1}
              </div>
            ))}
          </div>
          <p style="margin-top:12px">
            <button type="button" class="chip" aria-label="Retirer le dernier coup" disabled={taps.length === 0} onClick={() => setTaps((t) => t.slice(0, -1))}>
              −1
            </button>
          </p>
        </>
      ) : (
        <p class="tip">Tape le sac à fond pendant chaque série. Tu compteras tes coups sur la vidéo.</p>
      )}

      {!started && (
        <div class="dock">
          <div class="controls">
            <button type="button" class="btn red" onClick={start}>
              Démarrer
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
