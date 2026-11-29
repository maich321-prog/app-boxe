import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/ui/App'
import { SacTimer } from '../src/ui/SacTimer'
import { createMemoryStore } from '../src/storage/store'
import { defaultProfile } from '../src/storage/db'
import type { FitnessTest, SessionLog } from '../src/domain/types'

vi.mock('../src/ui/audio', () => ({
  unlockAudio: vi.fn(),
  beep: vi.fn(),
  say: vi.fn(),
  keepAwake: vi.fn(async () => () => {}),
}))

const TUE = '2026-12-01'
const log = (date: string): SessionLog => ({ id: date, date, origin: 'solo', durationMin: 30, rpe: 5, pains: [] })
const test = (id: string, date: string, kind: FitnessTest['kind'], value: number): FitnessTest => ({ id, date, kind, value })

beforeEach(() => {
  location.hash = '#/'
  localStorage.clear()
  document.documentElement.className = ''
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Accueil : série et tests', () => {
  it("affiche la série de jours d'affilée et la semaine", async () => {
    // sam 28, dim 29 (repos), lun 30 ; mardi pas encore noté
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), logs: ['2026-11-28', '2026-11-30'].map(log) })
    render(<App store={store} today={TUE} />)
    await screen.findByText(/d'affilée/)
    expect(document.querySelector('.streak-n')?.textContent).toBe('2')
    expect(screen.getByText('lundi : entraîné')).toBeTruthy()
    expect(screen.getByText("mardi : aujourd'hui")).toBeTruthy()
    expect(screen.getByText('dimanche : repos')).toBeTruthy()
  })

  it('sans test : tirets et « Faire un test »', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    const links = await screen.findAllByText('Faire un test')
    expect(links).toHaveLength(2)
    expect(links[0].closest('a')?.getAttribute('href')).toBe('#/test')
  })

  it('dernier résultat et écart avec le précédent', async () => {
    const tests = [
      test('a', '2026-11-02', '1km', 250),
      test('b', '2026-11-29', '1km', 238),
      test('c', '2026-11-02', 'sac', 124),
      test('d', '2026-11-29', 'sac', 142),
    ]
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), tests })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText('3:58')).toBeTruthy()
    expect(screen.getByText('−12 s')).toBeTruthy()
    expect(screen.getByText('142')).toBeTruthy()
    expect(screen.getByText('+18')).toBeTruthy()
  })

  it('pas de 1 km : montre le 3 km ; pas de sac : montre les rounds tenus', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      tests: [test('a', '2026-11-20', '3km', 760), test('b', '2026-11-20', 'rounds', 4)],
    })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText('12:40')).toBeTruthy()
    expect(screen.getByText('3 km')).toBeTruthy()
    expect(screen.getByText('Rounds tenus')).toBeTruthy()
  })

  it('sans bilan : le bilan est la première action (bouton rouge)', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    const bilan = (await screen.findByText(/Faire mon bilan/)).closest('a')!
    expect(bilan.className).toContain('red')
    expect(screen.getByText('Commencer').closest('a')!.className).not.toContain('red')
    expect(screen.getByText('Pas de bilan')).toBeTruthy()
  })
})

describe('Thème', () => {
  it("le bouton de l'accueil passe de Auto à Clair, Sombre puis Auto, et le garde", async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    const btn = await screen.findByLabelText(/Thème : Auto/)
    fireEvent.click(btn)
    expect(localStorage.getItem('app-boxe-theme')).toBe('light')
    expect(document.documentElement.classList.contains('light')).toBe(true)
    fireEvent.click(await screen.findByLabelText(/Thème : Clair/))
    expect(localStorage.getItem('app-boxe-theme')).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    fireEvent.click(await screen.findByLabelText(/Thème : Sombre/))
    expect(localStorage.getItem('app-boxe-theme')).toBe('auto')
  })

  it('Réglages : choix Clair / Sombre / Auto', async () => {
    location.hash = '#/reglages'
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    fireEvent.click(await screen.findByText('Sombre'))
    expect(localStorage.getItem('app-boxe-theme')).toBe('dark')
    await waitFor(() => expect(screen.getByText('Sombre').getAttribute('aria-pressed')).toBe('true'))
    expect(document.documentElement.classList.contains('dark')).toBe(true)
  })
})

