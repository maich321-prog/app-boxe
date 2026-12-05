// Mobilité du matin : page dédiée (routine du jour, régularité, niveau, bilan, historique),
// routine guidée (cases à cocher, minuteur, fiches) et bilan de mobilité.
import { useEffect, useRef, useState } from 'preact/hooks'
import { addDays, weekdayOf } from '../domain/dates'
import {
  buildRoutine, doseText, judgeTest, LEVEL_LABEL, levelAdvice, MOB_CODE, mobLogs, priorityZones, regularity,
  suggestVersion, versionOfCode, VERSION_LABEL, type Routine, type RoutineItem,
} from '../domain/mobilityPlan'
import type { MobilityTest, MobLevel, MobResult, MobVersion, MorningCheck, PainEntry, Profile, SessionLog } from '../domain/types'
import { FORMATION, MOB_EXERCISES, MOB_PRINCIPLES, MOB_TESTS, ZONE_LABEL, type MobExercise } from '../library/mobility'
import { beep, keepAwake, unlockAudio } from './audio'
import { cleanPains, Dots, PainChips, painNoteError, PainScores, Seg, Top } from './controls'
import { shortDate } from './format'
import { IconArrow, IconCheck, IconChevron } from './icons'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

const VERSIONS: MobVersion[] = ['express', 'quotidienne', 'approfondie']
const EASE_WORD = ['', 'très raide', 'raide', 'normal', 'libre', 'très libre']

interface Data {
  logs: SessionLog[]
  tests: MobilityTest[]
  check: MorningCheck | undefined
}

function useMobData(today: string) {
  const store = useStore()
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState('')
  const [n, setN] = useState(0)
  useEffect(() => {
    let cancelled = false
    Promise.all([store.listLogs(), store.listMobTests(), store.listChecks()])
      .then(([logs, tests, checks]) => {
        if (!cancelled) setData({ logs, tests, check: checks.find((c) => c.date === today) })
      })
      .catch(() => !cancelled && setError(LOAD_ERROR))
    return () => {
      cancelled = true
    }
  }, [store, today, n])
  return { data, error, reload: () => setN((x) => x + 1) }
}

function routineFor(version: MobVersion, profile: Profile, data: Data, today: string): Routine {
  const adv = levelAdvice(today, profile, data.logs, data.tests)
  return buildRoutine(version, adv.level, { ease: !!adv.ease, priorities: priorityZones(data.tests).map((p) => p.zone) })
}

const parseVersion = (v: string | null): MobVersion | null => (v && (VERSIONS as string[]).includes(v) ? (v as MobVersion) : null)

/* ─────────────────────────── Page Mobilité ─────────────────────────── */

