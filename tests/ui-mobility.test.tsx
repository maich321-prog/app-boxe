import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/ui/App'
import { createMemoryStore } from '../src/storage/store'
import { defaultProfile } from '../src/storage/db'
import type { MorningCheck, Profile, SessionLog } from '../src/domain/types'

vi.mock('../src/ui/audio', () => ({
  unlockAudio: vi.fn(),
  beep: vi.fn(),
  say: vi.fn(),
  keepAwake: vi.fn(async () => () => {}),
}))

const WED = '2026-12-02'
const profile = { ...defaultProfile('2026-11-29'), startDate: '2026-11-30' } as Profile
const check = (o: Partial<MorningCheck> = {}): MorningCheck => ({
  date: WED, sleepH: 8, muscle: 4, energy: 4, mood: 4, sick: false, headSymptoms: false, busyDay: false, pains: [], ...o,
})

beforeEach(() => {
  location.hash = '#/'
  localStorage.clear()
  sessionStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const go = async (hash: string) => {
  await act(async () => {
    location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

describe('Page Mobilité', () => {
  it('onglet Mobilité, version conseillée, liste dans l’ordre, choix de version', async () => {
    const store = createMemoryStore({ profile, checks: [check()] })
    render(<App store={store} today={WED} />)
    await screen.findByText(/Mobilité du matin/)
    expect(screen.getByRole('link', { name: 'Mobilité' }).getAttribute('href')).toBe('#/mobilite')
    await go('#/mobilite')
    await screen.findByText('Routine du jour')
    expect(screen.getByRole('button', { name: 'Quotidienne' }).getAttribute('aria-pressed')).toBe('true')
    const items = [...document.querySelectorAll('.mlist li .t')].map((x) => x.firstChild?.textContent)
    expect(items[0]).toMatch(/cou/)
    expect(items.at(-1)).toMatch(/Squat profond/)
    fireEvent.click(screen.getByRole('button', { name: 'Express' }))
    expect(document.querySelectorAll('.mlist li')).toHaveLength(5)
    expect(screen.getByText(/Conseillée ce matin : Quotidienne/)).toBeTruthy()
    expect(screen.getByText('Commencer').closest('a')?.getAttribute('href')).toBe('#/mobilite/seance?v=express')
    // Sources visibles
    expect(screen.getAllByText('Formation').length).toBe(5)
  })

  it('journée chargée → express conseillée ; premier bilan proposé', async () => {
    const store = createMemoryStore({ profile, checks: [check({ busyDay: true })] })
    location.hash = '#/mobilite'
    render(<App store={store} today={WED} />)
    await screen.findByText('Routine du jour')
    expect(screen.getByRole('button', { name: 'Express' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('Faire mon premier bilan')).toBeTruthy()
  })

  it('routine guidée : cocher, ouvrir la fiche, terminer et enregistrer (douleur, note)', async () => {
    const store = createMemoryStore({ profile, checks: [check()] })
    location.hash = '#/mobilite/seance?v=express'
    render(<App store={store} today={WED} />)
    await screen.findByText('0/5')
    // Fiche complète
    fireEvent.click(document.querySelector('.mtitle')!)
    expect(await screen.findByText(/Vient de la formation \(démonstration à 10:32\)/)).toBeTruthy()
    expect(screen.getByText('Arrête si')).toBeTruthy()
    // Cocher 2 exercices
    fireEvent.click(screen.getByRole('button', { name: 'Rotations contrôlées du cou : à faire' }))
    fireEvent.click(screen.getByRole('button', { name: 'Rotations contrôlées de l’épaule : à faire' }))
    expect(screen.getByText('2/5')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Terminer (2/5)' }))
    await screen.findByText('Comment c’était ?')
    fireEvent.click(screen.getByRole('button', { name: 'Contrôle (1 je compense, 5 isolé) 4' }))
    fireEvent.click(screen.getByRole('button', { name: 'Hanche' }))
    fireEvent.click(screen.getByRole('button', { name: 'Douleur autre' }))
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Précise où tu as mal/)).toBeTruthy()
    fireEvent.input(screen.getByLabelText('Où as-tu mal ?'), { target: { value: 'hanche droite' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/mobilite?ok=1'))
    const logs = await store.listLogs()
    expect(logs).toHaveLength(1)
    const l = logs[0] as SessionLog
    expect(l.templateCode).toBe('MOBX')
    expect(l.rpe).toBe(2)
    expect(l.mob).toMatchObject({ version: 'express', level: 1, total: 5, control: 4, ease: 3, hard: ['cars_hanche'] })
    expect(l.mob?.done).toEqual(['cars_cou', 'cars_epaule'])
    expect(l.pains).toEqual([{ zone: 'autre', score: 0, note: 'hanche droite' }])
  })

  it('après la routine : historique, régularité et accueil cochés ; la série d’entraînement ne bouge pas', async () => {
    const mob: SessionLog = {
      id: 'm1', date: WED, origin: 'solo', templateCode: 'MOBQ', durationMin: 14, rpe: 2, pains: [],
      mob: { version: 'quotidienne', level: 1, done: ['cars_cou'], total: 12, ease: 4, control: 3, note: 'raide le matin' },
    }
    const store = createMemoryStore({ profile, checks: [check()], logs: [mob] })
    location.hash = '#/mobilite'
    render(<App store={store} today={WED} />)
    await screen.findByText('Historique')
    expect(document.querySelector('.streak-n')?.textContent).toBe('1')
    expect(screen.getByText(/1\/12 exercices · libre · contrôle 3\/5 · « raide le matin »/)).toBeTruthy()
    expect(screen.getByText(/faite ce matin/)).toBeTruthy()
    await go('#/')
    const row = await screen.findByTestId('mobilite')
    expect(row.textContent).toMatch(/faite/)
    expect(document.querySelector('.streak-n')?.textContent).toBe('0')
  })

  it('bilan de mobilité : enregistrer puis voir le résumé et les priorités', async () => {
    const store = createMemoryStore({ profile, checks: [check()] })
    location.hash = '#/mobilite/bilan'
    render(<App store={store} today={WED} />)
    await screen.findByText('Mes tests')
    fireEvent.click(screen.getByText('Enregistrer le bilan'))
    expect(await screen.findByText('Remplis au moins un test.')).toBeTruthy()
    fireEvent.input(screen.getByLabelText('Genou au mur gauche'), { target: { value: '7' } })
    fireEvent.input(screen.getByLabelText('Genou au mur droite'), { target: { value: '11,5' } })
    fireEvent.input(screen.getByLabelText('Squat profond'), { target: { value: '2' } })
    fireEvent.click(screen.getByText('Enregistrer le bilan'))
    await waitFor(() => expect(location.hash).toBe('#/mobilite'))
    const [t] = await store.listMobTests()
    expect(t.results).toEqual({ genou_mur: { g: 7, d: 11.5 }, squat: { v: 2 } })
    await screen.findByText('Bilan de mobilité')
    expect(screen.getByText(/Priorités du bilan/).parentElement?.textContent).toMatch(/chevilles/)
    expect(screen.getByText(/écart gauche\/droite de 4.5 cm/)).toBeTruthy()
  })

  it('passer au niveau suivant quand tous les critères sont remplis', async () => {
    const days = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(Date.UTC(2026, 11, 2 - i)).toISOString().slice(0, 10)
      return { id: `m${i}`, date: d, origin: 'solo', templateCode: 'MOBQ', durationMin: 14, rpe: 2, pains: [],
        mob: { version: 'quotidienne', level: 1, done: [], total: 12, ease: 4, control: 5 } } as SessionLog
    })
    const p = { ...profile, mobLevel: 1, mobLevelSince: '2026-11-10' } as Profile
    const store = createMemoryStore({ profile: p, checks: [check()], logs: days, mobTests: [{ id: 't', date: '2026-11-25', results: { squat: { v: 2 } } }] })
    location.hash = '#/mobilite'
    render(<App store={store} today={WED} />)
    fireEvent.click(await screen.findByText('Passer au niveau 2'))
    await waitFor(async () => expect((await store.getProfile())?.mobLevel).toBe(2))
    expect((await store.getProfile())?.mobLevelSince).toBe(WED)
    expect(await screen.findByText(/Revenir au niveau 1/)).toBeTruthy()
  })
})
