import { trainingLogs } from '../domain/mobility'
import { useEffect, useState } from 'preact/hooks'
import { addDays, weekdayOf } from '../domain/dates'
import { chronicWeeklyMean, weekLoad } from '../domain/load'
import { planDay } from '../domain/planner'
import { isoWeek } from '../domain/planner-helpers'
import type { MedicalEvent, MorningCheck, Profile, SessionLog } from '../domain/types'
import { TEMPLATES } from '../library/templates'
import { DAY_LETTERS, DAY_NAMES, rangeDate } from './format'
import { IconClose, QUALITY_LABEL } from './icons'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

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

function logSub(l: SessionLog): string {
  const tpl = l.templateCode ? TEMPLATES[l.templateCode] : undefined
  const parts = [tpl ? QUALITY_LABEL[tpl.quality] : null, `${l.durationMin} min`, l.sparring ? `sparring ${l.sparring.rounds} r.` : null]
  const s = parts.filter(Boolean).join(' · ')
  return s.charAt(0).toUpperCase() + s.slice(1)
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

  const start = addDays(today, -(weekdayOf(today) - 1))
  const end = addDays(start, 6)
  const header = (
    <div class="top">
      <span class="caps">Semaine {isoWeek(today)}</span>
      <span class="caps">{rangeDate(start, end)}</span>
    </div>
  )
  if (!data)
    return (
      <section>
        {header}
        {error ? <p class="banner error" role="alert">{error}</p> : <p class="muted" style="margin-top:22px">Chargement…</p>}
      </section>
    )
  const { checks, events } = data
  const logs = trainingLogs(data.logs)
  const startDate = profile.startDate ?? ''
  const counted = startDate ? logs.filter((l) => l.date >= startDate) : logs
  const chronic = chronicWeeklyMean(today, counted)
  const target = chronic >= 1500 ? chronic * 1.1 : chronic + 300
  const load = weekLoad(start, counted)
  const days = DAY_NAMES.map((_, i) => addDays(start, i))
  const doneDays = days.filter((d) => logs.some((l) => l.date === d)).length
  const plannedDays = days.filter((d, i) => d >= startDate && i + 1 !== profile.restDay).length
  // L'échelle de la barre va jusqu'à l'objectif + 20 % (ou la charge si elle le dépasse).
  const scale = Math.max(load, chronic === 0 ? load : target * 1.2, 1)

  return (
    <section>
      {header}
      {error && <p class="banner error" role="alert">{error}</p>}
      <div class="week-sum">
        <span class="d n">
          {doneDays}/{plannedDays}
        </span>
        <span class="d l">
          {doneDays > 1 ? 'séances' : 'séance'}
          <br />
          {doneDays > 1 ? 'faites' : 'faite'}
        </span>
      </div>

      <div class="load">
        <span class="caps">Charge de la semaine</span>
        <div class="track" role="img" aria-label={chronic === 0 ? `Charge : ${Math.round(load)}` : `Charge : ${Math.round(load)} sur un objectif de ${Math.round(target)}`}>
          <i style={`width:${(load / scale) * 100}%`} />
          {chronic !== 0 && <b style={`left:${(target / scale) * 100}%`} />}
        </div>
        {chronic === 0 && <p class="hint">Objectif : pas encore assez de données</p>}
      </div>

      <div class="days">
        {days.map((date, i) => {
          const done = logs.filter((l) => l.date === date)
          const isToday = date === today
          const isRest = i + 1 === profile.restDay
          const before = date < startDate
          const cls = ['day', before && done.length === 0 && 'before', done.length > 0 && 'done', isToday && 'now', isRest && done.length === 0 && 'rest'].filter(Boolean).join(' ')
          const letter = (
            <span class="k">
              <span aria-hidden="true">{DAY_LETTERS[i]}</span>
              <span class="sr-only">{DAY_NAMES[i]}</span>
            </span>
          )
          if (done.length === 0 && before) {
            return (
              <div class={cls} key={date} aria-current={isToday ? 'date' : undefined}>
                {letter}
                <span class="t mut">—</span>
                <span class="s mut" />
              </div>
            )
          }
          if (done.length === 0) {
            const plan = planDay({ today: date, profile, check: checks.find((c) => c.date === date), checks, logs, events })
            const planned = isRest ? 'Repos' : plan.club ? 'Club' : plan.options[0]?.title ?? 'Repos'
            const sub = isRest ? null : date > today ? 'Prévu' : isToday ? 'Prévu' : 'Rien noté'
            return (
              <div class={cls} key={date} aria-current={isToday ? 'date' : undefined}>
                {letter}
                <span class="t">
                  {planned}
                  {sub && <small>{sub}</small>}
                </span>
                <span class="s mut">{isToday && !isRest ? 'À faire' : '—'}</span>
              </div>
            )
          }
          return done.map((l, j) => (
            <div class={cls} key={l.id} aria-current={isToday && j === 0 ? 'date' : undefined}>
              {j === 0 ? letter : <span />}
              <span class="t">
                {logTitle(l)}
                <small>{logSub(l)}</small>
              </span>
              <span class="s">
                <span aria-label={`Effort ${l.rpe} sur 10`}>{l.rpe}</span>
                <button type="button" class="iconbtn" aria-label={`Supprimer ${logTitle(l)} du ${DAY_NAMES[i]}`} onClick={() => remove(l.id)}>
                  <IconClose size={16} />
                </button>
              </span>
            </div>
          ))
        })}
      </div>
      <p class="head-line">
        Rounds avec coups à la tête : <b data-testid="head-week">{headRounds(logs, start, end)}</b> cette semaine ·{' '}
        <b data-testid="head-4w">{headRounds(logs, addDays(start, -28), addDays(start, -1))}</b> les 4 semaines d'avant
      </p>
      <p class="head-line">Aucun seuil sûr n'est connu.</p>
    </section>
  )
}