export function Mobility({ profile, today, onProfile, query }: { profile: Profile; today: string; onProfile: (p: Profile) => void; query: string }) {
  const store = useStore()
  const { data, error } = useMobData(today)
  const [chosen, setChosen] = useState<MobVersion | null>(parseVersion(new URLSearchParams(query).get('v')))
  const [msg, setMsg] = useState(new URLSearchParams(query).get('ok') ? 'Routine enregistrée. Bravo.' : '')

  if (error) return <section><Top left="Mobilité" /><p class="banner error" role="alert">{error}</p></section>
  if (!data) return <section><Top left="Mobilité" /><p class="muted" style="margin-top:22px">Chargement…</p></section>

  const sug = suggestVersion(today, profile, data.check, weekdayOf(today))
  const version = chosen ?? sug.version
  const adv = levelAdvice(today, profile, data.logs, data.tests)
  const prios = priorityZones(data.tests)
  const routine = routineFor(version, profile, data, today)
  const reg = regularity(today, data.logs)
  const doneToday = mobLogs(data.logs).some((l) => l.date === today)
  const history = mobLogs(data.logs).slice(-14).reverse()
  const lastTest = [...data.tests].sort((a, b) => (a.date < b.date ? 1 : -1))[0]

  async function setLevel(level: MobLevel) {
    const p = { ...profile, mobLevel: level, mobLevelSince: today }
    try {
      await store.saveProfile(p)
      onProfile(p)
      setMsg(`Niveau ${level} : ${LEVEL_LABEL[level]}.`)
    } catch {
      setMsg(SAVE_ERROR)
    }
  }

  return (
    <section class="mobility">
      <Top left="Mobilité du matin" right={<a class="caps top-link" href="#/mobilite/bilan">Bilan</a>} />

      <div class="streak">
        <span class="d streak-n">{reg.streak}</span>
        <span class="d streak-l">
          {reg.streak > 1 ? 'matins' : 'matin'}
          <br />
          d'affilée
        </span>
      </div>
      <ol class="mgrid" aria-label={`28 derniers jours : ${reg.last28} routines`}>
        {reg.grid.map((g) => (
          <li key={g.date} class={[g.done && 'done', g.date === today && 'today'].filter(Boolean).join(' ')} title={shortDate(g.date)} />
        ))}
      </ol>
      <p class="meta mt8">
        7 derniers jours : <b>{reg.last7}/7</b> · 28 jours : <b>{reg.last28}/28</b>
      </p>
      {msg && <p class="banner" role="status">{msg}</p>}

      <hr class="rule" />
      <div class="today-h">
        <span class="caps">Routine du jour</span>
        <span class="form">{doneToday ? <><IconCheck size={16} /> faite ce matin</> : `Niveau ${adv.level} · ${LEVEL_LABEL[adv.level]}`}</span>
      </div>
      <Seg
        label="Version"
        options={VERSIONS.map((v) => ({ value: v, text: VERSION_LABEL[v] }))}
        value={version}
        onChange={(v) => setChosen(v)}
      />
      <h1 class="d session-title">{VERSION_LABEL[version]} · {routine.minutes} min</h1>
      <p class="meta">{version === sug.version ? sug.why : `Conseillée ce matin : ${VERSION_LABEL[sug.version]}. ${sug.why}`}</p>
      {adv.ease && <p class="lock-line"><span class="k">Doucement</span><span>{adv.ease}</span></p>}
      {prios.length > 0 && version !== 'express' && (
        <p class="note-line">
          <b>Priorités du bilan</b> (une série de plus) : {prios.map((p) => ZONE_LABEL[p.zone]).join(', ')}.
        </p>
      )}
      <ol class="mlist">
        {routine.items.map((it, i) => (
          <li key={it.exercise.id}>
            <span class="n">{i + 1}</span>
            <span class="t">
              {it.exercise.name}
              <small>
                {doseText(it.dose)}
                {it.variant !== 'normale' ? ` · variante ${it.variant}` : ''}
                {it.priority && version !== 'express' ? ' · priorité' : ''}
              </small>
            </span>
            <span class={`src ${it.exercise.source}`}>{it.exercise.source === 'formation' ? 'Formation' : 'Complément'}</span>
          </li>
        ))}
      </ol>
      <a class="btn red go" href={`#/mobilite/seance?v=${version}`}>
        <span>{doneToday ? 'Refaire une routine' : 'Commencer'}</span>
        <IconArrow />
      </a>
      <p class="hint">Mobilité du matin ≠ échauffement : avant le club ou une séance, fais l’échauffement de la séance.</p>

      <hr class="rule" />
      <span class="caps">Progression</span>
      <p class="mt8">
        Niveau <b>{adv.level}</b> sur 3 · {LEVEL_LABEL[adv.level]}
        {profile.mobLevelSince ? <span class="muted"> · depuis le {shortDate(profile.mobLevelSince)}</span> : null}
      </p>
      <p class="hint">{LEVEL_HELP[adv.level]}</p>
      {adv.criteria && (
        <ul class="crit" aria-label="Pour passer au niveau suivant">
          {adv.criteria.map((c) => (
            <li key={c.label} class={c.ok ? 'ok' : ''}>
              {c.ok ? <IconCheck size={16} /> : <span class="o" aria-hidden="true" />}
              <span>{c.label}<span class="sr-only">{c.ok ? ' : fait' : ' : pas encore'}</span></span>
            </li>
          ))}
        </ul>
      )}
      {adv.canLevelUp && (
        <button type="button" class="btn slim mt12" onClick={() => setLevel((adv.level + 1) as MobLevel)}>
          Passer au niveau {adv.level + 1}
        </button>
      )}
      {adv.level > 1 && (
        <button type="button" class="textbtn" onClick={() => setLevel((adv.level - 1) as MobLevel)}>
          Revenir au niveau {adv.level - 1} (si c’est trop dur)
        </button>
      )}

      <hr class="rule" />
      <div class="today-h">
        <span class="caps">Bilan de mobilité</span>
        <span class="form">{adv.sinceTest === null ? 'jamais fait' : `il y a ${adv.sinceTest} j`}</span>
      </div>
      <p class="hint">Toutes les 4 semaines, 10 minutes. C’est lui qui montre tes progrès.</p>
      {lastTest && <TestSummary tests={data.tests} />}
      <a class={adv.testDue ? 'btn go mt12 red' : 'btn go mt12'} href="#/mobilite/bilan">
        <span>{adv.sinceTest === null ? 'Faire mon premier bilan' : adv.testDue ? 'Refaire le bilan' : 'Voir / refaire le bilan'}</span>
        <IconArrow />
      </a>

      <hr class="rule" />
      <span class="caps">Historique</span>
      {history.length === 0 && <p class="hint">Aucune routine notée pour l’instant.</p>}
      <ul class="hist mhist">
        {history.map((l) => (
          <li key={l.id} class="row">
            <span>
              {shortDate(l.date)} · {l.mob ? VERSION_LABEL[l.mob.version] : versionOfCode(l.templateCode) ? VERSION_LABEL[versionOfCode(l.templateCode)!] : 'Ancienne routine'}
              <small>
                {l.mob ? `${l.mob.done.length}/${l.mob.total} exercices` : `${l.durationMin} min`}
                {l.mob?.ease ? ` · ${EASE_WORD[l.mob.ease]}` : ''}
                {l.mob?.control ? ` · contrôle ${l.mob.control}/5` : ''}
                {l.pains.length ? ` · douleur ${l.pains.map((p) => `${p.zone === 'autre' ? p.note : p.zone} ${p.score}/10`).join(', ')}` : ''}
                {l.mob?.hard?.length ? ` · dur : ${l.mob.hard.map((h) => MOB_EXERCISES[h]?.name ?? h).join(', ')}` : ''}
                {l.mob?.note ? ` · « ${l.mob.note} »` : ''}
              </small>
            </span>
          </li>
        ))}
      </ul>

      <hr class="rule" />
      <details class="howto">
        <summary>
          Comprendre la routine
          <IconChevron size={18} />
        </summary>
        {MOB_PRINCIPLES.map((p) => (
          <div key={p.title}>
            <span class="caps">{p.title}</span>
            <p class="small">{p.text}</p>
          </div>
        ))}
        <p class="hint">
          Source : formation « La routine articulaire » de Clovis Guillois (kiné).{' '}
          <a href={FORMATION.url} target="_blank" rel="noopener">Revoir la vidéo</a>
        </p>
      </details>
    </section>
  )
}

