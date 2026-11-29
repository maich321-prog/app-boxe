// Petites icônes dessinées à la main, en trait fin, couleur du texte (currentColor).
import type { ComponentChildren } from 'preact'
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
      stroke-width="1.6"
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

/** Flèche longue et fine du bouton Commencer. */
export const IconArrow = ({ size = 28 }: P) => (
  <svg class="icon" width={size} height={(size * 16) / 28} viewBox="0 0 28 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">
    <path d="M1 8h25M19.5 1.5L26 8l-6.5 6.5" />
  </svg>
)
/** Disque à moitié plein : le thème. */
export const IconTheme = ({ size = 16 }: P) => (
  <svg class="icon" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
    <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.5" />
    <path d="M8 1.4a6.6 6.6 0 0 0 0 13.2z" fill="currentColor" />
  </svg>
)
export const IconMinus = (p: P) => <Svg {...p}><path d="M6 12h12" /></Svg>
export const IconPlus = (p: P) => <Svg {...p}><path d="M6 12h12M12 6v12" /></Svg>
export const IconClose = (p: P) => <Svg {...p}><path d="M7 7l10 10M17 7L7 17" /></Svg>
export const IconChevron = (p: P) => <Svg {...p}><path d="M9 5l7 7-7 7" /></Svg>
export const IconCheck = (p: P) => <Svg {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>
export const IconSound = (p: P) => <Svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></Svg>
export const IconMute = (p: P) => <Svg {...p}><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></Svg>

export const QUALITY_LABEL: Record<SessionTemplate['quality'], string> = {
  technique: 'technique',
  cardio_dur: 'cardio',
  cardio_facile: 'cardio facile',
  force: 'force',
  mobilite: 'mobilité',
  mental: 'mental',
  recup: 'récup',
}
