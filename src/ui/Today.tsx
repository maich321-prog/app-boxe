import { useEffect, useState } from 'preact/hooks'
import { addDays, daysBetween, formatDateFR } from '../domain/dates'
import { planDay, type DayPlan } from '../domain/planner'
import type { Light, MorningCheck, Profile } from '../domain/types'
import { weightStatus } from '../domain/weight'
import { lastBackupDate } from '../storage/backup'
import { LOAD_ERROR, useStore } from './storeContext'

const LIGHT_COLOR: Record<Light, string> = {
  vert: '#2ecc71',
  orange: '#f39c12',
  rouge: '#e74c3c',
  inconnu: '#7f8c8d',
}

interface Loaded {
  plan: DayPlan
  check: MorningCheck | undefined
  weight: ReturnType<typeof weightStatus>
}

function backupDue(today: string): boolean {
  const last = lastBackupDate()
  return last === null || daysBetween(last, today) > 7
}

export function Today({ profile, today }: { profile: Profile; today: string }) {
  const store = useStore()
  const [data, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [checks, logs, events] = await Promise.all([
        store.listChecks(),
        store.listLogs(),
        store.listEvents(),
      ])
      const check = checks.find((c) => c.date === today)
      const plan = planDay({ today, profile, check, checks, logs, events })
      const weight = weightStatus(profile, checks, today)
      if (!cancelled) setData({ plan, check, weight })
    })().catch(() => {
      if (!cancelled) setError(true)
    })
    return () => {
      cancelled = true
    }
  }, [store, profile, today])

  if (error) return <p class="banner error" role="alert">{LOAD_ERROR}</p>
  if (!data) return <p class="muted">Chargement…</p>
  const { plan, check, weight } = data
  const noOpposition = plan.locks.some((l) => l.kind === 'aucune_boxe' || l.kind === 'aucune_opposition')

  return (
    <section>
      <h1>Aujourd'hui</h1>
      {backupDue(today) && (
        <p class="banner">Pense à faire une sauvegarde de tes données (Réglages).</p>
      )}
      {check ? (
        <a class="btn" href="#/bilan">
          Modifier mon bilan
        </a>
      ) : (
        <a class="btn primary" href="#/bilan">
          Faire mon bilan (30 s)
        </a>
      )}
      <div class="card">
        <span class="badge" style={{ background: LIGHT_COLOR[plan.light] }}>
          {plan.light}
        </span>
        <ul class="reasons">
          {plan.reasons
            .filter((r) => !plan.locks.some((l) => l.reason === r))
            .map((r) => (
              <li key={r}>{r}</li>
            ))}
        </ul>
      </div>
      {plan.locks.map((l) => (
        <p class="banner lock" key={l.kind + l.reason}>
          {l.reason}
          {l.until ? ` (jusqu'au ${formatDateFR(addDays(l.until, -1))} inclus)` : ''}
        </p>
      ))}
      {plan.club && (
        <div class="card">
          <h2>Club aujourd'hui</h2>
          <p>
            {plan.club.start} – {plan.club.end}
          </p>
          {noOpposition && <p class="banner lock">Pas de sparring ni de combat au club</p>}
          {plan.clubNote && <p class="muted">{plan.clubNote}</p>}
          <a class="btn" href="#/noter?origin=club">
            Noter la séance du club
          </a>
        </div>
      )}
      {plan.options.map((o, i) => (
        <div class="card" key={o.templateCode}>
          <h2>
            {i === 0 ? 'Option A' : 'Option B'} : {o.title}
          </h2>
          <p>
            {o.durationMin} min · effort visé {o.rpeTarget}/10
          </p>
          <p class="muted">{o.why}</p>
          <a class="btn primary" href={`#/seance/${o.templateCode}?vf=${o.volumeFactor}`}>
            Commencer
          </a>
        </div>
      ))}
      <a class="btn" href="#/noter">
        Noter une séance
      </a>
      <p class="weight">
        Poids prévu : {weight.planned.toFixed(1)} kg · moyenne 7 jours :{' '}
        {weight.avg === null ? 'pas assez de pesées' : `${weight.avg.toFixed(1)} kg`}
      </p>
      {weight.alert && <p class="banner">{weight.alert}</p>}
    </section>
  )
}
