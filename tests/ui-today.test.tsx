import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { App } from '../src/ui/App'
import { createMemoryStore } from '../src/storage/store'
import { defaultProfile } from '../src/storage/db'
import type { MorningCheck } from '../src/domain/types'

const TUE = '2026-12-01'

function check(o: Partial<MorningCheck> = {}): MorningCheck {
  return { date: TUE, sleepH: 8, muscle: 4, energy: 4, mood: 4, sick: false, headSymptoms: false, busyDay: false, pains: [], ...o }
}

beforeEach(() => {
  location.hash = '#/'
  localStorage.clear()
})
afterEach(cleanup)

describe('Today', () => {
  it('sans bilan : bouton "Faire mon bilan"', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/Faire mon bilan/)).toBeTruthy()
  })

  it('avec un bilan vert : 2 options "Commencer"', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check()] })
    render(<App store={store} today={TUE} />)
    await waitFor(() => expect(screen.getAllByText('Commencer')).toHaveLength(2))
    expect(screen.queryByText(/Faire mon bilan/)).toBeNull()
    expect(screen.getByText('vert')).toBeTruthy()
  })

  it('avec un bilan rouge : feu rouge et raison', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      checks: [check({ sick: true })],
    })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText('rouge')).toBeTruthy()
    expect(screen.getByText(/Tu es malade/)).toBeTruthy()
  })

  it('premier lancement : crée le profil par défaut', async () => {
    const store = createMemoryStore()
    render(<App store={store} today={TUE} />)
    await screen.findByText(/Faire mon bilan/)
    expect((await store.getProfile())?.weightPlanStart).toBe(TUE)
  })

  it('rappel de sauvegarde si jamais faite', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/Pense à faire une sauvegarde/)).toBeTruthy()
  })
})

describe('MorningForm', () => {
  it('enregistre le bilan puis revient à Aujourd\'hui', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    fireEvent.click(await screen.findByText(/Faire mon bilan/))
    await screen.findByText('Bilan du matin')
    fireEvent.click(screen.getByLabelText('Énergie 2'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect(await store.listChecks()).toHaveLength(1))
    expect((await store.listChecks())[0].energy).toBe(2)
    await waitFor(() => expect(location.hash).toBe('#/'))
  })
})

describe('Settings', () => {
  it('ajoute un événement médical', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/reglages'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Réglages')
    fireEvent.change(screen.getByLabelText("Type d'événement"), { target: { value: 'ko' } })
    fireEvent.change(screen.getByLabelText("Date de l'événement"), { target: { value: TUE } })
    fireEvent.click(screen.getByText("Ajouter l'événement"))
    await waitFor(async () => expect(await store.listEvents()).toHaveLength(1))
    expect((await store.listEvents())[0].type).toBe('ko')
  })
})
