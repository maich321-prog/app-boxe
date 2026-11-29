// Petites icônes dessinées à la main : grille 24, trait 2, couleur du texte (currentColor).
import type { ComponentChildren, JSX } from 'preact'
import type { Light } from '../domain/types'
import type { SessionTemplate } from '../library/templates'

function Svg({ children, size = 20 }: { children: ComponentChildren; size?: number }) {
  return (
    <svg
      class="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

type P = { size?: number }

export const IconCheck = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.7 2.7L16 9.8" /></Svg>
export const IconCaution = (p: P) => <Svg {...p}><path d="M12 3.5L21.5 20h-19z" /><path d="M12 10v4.5M12 17.5v.01" /></Svg>
export const IconStop = (p: P) => <Svg {...p}><path d="M8.3 3h7.4L21 8.3v7.4L15.7 21H8.3L3 15.7V8.3z" /><path d="M8.5 12h7" /></Svg>
export const IconUnknown = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 17v.01" /></Svg>
export const IconLock = (p: P) => <Svg {...p}><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5" /></Svg>
export const IconToday = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" /></Svg>
export const IconWeek = (p: P) => <Svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></Svg>
export const IconSettings = (p: P) => <Svg {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Svg>
export const IconPlay = (p: P) => <Svg {...p}><path d="M7 4.5v15l12-7.5z" /></Svg>
export const IconPause = (p: P) => <Svg {...p}><path d="M8 5v14M16 5v14" /></Svg>
export const IconSkip = (p: P) => <Svg {...p}><path d="M5 5l9 7-9 7zM18 5v14" /></Svg>
export const IconSquare = (p: P) => <Svg {...p}><rect x="6" y="6" width="12" height="12" rx="1.5" /></Svg>
export const IconChevron = (p: P) => <Svg {...p}><path d="M9 5l7 7-7 7" /></Svg>
export const IconPen = (p: P) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></Svg>

// Qualités de séance
export const IconCardio = (p: P) => <Svg {...p}><path d="M3 12h4l2-5 4 10 2-5h6" /></Svg>
export const IconTechnique = (p: P) => <Svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><path d="M12 12v.01" /></Svg>
export const IconForce = (p: P) => <Svg {...p}><path d="M7 8v8M17 8v8M4 10v4M20 10v4M7 12h10" /></Svg>
export const IconMental = (p: P) => <Svg {...p}><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.5" /></Svg>
export const IconMobilite = (p: P) => <Svg {...p}><path d="M20 12a8 8 0 1 1-2.4-5.7" /><path d="M20 4v4.5h-4.5" /></Svg>
export const IconRecup = (p: P) => <Svg {...p}><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" /></Svg>

export type QualityKey = 'cardio' | 'technique' | 'force' | 'mental' | 'mobilite' | 'recup'

export const QUALITY: Record<QualityKey, { label: string; Icon: (p: P) => JSX.Element }> = {
  cardio: { label: 'Cardio', Icon: IconCardio },
  technique: { label: 'Technique', Icon: IconTechnique },
  force: { label: 'Force', Icon: IconForce },
  mental: { label: 'Mental', Icon: IconMental },
  mobilite: { label: 'Mobilité', Icon: IconMobilite },
  recup: { label: 'Récup', Icon: IconRecup },
}

export function qualityKey(q: SessionTemplate['quality']): QualityKey {
  return q === 'cardio_dur' || q === 'cardio_facile' ? 'cardio' : q
}

/** Pastille de qualité : icône + mot (la couleur n'est jamais le seul repère). */
export function QualityChip({ quality }: { quality: SessionTemplate['quality'] }) {
  const k = qualityKey(quality)
  const { label, Icon } = QUALITY[k]
  return (
    <span class={`chip q-${k}`}>
      <Icon size={14} />
      {label}
    </span>
  )
}

export const LIGHT: Record<Light, { label: string; Icon: (p: P) => JSX.Element }> = {
  vert: { label: 'Feu vert · go', Icon: IconCheck },
  orange: { label: 'Feu orange · prudence', Icon: IconCaution },
  rouge: { label: 'Feu rouge · repos', Icon: IconStop },
  inconnu: { label: 'Pas de bilan', Icon: IconUnknown },
}