const LEVEL_HELP: Record<MobLevel, string> = {
  1: 'Apprendre chaque mouvement lentement, une articulation à la fois, sans compenser. Tension douce.',
  2: 'Plus de répétitions et plus de tension : tu pousses l’amplitude active (sans aide) et tu tiens les fins de mouvement.',
  3: 'Tu renforces les fins d’amplitude : tension forte, tenues et variantes difficiles. Le but : être fort là où tu es souple.',
}

function TestSummary({ tests }: { tests: MobilityTest[] }) {
  const sorted = [...tests].sort((a, b) => (a.date < b.date ? 1 : -1))
  const [last, prev] = sorted
  return (
    <ul class="hist mtests">
      {MOB_TESTS.map((t) => {
        const r = last.results[t.id]
        if (!r) return null
        const p = prev?.results[t.id]
        const v = judgeTest(t.id, r)
        return (
          <li key={t.id} class="row">
            <span>
              {t.name}
              <small>{v.text}{p ? ` · avant : ${fmtResult(t.sides, p, t.unit)}` : ''}</small>
            </span>
            <span class={v.weak || v.asym ? 'end warnv' : 'end'}>
              <b>{fmtResult(t.sides, r, t.unit)}</b>
            </span>
          </li>
        )
      })}
      <li class="hint">Dernier bilan le {shortDate(last.date)}.</li>
    </ul>
  )
}

