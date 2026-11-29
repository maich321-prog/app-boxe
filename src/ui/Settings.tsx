import { Fragment } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { formatDateFR } from '../domain/dates'
import type { ClubSlot, MedicalEvent, Profile, Weekday } from '../domain/types'
import { parseBackup, setLastBackupDate } from '../storage/backup'
import { LOAD_ERROR, SAVE_ERROR, useStore } from './storeContext'

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

const EVENT_LABELS: Record<MedicalEvent['type'], string> = {
  points: 'Défaite aux points',
  abandon: 'Abandon',
  ko: 'KO',
  rsc_tete: 'Arrêt pour coups à la tête',
  perte_connaissance: 'Perte de connaissance',
  blessure: 'Blessure',
}

type NumKey = 'startWeightKg' | 'targetWeightKg' | 'gainKgPerWeek' | 'rounds' | 'roundSec' | 'restSec'

const NUM_LABELS: Record<NumKey, string> = {
  startWeightKg: 'Poids de départ (kg)',
  targetWeightKg: 'Poids visé (kg)',
  gainKgPerWeek: 'Prise par semaine (kg)',
  rounds: 'Rounds',
  roundSec: "Durée d'un round (secondes)",
  restSec: 'Repos entre rounds (secondes)',
}

/** Le format de combat n'est pas encore utilisé par les séances : champs visibles mais bloqués. */
const SOON: ReadonlySet<NumKey> = new Set<NumKey>(['rounds', 'roundSec', 'restSec'])

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/
const DELETE_CONFIRM = 'Supprimer cet événement ? À utiliser seulement pour corriger une erreur.'
const IMPORT_CONFIRM =
  "Remplacer toutes tes données actuelles par ce fichier ? Ce qui n'est pas dans ce fichier sera perdu."

function rawFrom(p: Profile): Record<NumKey, string> {
  return {
    startWeightKg: String(p.startWeightKg),
    targetWeightKg: String(p.targetWeightKg),
    gainKgPerWeek: String(p.gainKgPerWeek),
    rounds: String(p.fightFormat.rounds),
    roundSec: String(p.fightFormat.roundSec),
    restSec: String(p.fightFormat.restSec),
  }
}

/** Parses a typed number (comma or dot); null when empty or not a positive finite number. */
function parsePositive(v: string): number | null {
  const n = Number(v.trim().replace(',', '.'))
  return v.trim() !== '' && Number.isFinite(n) && n > 0 ? n : null
}

