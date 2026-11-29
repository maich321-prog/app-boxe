import { useEffect, useState } from 'preact/hooks'
import { addDays, weekdayOf } from '../domain/dates'
import { chronicWeeklyMean, dayClass, sessionClass, weekLoad } from '../domain/load'
import { planDay } from '../domain/planner'
import type { DayClass, MedicalEvent, MorningCheck, Profile, SessionLog } from '../domain/types'
import { TEMPLATES } from '../library/templates'
import { QualityChip } from './icons'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

interface Data {
  checks: MorningCheck[]
  logs: SessionLog[]
  events: MedicalEvent[]
}

function headRounds(logs: SessionLog[], from: string, to: string): number {
  return logs
    .filter((l) => l.date >= from && l.date <= to && l.sparring?.headContact)
    .reduce((s, l) => s + (l.sparring?.rounds ?? 0), 0)
}

function logTitle(l: SessionLog): string {
  if (l.templateCode && TEMPLATES[l.templateCode]) return TEMPLATES[l.templateCode].title
  return l.origin === 'club' ? 'Club' : 'Séance seul'
}

export function Week({ profile, today }: { profile: Profile; today: string }) {
  const store = useStore()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    Promise.all([store.listChecks(), store.listLogs(), store.listEvents()])
      .then(([checks, logs, events]) => {
        if (!cancelled) setData({ checks, logs, events })
      })
      .catch(() => {
        if (!cancelled) setError(LOAD_ERROR)
      })
    return () => {
      cancelled = true
    }
  }, [store, reload])

  async function remove(id: string) {
    if (!window.confirm('Supprimer cette séance ?')) return
    try {
      await store.deleteLog(id)
    } catch {
      setError(SAVE_ERROR)
      return
    }
    setError('')
    setReload((n) => n + 1)
  }

  if (!data) return error ? <p class="banner error" role="alert">{error}</p> : <p class="muted">Chargement…</p>
  const { checks, logs, events } = data
  const start = addDays(today, -(weekdayOf(today) - 1))
  const end = addDays(start, 6)
  const chronic = chronicWeeklyMean(today, logs)
  const target = chronic >= 1500 ? chronic * 1.1 : chronic + 300
  const load = weekLoad(start, logs)

  return (
    <section>
      <h1>Semaine</h1>
      {error && <p class="banner error" role="alert">{error}</p>}
      {DAY_NAMES.map((name, i) => {
        const date = addDays(start, i)
        const done = logs.filter((l) => l.date === date)
        const plan = planDay({ today: date, profile, check: checks.find((c) => c.date === date), checks, logs, events })
        const planned = plan.club ? 'Club' : plan.options[0]?.title ?? 'Repos'
        const cls: DayClass = dayClass(date, logs)
        return (
          <div class={`card day-card ${cls}${date === today ? ' today' : ''}`} key={date} aria-current={date === today ? 'date' : undefined}>
            <h2 class="day-head">
              <span class="grow">
                <span class="capitalize">{name}</span> {date.slice(8)}/{date.slice(5, 7)}
                {date === today ? <span class="today-tag"> (aujourd'hui)</span> : ''}
              </span>
              {done.length > 0 && <span class={`dayclass ${cls}`}>{cls}</span>}
            </h2>
            <p class="muted">Prévu : {planned}</p>
            {done.length === 0 ? (
              <p class="muted">
                <span aria-hidden="true">—</span>
                <span class="sr-only">Fait : rien noté</span>
              </p>
            ) : (
              done.map((l) => (
                <div class="done" key={l.id}>
                  {l.templateCode && TEMPLATES[l.templateCode] && <QualityChip quality={TEMPLATES[l.templateCode].quality} />}
                  <p>
                    Fait : {logTitle(l)} · {l.durationMin} min · effort {l.rpe}/10 ({sessionClass(l)})
                  </p>
                  <button type="button" class="btn small" onClick={() => remove(l.id)}>
                    Supprimer
                  </button>
                </div>
              ))
            )}
          </div>
        )
      })}
      <div class="card">
        <h2>Charge de la semaine</h2>
        <p>Cette semaine : {Math.round(load)}</p>
        {chronic === 0 ? (
          <p class="muted">Objectif : pas encore assez de données</p>
        ) : (
          <p>Objectif : {Math.round(target)}</p>
        )}
      </div>
      <div class="card">
        <h2>Rounds avec contact à la tête</h2>
        <p>
          Cette semaine : <strong data-testid="head-week">{headRounds(logs, start, end)}</strong>
        </p>
        <p>
          4 dernières semaines : <strong data-testid="head-4w">{headRounds(logs, addDays(start, -28), addDays(start, -1))}</strong>
        </p>
        <p class="muted">Aucun seuil sûr n'est connu.</p>
      </div>
    </section>
  )
}