function fmtResult(sides: boolean, r: MobResult, unit: string): string {
  const u = unit === 'note' ? '' : ` ${unit}`
  if (sides) return `G ${r.g ?? '–'} · D ${r.d ?? '–'}${u}`
  return `${r.v ?? '–'}${unit === 'note' ? '/2' : u}`
}

/* ─────────────────────────── Routine guidée ─────────────────────────── */

interface RunState {
  done: string[]
  hard: string[]
  startedAt: number
}

const runKey = (today: string, v: MobVersion) => `mob:${today}:${v}`

function loadRun(today: string, v: MobVersion): RunState {
  try {
    const raw = sessionStorage.getItem(runKey(today, v))
    if (raw) return JSON.parse(raw) as RunState
  } catch {
    /* ignoré */
  }
  return { done: [], hard: [], startedAt: Date.now() }
}

export function MobilitySession({ profile, today, query }: { profile: Profile; today: string; query: string }) {
  const store = useStore()
  const version = parseVersion(new URLSearchParams(query).get('v')) ?? 'quotidienne'
  const { data, error } = useMobData(today)
  const [run, setRun] = useState<RunState>(() => loadRun(today, version))
  const [open, setOpen] = useState<string | null>(null)
  const [finishing, setFinishing] = useState(false)
  const [ease, setEase] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [control, setControl] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [pains, setPains] = useState<PainEntry[]>([])
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const saving = useRef(false)

  useEffect(() => {
    try {
      sessionStorage.setItem(runKey(today, version), JSON.stringify(run))
    } catch {
      /* ignoré */
    }
  }, [run])

  // Écran allumé pendant la routine.
  useEffect(() => {
    let release: (() => void) | undefined
    let cancelled = false
    keepAwake().then((r) => (cancelled ? r() : (release = r))).catch(() => {})
    return () => {
      cancelled = true
      release?.()
    }
  }, [])

  if (error) return <section><Top left="Mobilité" /><p class="banner error" role="alert">{error}</p></section>
  if (!data) return <section><Top left="Mobilité" /><p class="muted" style="margin-top:22px">Chargement…</p></section>

  const routine = routineFor(version, profile, data, today)
  const ids = routine.items.map((i) => i.exercise.id)
  const doneN = run.done.filter((d) => ids.includes(d)).length
  const toggle = (list: 'done' | 'hard', id: string) =>
    setRun((r) => ({ ...r, [list]: r[list].includes(id) ? r[list].filter((x) => x !== id) : [...r[list], id] }))
  const check = (id: string) => {
    unlockAudio()
    const wasDone = run.done.includes(id)
    toggle('done', id)
    if (!wasDone) {
      // On ouvre le suivant pas encore fait.
      const next = ids.find((x) => x !== id && !run.done.includes(x))
      setOpen(next ?? null)
    }
  }

  async function save(e: Event) {
    e.preventDefault()
    if (saving.current) return
    const noteErr = painNoteError(pains)
    if (noteErr) return setErr(noteErr)
    saving.current = true
    const minutes = Math.max(1, Math.round((Date.now() - run.startedAt) / 60000))
    const log: SessionLog = {
      id: `${today}-mob-${Date.now().toString(36)}`,
      date: today,
      origin: 'solo',
      templateCode: MOB_CODE[version],
      durationMin: Math.min(minutes, routine.minutes * 3),
      rpe: 2,
      pains: cleanPains(pains),
      mob: {
        version,
        level: routine.level,
        done: run.done.filter((d) => ids.includes(d)),
        total: ids.length,
        ease,
        control,
        ...(run.hard.length ? { hard: run.hard.filter((d) => ids.includes(d)) } : {}),
        ...(note.trim() ? { note: note.trim().slice(0, 200) } : {}),
      },
    }
    try {
      await store.saveLog(log)
    } catch {
      setErr(SAVE_ERROR)
      saving.current = false
      return
    }
    try {
      sessionStorage.removeItem(runKey(today, version))
    } catch {
      /* ignoré */
    }
    location.hash = '#/mobilite?ok=1'
  }

  if (finishing) {
    return (
      <form class="mobility" onSubmit={save}>
        <Top left={`${VERSION_LABEL[version]} · ${doneN}/${ids.length} faits`} right={<button type="button" class="caps top-link" onClick={() => setFinishing(false)}>Retour</button>} />
        <h1 class="d title">Comment c’était ?</h1>
        <div class="group">
          <Dots label="Sensation (1 raide, 5 libre)" value={ease} onChange={setEase} />
          <Dots label="Contrôle (1 je compense, 5 isolé)" value={control} onChange={setControl} />
        </div>
        <div class="group">
          <span class="caps">Exercices difficiles</span>
          <div class="chips">
            {routine.items.map((it) => (
              <button type="button" key={it.exercise.id} class="chip" aria-pressed={run.hard.includes(it.exercise.id)} onClick={() => toggle('hard', it.exercise.id)}>
                {it.exercise.short ?? it.exercise.name}
              </button>
            ))}
          </div>
        </div>
        <div class="group">
          <span class="caps">Une douleur ? (pas une simple sensation d’étirement)</span>
          <div class="chips">
            <PainChips pains={pains} onChange={setPains} />
          </div>
          <PainScores pains={pains} onChange={setPains} />
        </div>
        <div class="group">
          <span class="caps">Note (facultatif)</span>
          <textarea class="mnote" maxLength={200} rows={2} placeholder="Ex. hanche gauche bloquée en rotation interne" value={note} onInput={(e) => setNote(e.currentTarget.value)} />
        </div>
        {err && <p class="banner error" role="alert">{err}</p>}
        <div class="actions">
          <button class="btn red" type="submit">Enregistrer</button>
        </div>
      </form>
    )
  }

  return (
    <section class="mobility">
      <Top left={`${VERSION_LABEL[version]} · niveau ${routine.level}`} right={<a class="caps top-link" href="#/mobilite">Quitter</a>} />
      <p class="d mcount">
        {doneN}/{ids.length}
      </p>
      <div class="segbar" aria-hidden="true"><i style={`width:${(doneN / Math.max(1, ids.length)) * 100}%`} /></div>
      <p class="hint">Coche chaque exercice fait. Touche un exercice pour la fiche complète et le minuteur.</p>
      <ol class="mrun">
        {routine.items.map((it, i) => (
          <ExerciseCard
            key={it.exercise.id}
            n={i + 1}
            item={it}
            done={run.done.includes(it.exercise.id)}
            open={open === it.exercise.id}
            onOpen={() => setOpen(open === it.exercise.id ? null : it.exercise.id)}
            onDone={() => check(it.exercise.id)}
          />
        ))}
      </ol>
      <div class="actions">
        <button type="button" class={doneN === ids.length ? 'btn red' : 'btn'} onClick={() => setFinishing(true)}>
          {doneN === ids.length ? 'Terminer' : `Terminer (${doneN}/${ids.length})`}
        </button>
      </div>
    </section>
  )
}

