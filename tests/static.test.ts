import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import main from '../src/main.tsx?raw'

// Vitest vide les imports CSS (même ?raw) : on lit le fichier directement (vitest tourne à la racine du dépôt).
const fsModule = 'node:fs'
const { readFileSync } = (await import(/* @vite-ignore */ fsModule)) as {
  readFileSync: (p: string, enc: 'utf8') => string
}
const css = readFileSync('src/ui/style.css', 'utf8')
const rule = (sel: string) => css.split(/\r?\n/).find((l) => l.startsWith(`${sel} {`)) ?? ''

describe('iPhone : zones sûres (encoche, barre du bas)', () => {
  it('viewport-fit=cover dans index.html', () => {
    expect(html).toContain('content="width=device-width, initial-scale=1, viewport-fit=cover"')
  })

  it('.app et .tabbar tiennent compte des safe-area-inset', () => {
    for (const side of ['top', 'right', 'bottom', 'left']) expect(rule('.app')).toContain(`env(safe-area-inset-${side})`)
    expect(rule('.app')).toContain('96px')
    expect(rule('.tabbar')).toContain('padding-bottom: env(safe-area-inset-bottom)')
  })
})

describe('stockage persistant', () => {
  it('main.tsx demande navigator.storage.persist()', () => {
    expect(main).toMatch(/navigator\.storage\?\.persist\?\.\(\)/)
  })
})

describe('iPhone : pas de glissement horizontal', () => {
  it('html/body bloquent le débordement horizontal', () => {
    const r = css.split(/\r?\n/).find((l) => l.startsWith('html, body {')) ?? ''
    expect(r).toContain('overflow-x: hidden')
    expect(r).toContain('overscroll-behavior-x: none')
    expect(css).toContain('-webkit-text-size-adjust: 100%')
  })

  it('le toucher ne peut pas faire glisser la page de côté (zoom gardé)', () => {
    const r = css.split(/\r?\n/).find((l) => l.startsWith('html, body {')) ?? ''
    expect(r).toContain('touch-action: pan-y pinch-zoom')
  })

  it('la valeur des champs heure/date iOS ne force pas de largeur minimale', () => {
    expect(css).toMatch(/::-webkit-date-and-time-value \{[^}]*min-width: 0/)
  })

  it('.app est bornée et coupe le débordement', () => {
    expect(rule('.app')).toContain('overflow-x: clip')
    expect(rule('.app')).toContain('max-width: 480px')
  })

  it('champs bornés, heures/dates sans apparence native, créneaux en grille', () => {
    expect(rule('input, select, textarea')).toMatch(/box-sizing: border-box.*min-width: 0.*max-width: 100%/)
    expect(rule("input[type='time'], input[type='date']")).toContain('-webkit-appearance: none')
    expect(rule('.slots')).toContain('grid-template-columns: 1fr minmax(0, 7rem) minmax(0, 7rem)')
    expect(rule('.tabbar')).toMatch(/width: 100%.*max-width: 480px.*margin: 0 auto/)
    // Le grand compte à rebours suit la largeur de l'écran (jamais plus large que lui).
    expect(rule('.countdown')).toContain('clamp(5.5rem, 38vw, 9.5rem)')
  })
})