export function Settings({
  profile,
  onSaved,
  today,
}: {
  profile: Profile
  onSaved: (p: Profile) => void
  today: string
}) {
  const store = useStore()
  const [p, setP] = useState<Profile>(profile)
  const [raw, setRaw] = useState(() => rawFrom(profile))
  const [msg, setMsg] = useState<{ text: string; error: boolean } | null>(null)
  const [evType, setEvType] = useState<MedicalEvent['type']>('points')
  const [evDate, setEvDate] = useState(today)
  const [events, setEvents] = useState<MedicalEvent[]>([])
  const [evSaving, setEvSaving] = useState(false)

  const reloadEvents = () =>
    store.listEvents().then(
      (all) => setEvents([...all].sort((a, b) => b.date.localeCompare(a.date))),
      () => fail(LOAD_ERROR),
    )
  useEffect(() => {
    reloadEvents()
  }, [store])

  const ok = (text: string) => setMsg({ text, error: false })
  const fail = (text: string) => setMsg({ text, error: true })
  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch })
  const setSlot = (i: number, patch: Partial<ClubSlot>) =>
    set({ clubSlots: p.clubSlots.map((s, j) => (j === i ? { ...s, ...patch } : s)) })

  const numField = (k: NumKey, inputMode: 'decimal' | 'numeric') => (
    <label class="field">
      {NUM_LABELS[k]}
      {SOON.has(k) ? ' (bientôt)' : ''}
      <input
        type="text"
        inputMode={inputMode}
        disabled={SOON.has(k)}
        value={raw[k]}
        onInput={(e) => setRaw({ ...raw, [k]: e.currentTarget.value })}
      />
    </label>
  )

  async function save(e: Event) {
    e.preventDefault()
    const n = {} as Record<NumKey, number>
    for (const k of Object.keys(raw) as NumKey[]) {
      const v = parsePositive(raw[k])
      if (v === null) {
        fail(`« ${NUM_LABELS[k]} » doit être un nombre plus grand que 0.`)
        return
      }
      n[k] = v
    }
    for (const s of p.clubSlots) {
      if (!HHMM.test(s.start) || !HHMM.test(s.end) || s.end <= s.start) {
        fail(`Heures du club invalides pour ${DAYS[s.weekday - 1]} : mets un début et une fin (HH:MM), la fin après le début.`)
        return
      }
    }
    const next: Profile = {
      ...p,
      startWeightKg: n.startWeightKg,
      targetWeightKg: n.targetWeightKg,
      gainKgPerWeek: n.gainKgPerWeek,
      fightFormat: { rounds: n.rounds, roundSec: n.roundSec, restSec: n.restSec },
    }
    try {
      await store.saveProfile(next)
    } catch {
      fail(SAVE_ERROR)
      return
    }
    setP(next)
    onSaved(next)
    ok('Réglages enregistrés.')
  }

  async function doExport() {
    let json: string
    try {
      json = await store.exportBackup()
    } catch {
      fail('Impossible de créer la sauvegarde. Réessaie.')
      return
    }
    // On ne fabrique jamais une sauvegarde qu'on ne saurait pas réimporter.
    if (!parseBackup(json).ok) {
      fail('Export impossible : certaines données sont incorrectes (vérifie les heures du club). Corrige-les puis réessaie.')
      return
    }
    const name = `app-boxe-sauvegarde-${today}.json`
    const file = new File([json], name, { type: 'application/json' })
    try {
      if (typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] })) {
        let shared = false
        try {
          await navigator.share({ files: [file] })
          shared = true
        } catch (err) {
          if ((err as { name?: string } | null)?.name === 'AbortError') return // partage annulé
          // Autre refus (ex. NotAllowedError sur iPhone : geste perdu après l'attente) : on télécharge.
        }
        if (shared) {
          setLastBackupDate(today)
          ok('Sauvegarde partagée. Range le fichier en lieu sûr.')
          return
        }
      }
      const url = URL.createObjectURL(file)
      const a = document.createElement('a')
      a.href = url
      a.download = name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60000)
      setLastBackupDate(today)
      ok('Sauvegarde téléchargée.')
    } catch {
      fail('Impossible de créer la sauvegarde. Réessaie.')
    }
  }

  async function doImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    try {
      if (!window.confirm(IMPORT_CONFIRM)) return
      const res = await store.importBackup(await file.text())
      if (!res.ok) {
        fail(res.error)
        return
      }
      const fresh = await store.getProfile()
      if (fresh) {
        setP(fresh)
        setRaw(rawFrom(fresh))
        onSaved(fresh)
      }
      await reloadEvents()
      ok('Sauvegarde importée. Tes données ont été restaurées.')
    } catch {
      fail("Impossible de lire ce fichier. Tes données actuelles sont intactes.")
    } finally {
      input.value = ''
    }
  }

  async function addEvent(e: Event) {
    e.preventDefault()
    if (!evDate || evSaving) return
    setEvSaving(true)
    try {
      await store.saveEvent({ id: `${evDate}-${evType}-${Date.now()}`, date: evDate, type: evType })
    } catch {
      fail(SAVE_ERROR)
      return
    } finally {
      setEvSaving(false)
    }
    await reloadEvents()
    ok('Événement ajouté.')
  }

  async function removeEvent(ev: MedicalEvent) {
    if (!window.confirm(DELETE_CONFIRM)) return
    try {
      await store.deleteEvent(ev.id)
    } catch {
      fail(SAVE_ERROR)
      return
    }
    await reloadEvents()
    ok('Événement supprimé.')
  }

  async function clearInjury(ev: MedicalEvent) {
    try {
      await store.saveEvent({ ...ev, clearedByDoctor: true })
    } catch {
      fail(SAVE_ERROR)
      return
    }
    await reloadEvents()
    ok('Accord du médecin enregistré.')
  }

  return (
    <section>
      <h1>Réglages</h1>
      {msg && (
        <p class={msg.error ? 'banner error' : 'banner ok'} role={msg.error ? 'alert' : 'status'}>
          {msg.text}
        </p>
      )}
      <form onSubmit={save}>
        <h2>Poids</h2>
        {numField('startWeightKg', 'decimal')}
        {numField('targetWeightKg', 'decimal')}
        {numField('gainKgPerWeek', 'decimal')}

        <h2>Club</h2>
        <div class="slots">
          <span class="head" aria-hidden="true">Jour</span>
          <span class="head" aria-hidden="true">Début</span>
          <span class="head" aria-hidden="true">Fin</span>
          {p.clubSlots.map((s, i) => (
            <Fragment key={i}>
              <span class="day">{DAYS[s.weekday - 1]}</span>
              <input type="time" aria-label={`Début ${DAYS[s.weekday - 1]}`} value={s.start} onInput={(e) => setSlot(i, { start: e.currentTarget.value })} />
              <input type="time" aria-label={`Fin ${DAYS[s.weekday - 1]}`} value={s.end} onInput={(e) => setSlot(i, { end: e.currentTarget.value })} />
            </Fragment>
          ))}
        </div>
        <label class="field">
          Jour de repos
          <select value={p.restDay} onChange={(e) => set({ restDay: Number(e.currentTarget.value) as Weekday })}>
            {DAYS.map((d, i) => (
              <option key={d} value={i + 1}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <h2>Combat</h2>
        {numField('rounds', 'numeric')}
        {numField('roundSec', 'numeric')}
        {numField('restSec', 'numeric')}

        <label class="toggle">
          <input type="checkbox" checked={p.shoulderRestriction} onChange={(e) => set({ shoulderRestriction: e.currentTarget.checked })} />
          <span>Épaule fragile (pas de travail au-dessus de la tête)</span>
        </label>
        <label class="toggle">
          <input type="checkbox" checked={p.partnerAvailable} onChange={(e) => set({ partnerAvailable: e.currentTarget.checked })} />
          <span>J'ai un partenaire d'entraînement</span>
        </label>
        <button type="submit" class="btn primary">
          Enregistrer les réglages
        </button>
      </form>

      <h2>Sauvegarde</h2>
      <button type="button" class="btn" onClick={doExport}>
        Exporter mes données
      </button>
      <label class="btn file">
        Importer une sauvegarde
        <input type="file" accept="application/json,.json" aria-label="Importer une sauvegarde" onChange={doImport} />
      </label>

      <form onSubmit={addEvent}>
        <h2>Événement médical</h2>
        <label class="field">
          Type d'événement
          <select value={evType} onChange={(e) => setEvType(e.currentTarget.value as MedicalEvent['type'])}>
            {(Object.keys(EVENT_LABELS) as MedicalEvent['type'][]).map((t) => (
              <option key={t} value={t}>
                {EVENT_LABELS[t]}
              </option>
            ))}
          </select>
        </label>
        <label class="field">
          Date de l'événement
          <input type="date" value={evDate} onInput={(e) => setEvDate(e.currentTarget.value)} />
        </label>
        <button type="submit" class="btn" disabled={evSaving}>
          Ajouter l'événement
        </button>
      </form>
      {events.length > 0 && (
        <ul class="events">
          {events.map((ev) => (
            <li class="card" key={ev.id}>
              <p>
                {EVENT_LABELS[ev.type]} · {formatDateFR(ev.date)}
                {ev.type === 'blessure' && ev.clearedByDoctor ? ' · accord du médecin' : ''}
              </p>
              {ev.type === 'blessure' && !ev.clearedByDoctor && (
                <button type="button" class="btn small" onClick={() => clearInjury(ev)}>
                  Le médecin a donné son accord
                </button>
              )}
              <button type="button" class="btn small" onClick={() => removeEvent(ev)}>
                Supprimer
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