function ExerciseCard({ n, item, done, open, onOpen, onDone }: { n: number; item: RoutineItem; done: boolean; open: boolean; onOpen: () => void; onDone: () => void }) {
  const ex = item.exercise
  return (
    <li class={done ? 'mcard done' : 'mcard'}>
      <div class="mhead">
        <button type="button" class="mcheck" aria-pressed={done} aria-label={`${ex.name} : ${done ? 'fait' : 'à faire'}`} onClick={onDone}>
          {done ? <IconCheck size={20} /> : <span>{n}</span>}
        </button>
        <button type="button" class="mtitle" aria-expanded={open} onClick={onOpen}>
          <span>
            {ex.name}
            <small>
              {doseText(item.dose)} · {ZONE_LABEL[ex.zone]}
              {item.priority && item.dose.sets > ex.dose[1].sets ? ' · priorité' : ''}
            </small>
          </span>
          <IconChevron size={18} />
        </button>
      </div>
      {open && <ExerciseSheet item={item} />}
    </li>
  )
}

function ExerciseSheet({ item }: { item: RoutineItem }) {
  const ex: MobExercise = item.exercise
  const variant = item.variant === 'facile' ? ex.easier : item.variant === 'difficile' ? ex.harder : null
  return (
    <div class="msheet">
      <p class="goal">{ex.goal}</p>
      {variant && <p class="note-line"><b>Aujourd’hui, variante {item.variant} :</b> {variant}</p>}
      {(item.dose.sec || ex.timer) && <Timer seconds={item.dose.sec ?? ex.timer!} sides={!!item.dose.perSide} sets={item.dose.sets} />}
      <span class="caps">Départ</span>
      <p class="small">{ex.start}</p>
      <span class="caps">Étapes</span>
      <ol class="small">{ex.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <span class="caps">Respiration · rythme</span>
      <p class="small">{ex.breath} {ex.tempo}</p>
      <span class="caps">Dose</span>
      <p class="small">{doseText(item.dose)}{item.priority && item.dose.sets > ex.dose[1].sets ? ' (une série de plus : zone prioritaire de ton bilan)' : ''}</p>
      <span class="caps">Ce que tu dois sentir</span>
      <p class="small">{ex.feel}</p>
      <span class="caps">Erreurs fréquentes</span>
      <ul class="small">{ex.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
      <span class="caps">Plus facile · plus difficile</span>
      <p class="small">− {ex.easier}<br />+ {ex.harder}</p>
      <span class="caps stop">Arrête si</span>
      <p class="small">{ex.stop}</p>
      <span class="caps">Cible</span>
      <p class="small">{ex.targets}</p>
      {ex.kine && <p class="note-line"><b>Kiné :</b> {ex.kine}</p>}
      <p class="hint">
        {ex.source === 'formation' ? (
          <>
            Vient de la formation{ex.timecode ? ` (démonstration à ${ex.timecode})` : ''}.{' '}
            <a href={FORMATION.url} target="_blank" rel="noopener">Ouvrir la vidéo</a>
          </>
        ) : (
          <>Complément choisi par Claude : {ex.why}</>
        )}
      </p>
    </div>
  )
}

function Timer({ seconds, sides, sets }: { seconds: number; sides: boolean; sets: number }) {
  const total = sides ? 2 * sets : sets
  const [round, setRound] = useState(0)
  const [left, setLeft] = useState(seconds)
  const [running, setRunning] = useState(false)
  const end = useRef(0)

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((end.current - Date.now()) / 1000))
      setLeft(s)
      if (s === 0) {
        beep('fin')
        setRunning(false)
        setRound((r) => r + 1)
      }
    }, 200)
    return () => clearInterval(id)
  }, [running])

  const start = () => {
    unlockAudio()
    beep('debut')
    end.current = Date.now() + seconds * 1000
    setLeft(seconds)
    setRunning(true)
  }
  const finished = round >= total
  const label = sides ? `${round % 2 === 0 ? 'Côté gauche' : 'Côté droit'}` : 'Série'
  return (
    <div class="mtimer">
      <span class="d" role="timer" aria-label="Temps restant">{String(Math.floor(left / 60)).padStart(1, '0')}:{String(left % 60).padStart(2, '0')}</span>
      <span class="small muted">{finished ? 'Fini' : `${label} · ${Math.min(round + 1, total)}/${total}`}</span>
      {!running && !finished && <button type="button" class="btn slim" onClick={start}>{round === 0 ? 'Lancer le minuteur' : 'Suivant'}</button>}
      {running && <button type="button" class="btn slim" onClick={() => setRunning(false)}>Pause</button>}
    </div>
  )
}

