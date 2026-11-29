// Thème Clair / Sombre / Auto. Le choix est gardé dans localStorage ; index.html l'applique avant le premier affichage.
import { useEffect, useState } from 'preact/hooks'

export type ThemePref = 'light' | 'dark' | 'auto'
export const THEME_KEY = 'app-boxe-theme'
export const THEME_BG = { light: '#f4f1ec', dark: '#0e0e0f' } as const
export const THEME_LABEL: Record<ThemePref, string> = { light: 'Clair', dark: 'Sombre', auto: 'Auto' }
const NEXT: Record<ThemePref, ThemePref> = { light: 'dark', dark: 'auto', auto: 'light' }

const listeners = new Set<(p: ThemePref) => void>()

export function getThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY)
    if (v === 'light' || v === 'dark' || v === 'auto') return v
  } catch {
    /* stockage indisponible */
  }
  return 'auto'
}

function systemDark(): boolean {
  try {
    return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches
  } catch {
    return false
  }
}

export function resolveTheme(p: ThemePref): 'light' | 'dark' {
  return p === 'auto' ? (systemDark() ? 'dark' : 'light') : p
}

export function applyTheme(p: ThemePref): void {
  const t = resolveTheme(p)
  const root = document.documentElement
  root.classList.remove('light', 'dark')
  root.classList.add(t)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_BG[t])
}

export function setThemePref(p: ThemePref): void {
  try {
    localStorage.setItem(THEME_KEY, p)
  } catch {
    /* le thème s'applique quand même pour cette visite */
  }
  applyTheme(p)
  listeners.forEach((f) => f(p))
}

export const nextTheme = (p: ThemePref): ThemePref => NEXT[p]

/** Choix courant, partagé entre l'accueil et les réglages ; suit le système en mode Auto. */
export function useTheme(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState(getThemePref)
  useEffect(() => {
    listeners.add(setPref)
    setPref(getThemePref()) // un changement fait avant l'abonnement
    return () => {
      listeners.delete(setPref)
    }
  }, [])
  useEffect(() => {
    if (pref !== 'auto' || typeof matchMedia !== 'function') return
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => applyTheme('auto')
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [pref])
  const choose = (p: ThemePref) => {
    setPref(p)
    setThemePref(p)
  }
  return [pref, choose]
}
