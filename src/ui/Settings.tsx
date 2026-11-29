import { useState } from 'preact/hooks'
import type { ClubSlot, MedicalEvent, Profile, Weekday } from '../domain/types'
import { setLastBackupDate } from '../storage/backup'
import { SAVE_ERROR, useStore } from './storeContext'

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

  const ok = (text: string) => setMsg({ text, error: false })
  const fail = (text: string) => setMsg({ text, error: true })
  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch })
  const setSlot = (i: number, patch: Partial<ClubSlot>) =>
    set({ clubSlots: p.clubSlots.map((s, j) => (j === i ? { ...s, ...patch } : s)) })

  const numField = (k: NumKey, inputMode: 'decimal' | 'numeric') => (
    <label class="field">
      {NUM_LABELS[k]}
      <input
        type="text"
        inputMode={inputMode}
       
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
    try {
      const json = await store.exportBackup()
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `app-boxe-sauvegarde-${today}.json`
      a.click()
      URL.revokeObjectURL(url)
      setLastBackupDate(today)
      ok('Sauvegarde téléchargée.')
    } catch {
      fail("Impossible de créer la sauvegarde. Réessaie.")
    }
  }

  async function doImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    try {
      const res = await store.importBackup(await file.text())
      input.value = ''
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
      ok('Sauvegarde importée. Tes données ont été restaurées.')
    } catch {
      fail("Impossible de lire ce fichier. Tes données actuelles sont intactes.")
    }
  }

  async function addEvent(e: Event) {
    e.preventDefault()
    if (!evDate) return
    try {
      await store.saveEvent({ id: `${evDate}-${evType}-${Date.now()}`, date: evDate, type: evType })
    } catch {
      fail(SAVE_ERROR)
      return
    }
    ok('Événement ajouté.')
  }

  return (
    <section>
      <h1>Réglages</h1>
      {msg && (
        <p class={msg.error ? 'banner error' : 'banner'} role={msg.error ? 'alert' : 'status'}>
          {msg.text}
        </p>
      )}
      <form onSubmit={save}>
        <h2>Poids</h2>
        {numField('startWeightKg', 'decimal')}
        {numField('targetWeightKg', 'decimal')}
        {numField('gainKgPerWeek', 'decimal')}

        <h2>Club</h2>
        {p.clubSlots.map((s, i) => (
          <div class="row" key={i}>
            <span class="day">{DAYS[s.weekday - 1]}</span>
            <input type="time" aria-label={`Début ${DAYS[s.weekday - 1]}`} value={s.start} onInput={(e) => setSlot(i, { start: e.currentTarget.value })} />
            <input type="time" aria-label={`Fin ${DAYS[s.weekday - 1]}`} value={s.end} onInput={(e) => setSlot(i, { end: e.currentTarget.value })} />
          </div>
        ))}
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
        <button type="submit" class="btn">
          Ajouter l'événement
        </button>
      </form>
    </section>
  )
}