/* ─────────────────────────── Bilan de mobilité ─────────────────────────── */

export function MobilityTestForm({ today }: { today: string }) {
  const store = useStore()
  const [vals, setVals] = useState<Record<string, { g: string; d: string; v: string }>>({})
  const [date, setDate] = useState(today)
  const [note, setNote] = useState('')
  const [err, setErr] = useState('')
  const saving = useRef(false)

  const set = (id: string, k: 'g' | 'd' | 'v', x: string) =>
    setVals((o) => ({ ...o, [id]: { ...(o[id] ?? { g: '', d: '', v: '' }), [k]: x } }))

  async function save(e: Event) {
    e.preventDefault()
    if (saving.current) return
    const results: Record<string, MobResult> = {}
    for (const t of MOB_TESTS) {
      const raw = vals[t.id]
      if (!raw) continue
      const r: MobResult = {}
      for (const k of ['g', 'd', 'v'] as const) {
        const s = raw[k].trim().replace(',', '.')
        if (s === '') continue
        const x = Number(s)
        if (!Number.isFinite(x)) return setErr(`${t.name} : écris un nombre.`)
        r[k] = x
      }
      if (Object.keys(r).length) results[t.id] = r
    }
    if (!Object.keys(results).length) return setErr('Remplis au moins un test.')
    if (!date || date > today) return setErr('Choisis une date valable.')
    saving.current = true
    try {
      await store.saveMobTest({ id: `${date}-mt-${Date.now().toString(36)}`, date, results, ...(note.trim() ? { note: note.trim().slice(0, 200) } : {}) })
    } catch {
      saving.current = false
      return setErr(SAVE_ERROR)
    }
    location.hash = '#/mobilite'
  }

  return (
    <form class="mobility" onSubmit={save}>
      <Top left="Bilan de mobilité" right={<a class="caps top-link" href="#/mobilite">Annuler</a>} />
      <h1 class="d title">Mes tests</h1>
      <p class="sub">10 minutes, toutes les 4 semaines, le matin après la routine express (corps chaud, mêmes conditions à chaque fois). Ce n’est pas un diagnostic : juste tes repères. Laisse vide ce que tu ne fais pas.</p>
      <label class="row">
        <span>Date</span>
        <input class="inline wide" type="date" value={date} max={today} min={addDays(today, -30)} onInput={(e) => setDate(e.currentTarget.value)} />
      </label>
      {MOB_TESTS.map((t) => (
        <div class="group mtest" key={t.id}>
          <span class="caps">{ZONE_LABEL[t.zone]}</span>
          <h2 class="d mtest-name">{t.name}</h2>
          <details class="howto">
            <summary>
              Comment faire et lire le résultat
              <IconChevron size={18} />
            </summary>
            <ol class="small">{t.how.map((h) => <li key={h}>{h}</li>)}</ol>
            <p class="small"><b>Lire :</b> {t.read}</p>
          </details>
          <div class="mfields">
            {t.sides ? (
              <>
                <label>Gauche <input inputMode="decimal" class="inline" value={vals[t.id]?.g ?? ''} onInput={(e) => set(t.id, 'g', e.currentTarget.value)} aria-label={`${t.name} gauche`} /> <span class="unit">{t.unit}</span></label>
                <label>Droite <input inputMode="decimal" class="inline" value={vals[t.id]?.d ?? ''} onInput={(e) => set(t.id, 'd', e.currentTarget.value)} aria-label={`${t.name} droite`} /> <span class="unit">{t.unit}</span></label>
              </>
            ) : (
              <label>Résultat <input inputMode="decimal" class="inline" value={vals[t.id]?.v ?? ''} onInput={(e) => set(t.id, 'v', e.currentTarget.value)} aria-label={t.name} /> <span class="unit">{t.unit === 'note' ? '/ 2' : t.unit}</span></label>
            )}
          </div>
        </div>
      ))}
      <div class="group">
        <span class="caps">Remarque (facultatif)</span>
        <textarea class="mnote" maxLength={200} rows={2} value={note} onInput={(e) => setNote(e.currentTarget.value)} placeholder="Ex. pincement avant de hanche droite au squat" />
      </div>
      {err && <p class="banner error" role="alert">{err}</p>}
      <div class="actions">
        <button class="btn red" type="submit">Enregistrer le bilan</button>
      </div>
    </form>
  )
}
