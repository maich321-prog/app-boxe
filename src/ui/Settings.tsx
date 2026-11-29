import { useState } from 'preact/hooks'
import type { ClubSlot, MedicalEvent, Profile, Weekday } from '../domain/types'
import { setLastBackupDate } from '../storage/backup'
import { useStore } from './storeContext'

const DAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

const EVENT_LABELS: Record<MedicalEvent['type'], string> = {
  points: 'Défaite aux points',
  abandon: 'Abandon',
  ko: 'KO',
  rsc_tete: 'Arrêt pour coups à la tête',
  perte_connaissance: 'Perte de connaissance',
  blessure: 'Blessure',
}

const num = (v: string, fallback: number) => {
  const n = parseFloat(v.replace(',', '.'))
  return Number.isFinite(n) ? n : fallback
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
  const [msg, setMsg] = useState('')
  const [evType, setEvType] = useState<MedicalEvent['type']>('points')
  const [evDate, setEvDate] = useState(today)

  const set = (patch: Partial<Profile>) => setP({ ...p, ...patch })
  const setSlot = (i: number, patch: Partial<ClubSlot>) =>
    set({ clubSlots: p.clubSlots.map((s, j) => (j === i ? { ...s, ...patch } : s)) })
  const setFormat = (patch: Partial<Profile['fightFormat']>) =>
    set({ fightFormat: { ...p.fightFormat, ...patch } })

  async function save(e: Event) {
    e.preventDefault()
    await store.saveProfile(p)
    onSaved(p)
    setMsg('Réglages enregistrés.')
  }

  async function doExport() {
    const json = await store.exportBackup()
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `app-boxe-sauvegarde-${today}.json`
    a.click()
    URL.revokeObjectURL(url)
    setLastBackupDate(today)
    setMsg('Sauvegarde téléchargée.')
  }

  async function doImport(e: Event) {
    const input = e.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    const res = await store.importBackup(await file.text())
    input.value = ''
    if (res.ok) {
      const fresh = await store.getProfile()
      if (fresh) {
        setP(fresh)
        onSaved(fresh)
      }
      setMsg('Sauvegarde importée. Tes données ont été restaurées.')
    } else {
      setMsg(res.error)
    }
  }

  async function addEvent(e: Event) {
    e.preventDefault()
    if (!evDate) return
    await store.saveEvent({ id: `${evDate}-${evType}-${Date.now()}`, date: evDate, type: evType })
    setMsg('Événement ajouté.')
  }

  return (
    <section>
      <h1>Réglages</h1>
      {msg && (
        <p class="banner" role="status">
          {msg}
        </p>
      )}
      <form onSubmit={save}>
        <h2>Poids</h2>
        <label class="field">
          Poids de départ (kg)
          <input type="text" inputMode="decimal" value={p.startWeightKg} onInput={(e) => set({ startWeightKg: num(e.currentTarget.value, p.startWeightKg) })} />
        </label>
        <label class="field">
          Poids visé (kg)
          <input type="text" inputMode="decimal" value={p.targetWeightKg} onInput={(e) => set({ targetWeightKg: num(e.currentTarget.value, p.targetWeightKg) })} />
        </label>
        <label class="field">
          Prise par semaine (kg)
          <input type="text" inputMode="decimal" value={p.gainKgPerWeek} onInput={(e) => set({ gainKgPerWeek: num(e.currentTarget.value, p.gainKgPerWeek) })} />
        </label>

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
        <label class="field">
          Rounds
          <input type="number" min="1" value={p.fightFormat.rounds} onInput={(e) => setFormat({ rounds: num(e.currentTarget.value, p.fightFormat.rounds) })} />
        </label>
        <label class="field">
          Durée d'un round (secondes)
          <input type="number" min="30" value={p.fightFormat.roundSec} onInput={(e) => setFormat({ roundSec: num(e.currentTarget.value, p.fightFormat.roundSec) })} />
        </label>
        <label class="field">
          Repos entre rounds (secondes)
          <input type="number" min="10" value={p.fightFormat.restSec} onInput={(e) => setFormat({ restSec: num(e.currentTarget.value, p.fightFormat.restSec) })} />
        </label>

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
