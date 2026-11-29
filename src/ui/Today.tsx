import { useEffect, useState } from 'preact/hooks'
import { addDays, daysBetween, formatDateFR } from '../domain/dates'
import { planDay, type DayPlan } from '../domain/planner'
import type { MorningCheck, Profile } from '../domain/types'
import { weightStatus } from '../domain/weight'
import { lastBackupDate } from '../storage/backup'
import { TEMPLATES } from '../library/templates'
import { IconCaution, IconLock, IconPen, IconPlay, LIGHT, QualityChip, qualityKey } from './icons'
import { LOAD_ERROR, useStore } from './storeContext'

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

  const light = LIGHT[plan.light]
  const reasons = plan.reasons.filter((r) => !plan.locks.some((l) => l.reason === r))

  return (
    <section>
      <h1>Aujourd'hui</h1>
      <div class={`hero l-${plan.light}`}>
        <div class="hero-head">
          <light.Icon size={30} />
          <p class="hero-label">{light.label}</p>
        </div>
        {reasons.length > 0 && (
          <ul class="reasons">
            {reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        {!check && (
          <a class="btn primary" href="#/bilan">
            Faire mon bilan (30 s)
          </a>
        )}
      </div>
      {plan.club && (
        <div class="card">
          <h2>Club aujourd'hui</h2>
          <p>
            {plan.club.start} – {plan.club.end}
          </p>
          {noOpposition && (
            <p class="lock-inline">
              <IconLock size={18} />
              Pas de sparring ni de combat au club
            </p>
          )}
          {plan.clubNote && <p class="muted">{plan.clubNote}</p>}
          <a class="btn" href="#/noter?origin=club">
            Noter la séance du club
          </a>
        </div>
      )}
      {plan.options.map((o, i) => {
        const tpl = TEMPLATES[o.templateCode]
        return (
          <div class={`card option${tpl ? ` q-${qualityKey(tpl.quality)}` : ''}`} key={o.templateCode}>
            <div class="option-meta">
              {i === 0 && <span class="tag">Recommandée</span>}
              {tpl && <QualityChip quality={tpl.quality} />}
            </div>
            <h2>
              {i === 0 ? 'Option A' : 'Option B'} : {o.title}
            </h2>
            <p>
              {o.durationMin} min · effort visé {o.rpeTarget}/10
            </p>
            <p class="muted">{o.why}</p>
            <a class={i === 0 ? 'btn primary' : 'btn'} href={`#/seance/${o.templateCode}?vf=${o.volumeFactor}`}>
              <IconPlay size={18} />
              Commencer
            </a>
          </div>
        )
      })}
      {plan.locks.length > 0 && (
        <div class="card locks">
          <h2 class="locks-head">
            <IconLock size={22} />
            Verrou
          </h2>
          <ul>
            {plan.locks.map((l) => (
              <li key={l.kind + l.reason}>
                {l.reason}
                {l.until ? ` (jusqu'au ${formatDateFR(addDays(l.until, -1))} inclus)` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
      <a class="btn" href="#/noter">
        <IconPen size={18} />
        Noter une séance
      </a>
      {check && (
        <a class="btn" href="#/bilan">
          Modifier mon bilan
        </a>
      )}
      <p class="weight">
        Poids prévu : {weight.planned.toFixed(1)} kg · moyenne 7 jours :{' '}
        {weight.avg === null ? 'pas assez de pesées' : `${weight.avg.toFixed(1)} kg`}
      </p>
      {weight.alert && (
        <p class="banner">
          <IconCaution size={18} />
          {weight.alert}
        </p>
      )}
      {backupDue(today) && <p class="quiet">Pense à faire une sauvegarde de tes données (Réglages).</p>}
    </section>
  )
}
