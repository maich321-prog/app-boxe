import { useEffect, useState } from 'preact/hooks'
import { addDays, daysBetween, formatDateFR, weekdayOf } from '../domain/dates'
import { FITNESS_KINDS, formatDelta, formatValue, homeStats, latestWithDelta } from '../domain/fitness'
import { isMobilityLog, trainingLogs } from '../domain/mobility'
import { buildRoutine, levelAdvice, priorityZones, suggestVersion, VERSION_LABEL } from '../domain/mobilityPlan'
import { planDay, type DayPlan } from '../domain/planner'
import { trainingStreak } from '../domain/streak'
import type { FitnessKind, FitnessTest, Light, MorningCheck, Profile, SessionLog } from '../domain/types'
import { weightStatus } from '../domain/weight'
import { lastBackupDate } from '../storage/backup'
import { TEMPLATES } from '../library/templates'
import { DAY_LETTERS, DAY_NAMES, longDate, shortDate } from './format'
import { IconArrow, IconCheck, IconChevron, IconTheme, QUALITY_LABEL } from './icons'
import { LOAD_ERROR, useStore } from './storeContext'
import { nextTheme, THEME_LABEL, useTheme } from './theme'

interface Loaded {
  plan: DayPlan
  preview: DayPlan | null
  check: MorningCheck | undefined
  weight: ReturnType<typeof weightStatus>
  logs: SessionLog[]
  tests: FitnessTest[]
  mobMinutes: number
  mobVersion: string
}

const STATUS_WORD: Record<Light, string> = { vert: 'En forme', orange: 'Prudence', rouge: 'Repos', inconnu: 'Pas de bilan' }
/** Raisons qui ne disent rien de plus que le mot du statut. */
const SILENT = new Set(['Tout est bon ce matin.', 'Pas de bilan ce matin : règles de base seulement.'])

/** « Énergie basse (≤ 2/5). » → « Énergie basse » ; « Tu es malade : on ne s'entraîne pas. » → « Tu es malade ». */
function shortReason(r: string): string {
  return r.split(' : ')[0].replace(/\s*\(.*?\)/g, '').replace(/[.…]+$/, '').trim()
}

function backupDue(today: string): boolean {
  const last = lastBackupDate()
  return last === null || daysBetween(last, today) > 7
}

function ThemeToggle() {
  const [pref, setPref] = useTheme()
  return (
    <button type="button" class="caps theme-btn" aria-label={`Thème : ${THEME_LABEL[pref]}. Changer de thème`} onClick={() => setPref(nextTheme(pref))}>
      <IconTheme size={15} />
      {THEME_LABEL[pref]}
    </button>
  )
}

