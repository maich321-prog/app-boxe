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