describe('Écran des tests', () => {
  function open(seed: FitnessTest[] = []) {
    location.hash = '#/test'
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), tests: seed })
    render(<App store={store} today={TUE} />)
    return store
  }

  it('enregistre un 1 km en m:ss (3.58 accepté)', async () => {
    const store = open()
    await screen.findByText('Nouveau test')
    fireEvent.input(screen.getByLabelText('Temps (minutes:secondes)'), { target: { value: '3.58' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect(await store.listTests()).toHaveLength(1))
    expect((await store.listTests())[0]).toMatchObject({ kind: '1km', value: 238, date: TUE })
  })

  it('5 km au-delà d’une heure en h:mm:ss', async () => {
    const store = open()
    await screen.findByText('Nouveau test')
    fireEvent.click(screen.getByRole('button', { name: '5 km' }))
    fireEvent.input(screen.getByLabelText('Temps (minutes:secondes)'), { target: { value: '1:02:03' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect((await store.listTests())[0]).toMatchObject({ kind: '5km', value: 3723 }))
  })

  it('temps illisible : message, rien enregistré', async () => {
    const store = open()
    await screen.findByText('Nouveau test')
    fireEvent.input(screen.getByLabelText('Temps (minutes:secondes)'), { target: { value: 'vite' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByRole('alert')).toBeTruthy()
    expect(await store.listTests()).toHaveLength(0)
  })

  it('rounds tenus : stepper et consigne', async () => {
    const store = open()
    await screen.findByText('Nouveau test')
    fireEvent.click(screen.getByRole('button', { name: 'Rounds tenus' }))
    expect(screen.getByText(/jusqu'à ce que tu ne tiennes plus le rythme/)).toBeTruthy()
    fireEvent.click(screen.getByLabelText('Rounds tenus : plus'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect((await store.listTests())[0]).toMatchObject({ kind: 'rounds', value: 4 }))
  })

  it('test au sac sans minuteur : 3 séries additionnées', async () => {
    const store = open()
    await screen.findByText('Nouveau test')
    fireEvent.click(screen.getByRole('button', { name: 'Test au sac' }))
    expect(screen.getByText(/filme-toi/)).toBeTruthy()
    fireEvent.click(screen.getByText("J'ai déjà mes chiffres"))
    fireEvent.input(screen.getByLabelText('Coups série 1'), { target: { value: '50' } })
    fireEvent.input(screen.getByLabelText('Coups série 2'), { target: { value: '47' } })
    fireEvent.input(screen.getByLabelText('Coups série 3'), { target: { value: '45' } })
    expect(screen.getByText('142')).toBeTruthy()
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect((await store.listTests())[0]).toMatchObject({ kind: 'sac', value: 142 }))
  })

  it('liste et supprime un résultat après confirmation', async () => {
    const store = open([test('a', '2026-11-02', '1km', 250), test('b', '2026-11-29', '1km', 238)])
    expect(await screen.findByText('−12 s')).toBeTruthy()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(screen.getByLabelText('Supprimer 1 km du 29 nov.'))
    await waitFor(async () => expect((await store.listTests()).map((t) => t.id)).toEqual(['a']))
  })
})

describe('Test au sac : minuteur et compteur du partenaire', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 1, 10))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('compte les appuis par série, −1 annule, et rend les 3 totaux à la fin', async () => {
    const done = vi.fn()
    render(<SacTimer partner onDone={done} onCancel={() => {}} />)
    fireEvent.click(screen.getByText('Démarrer'))
    const tap = () => fireEvent.pointerDown(screen.getByLabelText(/Compter un coup/))
    tap() // préparation : ignoré
    await act(async () => {
      vi.advanceTimersByTime(11_000) // série 1
    })
    tap()
    tap()
    tap()
    fireEvent.click(screen.getByLabelText('Retirer le dernier coup'))
    await act(async () => {
      vi.advanceTimersByTime(30_000) // repos 1 : un coup tardif compte pour la série 1
    })
    tap()
    await act(async () => {
      vi.advanceTimersByTime(30_000) // série 2
    })
    tap()
    await act(async () => {
      vi.advanceTimersByTime(60_000) // série 3
    })
    tap()
    tap()
    await act(async () => {
      vi.advanceTimersByTime(30_000) // fin
    })
    expect(done).toHaveBeenCalledWith([3, 1, 2])
  })

  it('sans partenaire : pas de compteur, onDone(null)', async () => {
    const done = vi.fn()
    render(<SacTimer partner={false} onDone={done} onCancel={() => {}} />)
    expect(screen.queryByLabelText(/Compter un coup/)).toBeNull()
    fireEvent.click(screen.getByText('Démarrer'))
    await act(async () => {
      vi.advanceTimersByTime(170_000)
    })
    expect(done).toHaveBeenCalledWith(null)
  })
})