function WeekTicks({ today, logs, restDay, startDate }: { today: string; logs: SessionLog[]; restDay: number; startDate: string }) {
  const start = addDays(today, -(weekdayOf(today) - 1))
  const trained = new Set(trainingLogs(logs).map((l) => l.date))
  return (
    <ol class="ticks" aria-label="Cette semaine">
      {DAY_LETTERS.map((letter, i) => {
        const date = addDays(start, i)
        const done = trained.has(date)
        const isToday = date === today
        const before = !done && date < startDate
        const rest = !done && !before && i + 1 === restDay
        const cls = [done && 'done', before && 'before', rest && 'rest', isToday && !before && 'today'].filter(Boolean).join(' ')
        const state = done ? 'entraîné' : before ? 'avant le début' : rest ? 'repos' : isToday ? "aujourd'hui" : date < today ? 'rien noté' : 'à venir'
        return (
          <li key={date} class={cls} aria-current={isToday ? 'date' : undefined}>
            <span aria-hidden="true">{letter}</span>
            <span class="sr-only">
              {DAY_NAMES[i]} : {state}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Stat({ kind, tests }: { kind: FitnessKind; tests: FitnessTest[] }) {
  const r = latestWithDelta(tests, kind)
  return (
    <a class="stat" href="#/test">
      <span class="caps">{FITNESS_KINDS[kind].label}</span>
      <span class="d v">{r ? formatValue(kind, r.latest.value) : '—'}</span>
      <span class="t">
        {!r && <u>Faire un test</u>}
        {r && r.delta === undefined && `le ${shortDate(r.latest.date)}`}
        {r && r.delta !== undefined && r.previous && (
          <>
            <b>{formatDelta(kind, r.delta)}</b>{' '}
            depuis le {shortDate(r.previous.date)}
          </>
        )}
      </span>
    </a>
  )
}

export function Today({ profile, today }: { profile: Profile; today: string }) {
  const store = useStore()
  const [data, setData] = useState<Loaded | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const [checks, logs, events, tests, mobTests] = await Promise.all([
        store.listChecks(),
        store.listLogs(),
        store.listEvents(),
        store.listTests(),
        store.listMobTests(),
      ])
      const check = checks.find((c) => c.date === today)
      const plan = planDay({ today, profile, check, checks, logs, events })
      const weight = weightStatus(profile, checks, today)
      const sd = profile.startDate
      const preview = sd && today < sd ? planDay({ today: sd, profile, check: undefined, checks, logs, events }) : null
      const sug = suggestVersion(today, profile, check, weekdayOf(today))
      const adv = levelAdvice(today, profile, logs, mobTests)
      const mob = buildRoutine(sug.version, adv.level, { ease: !!adv.ease, priorities: priorityZones(mobTests).map((p) => p.zone) })
      if (!cancelled) setData({ plan, preview, check, weight, logs, tests, mobMinutes: mob.minutes, mobVersion: VERSION_LABEL[sug.version] })
    })().catch(() => {
      if (!cancelled) setError(true)
    })
    return () => {
      cancelled = true
    }
  }, [store, profile, today])

  const header = (
    <div class="top">
      <span class="caps">{longDate(today)}</span>
      <ThemeToggle />
    </div>
  )
  if (error) return <section class="home">{header}<p class="banner error" role="alert">{LOAD_ERROR}</p></section>
  if (!data) return <section class="home">{header}<p class="muted" style="margin-top:22px">Chargement…</p></section>
  const { plan, preview, check, weight, logs, tests, mobMinutes, mobVersion } = data
  const startDate = profile.startDate ?? ''
  const beforeStart = startDate !== '' && today < startDate
  const noOpposition = plan.locks.some((l) => l.kind === 'aucune_boxe' || l.kind === 'aucune_opposition')
  const streak = beforeStart ? 0 : trainingStreak(today, logs, profile.restDay)

  // Les raisons déjà dites par un verrou ne sont pas répétées.
  const reasons = beforeStart ? [] : plan.reasons.filter((r) => !plan.locks.some((l) => l.reason === r) && !SILENT.has(r))
  const first = reasons[0]
  const startText = beforeStart ? `Ton entraînement commence ${DAY_NAMES[weekdayOf(startDate) - 1]} ${startDate.slice(8, 10)}/${startDate.slice(5, 7)}.` : ''
  const statusText = beforeStart ? startText : first && plan.light !== 'vert' && plan.light !== 'inconnu' ? `${STATUS_WORD[plan.light]} · ${shortReason(first)}` : STATUS_WORD[plan.light]
  const shownInStatus = statusText.includes('·') && first && `${shortReason(first)}.` === first
  const moreReasons = shownInStatus ? reasons.slice(1) : reasons
  const [a, b] = plan.options
  const tplA = a ? TEMPLATES[a.templateCode] : undefined
  const [runKind, powerKind] = homeStats(tests)
  const mobDone = logs.some((l) => l.date === today && isMobilityLog(l))

  return (
    <section class="home">
      {header}
      <div class="streak">
        <span class="d streak-n">{streak}</span>
        <span class="d streak-l">
          {streak > 1 ? 'jours' : 'jour'}
          <br />
          d'affilée
        </span>
      </div>
      <WeekTicks today={today} logs={logs} restDay={profile.restDay} startDate={startDate} />

      <hr class="rule" />
      <div class="stats">
        <Stat kind={runKind} tests={tests} />
        <Stat kind={powerKind} tests={tests} />
      </div>
      <hr class="rule" />

      <div class="today-h">
        <span class="caps">Aujourd'hui</span>
        <span class="form">
          <span class={`dot ${beforeStart ? 'inconnu' : plan.light}`} aria-hidden="true" />
          {statusText}
        </span>
      </div>
      {moreReasons.length > 0 && (
        <ul class="reasons">
          {moreReasons.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      )}
      {!check && !beforeStart && (
        <a class="btn red go bilan-cta" href="#/bilan">
          <span>Faire mon bilan (30 s)</span>
          <IconArrow />
        </a>
      )}

      {!beforeStart && (
        mobDone ? (
          <a class="row mob done" data-testid="mobilite" href="#/mobilite">
            <span>Mobilité du matin faite</span>
            <span class="end"><IconCheck size={18} /></span>
          </a>
        ) : (
          <a class="row mob" data-testid="mobilite" href="#/mobilite">
            <span>
              Mobilité du matin
              <small>{mobVersion} conseillée</small>
            </span>
            <span class="end">{mobMinutes} min<IconChevron size={18} /></span>
          </a>
        )
      )}

      {beforeStart && preview?.options[0] && (
        <>
          <span class="caps preview-l">{startDate === addDays(today, 1) ? 'Demain' : DAY_NAMES[weekdayOf(startDate) - 1]}</span>
          <h1 class="d session-title">{preview.options[0].title}</h1>
          <p class="meta">
            {preview.options[0].durationMin} min · effort {preview.options[0].rpeTarget}/10
            {TEMPLATES[preview.options[0].templateCode] ? ` · ${QUALITY_LABEL[TEMPLATES[preview.options[0].templateCode].quality]}` : ''}
          </p>
        </>
      )}
      {beforeStart && !preview?.options[0] && <h1 class="d session-title">Repos</h1>}
      {!beforeStart && a && (
        <>
          <h1 class="d session-title">{a.title}</h1>
          <p class="meta">
            {a.durationMin} min · effort {a.rpeTarget}/10{tplA ? ` · ${QUALITY_LABEL[tplA.quality]}` : ''}
          </p>
          <a class={check ? 'btn red go' : 'btn go'} href={`#/seance/${a.templateCode}?vf=${a.volumeFactor}`}>
            <span>Commencer</span>
            <IconArrow />
          </a>
        </>
      )}
      {!beforeStart && !a && <h1 class="d session-title">Repos</h1>}
      {!beforeStart && b && (
        <p class="alt">
          Autre choix :{' '}
          <a href={`#/seance/${b.templateCode}?vf=${b.volumeFactor}`}>
            {b.title}, {b.durationMin} min
          </a>
        </p>
      )}

      {!beforeStart && plan.locks.length > 0 && (
        <div class="lock-line" role="note">
          <span class="k">Verrou</span>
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

      {!beforeStart && plan.club && (
        <div class="club">
          <hr class="rule" />
          <div class="today-h">
            <span class="caps">Club aujourd'hui</span>
            <span class="d club-time tabnum">
              {plan.club.start} – {plan.club.end}
            </span>
          </div>
          {noOpposition && (
            <p class="lock-line">
              <span class="k">Verrou</span>
              <span>Pas de sparring ni de combat au club</span>
            </p>
          )}
          {plan.clubNote && <p class="note">{plan.clubNote}</p>}
        </div>
      )}

      <nav class="quiet" aria-label="Autres actions">
        {plan.club && (
          <a class="row" href="#/noter?origin=club">
            Noter la séance du club
            <IconChevron size={18} />
          </a>
        )}
        <a class="row" href="#/noter">
          Noter une séance
          <IconChevron size={18} />
        </a>
        {check && (
          <a class="row" href="#/bilan">
            Modifier mon bilan
            <IconChevron size={18} />
          </a>
        )}
      </nav>

      <div class="foot">
        <p>
          Poids prévu : {weight.planned.toFixed(1)} kg · moyenne 7 jours :{' '}
          {weight.avg === null ? 'pas assez de pesées' : `${weight.avg.toFixed(1)} kg`}
        </p>
        {weight.alert && <p class="warn">{weight.alert}</p>}
        {backupDue(today) && <p>Pense à faire une sauvegarde de tes données (Réglages).</p>}
      </div>
    </section>
  )
}
