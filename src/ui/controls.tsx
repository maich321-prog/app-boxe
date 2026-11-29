// Contrôles communs des formulaires : stepper, ronds 1-5, choix segmenté, échelle 0-10, interrupteur, douleurs.
import type { ComponentChildren } from 'preact'
import type { PainEntry } from '../domain/types'
import { IconMinus, IconPlus } from './icons'

export function Top({ left, right }: { left: ComponentChildren; right?: ComponentChildren }) {
  return (
    <div class="top">
      <span class="caps">{left}</span>
      {right}
    </div>
  )
}

/** Lien « Annuler » de l'en-tête : retour à l'accueil sans rien enregistrer. */
export const CancelLink = () => (
  <a class="caps top-link" href="#/">
    Annuler
  </a>
)

export function Stepper({
  label, display, onMinus, onPlus, minusDisabled, children, narrow,
}: {
  label: string
  display?: ComponentChildren
  onMinus: () => void
  onPlus: () => void
  minusDisabled?: boolean
  children?: ComponentChildren
  narrow?: boolean
}) {
  return (
    <div class="stepper">
      <button type="button" class="step" aria-label={`${label} : moins`} disabled={minusDisabled} onClick={onMinus}>
        <IconMinus size={18} />
      </button>
      <span class={narrow ? 'val narrow' : 'val'}>{children ?? display}</span>
      <button type="button" class="step" aria-label={`${label} : plus`} onClick={onPlus}>
        <IconPlus size={18} />
      </button>
    </div>
  )
}

/** Note de 1 à 5 en ronds ; chaque rond a pour nom « <label> <n> ». */
export function Dots<T extends number>({ label, value, onChange }: { label: string; value: T; onChange: (v: T) => void }) {
  return (
    <div class="row" role="group" aria-label={label}>
      <span>{label}</span>
      <span class="dots">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} class="dotbtn" aria-label={`${label} ${n}`} aria-pressed={n === value} onClick={() => onChange(n as T)}>
            {n}
          </button>
        ))}
      </span>
    </div>
  )
}

export function Seg<T extends string | number>({
  label, options, value, onChange, names,
}: {
  label: string
  options: { value: T; text: string }[]
  value: T | undefined
  onChange: (v: T) => void
  /** Nom accessible de chaque bouton (sinon son texte). */
  names?: (v: T) => string
}) {
  return (
    <div class="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button type="button" key={String(o.value)} aria-label={names?.(o.value)} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.text}
        </button>
      ))}
    </div>
  )
}

/** Échelle 0 à 10 sur une seule ligne ; chaque chiffre a pour nom « <name> <n> ». */
export function Scale({
  name, value, onChange, compact,
}: {
  name: string
  value: number | null
  onChange: (v: number) => void
  compact?: boolean
}) {
  return (
    <div class={compact ? 'scale compact' : 'scale'} role="group" aria-label={name}>
      {Array.from({ length: 11 }, (_, n) => (
        <button type="button" key={n} aria-label={`${name} ${n}`} aria-pressed={value === n} onClick={() => onChange(n)}>
          {n}
        </button>
      ))}
    </div>
  )
}

export function SwitchRow({
  label, checked, onChange, hint,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  hint?: string
}) {
  return (
    <label class="row">
      <span>
        {label}
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" class="switch" aria-label={label} checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
    </label>
  )
}

export const PAIN_ZONES: { zone: PainEntry['zone']; text: string }[] = [
  { zone: 'epaule', text: 'Douleur épaule' },
  { zone: 'main', text: 'Douleur main' },
  { zone: 'autre', text: 'Douleur autre' },
]

/** Pastilles de douleur ; une douleur choisie demande sa note de 0 à 10. */
export function PainChips({ pains, onChange }: { pains: PainEntry[]; onChange: (p: PainEntry[]) => void }) {
  const toggle = (zone: PainEntry['zone']) =>
    onChange(pains.some((p) => p.zone === zone) ? pains.filter((p) => p.zone !== zone) : [...pains, { zone, score: 0 }])
  return (
    <>
      {PAIN_ZONES.map(({ zone, text }) => (
        <button type="button" key={zone} class="chip pain" aria-pressed={pains.some((p) => p.zone === zone)} onClick={() => toggle(zone)}>
          {text}
        </button>
      ))}
    </>
  )
}

export function PainScores({ pains, onChange }: { pains: PainEntry[]; onChange: (p: PainEntry[]) => void }) {
  return (
    <>
      {pains.map((p) => {
        const text = PAIN_ZONES.find((z) => z.zone === p.zone)?.text ?? 'Douleur'
        return (
          <div class="group" key={p.zone} style="margin-top:18px">
            <span class="caps">{text} : de 0 à 10</span>
            <Scale compact name={text} value={p.score} onChange={(score) => onChange(pains.map((x) => (x.zone === p.zone ? { ...x, score } : x)))} />
          </div>
        )
      })}
    </>
  )
}
