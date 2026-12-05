import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

  it('avec un bilan vert : « Commencer » pour l’option A, lien « Autre choix » pour l’option B', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check()] })
    render(<App store={store} today={TUE} />)
    const go = (await screen.findByText('Commencer')).closest('a')!
    expect(go.getAttribute('href')).toMatch(/^#\/seance\/\w+\?vf=[\d.]+$/)
    expect(go.className).toContain('red')
    const alt = screen.getByText(/Autre choix/).querySelector('a')!
    expect(alt.getAttribute('href')).toMatch(/^#\/seance\/\w+\?vf=[\d.]+$/)
    expect(alt.getAttribute('href')).not.toBe(go.getAttribute('href'))
    expect(screen.queryByText(/Faire mon bilan/)).toBeNull()
    expect(screen.getByText('En forme')).toBeTruthy()
  })

  it('avec un bilan rouge : feu rouge et raison', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      checks: [check({ sick: true })],
    })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/^Repos · Tu es malade$/)).toBeTruthy()
    expect(screen.getByText("Tu es malade : on ne s'entraîne pas.")).toBeTruthy()
  })

  it('premier lancement : crée le profil par défaut', async () => {
    const store = createMemoryStore()
    render(<App store={store} today={TUE} />)
    await screen.findByText(/Ton entraînement commence/)
    const p = await store.getProfile()
    expect(p?.weightPlanStart).toBe(TUE)
    expect(p?.startDate).toBe('2026-12-02')
  })

  it('migration : profil sans startDate → demain, enregistré', async () => {
    const { startDate: _s, ...old } = defaultProfile('2026-11-29')
    const store = createMemoryStore({ profile: old })
    render(<App store={store} today={TUE} />)
    await screen.findByText("Ton entraînement commence mercredi 02/12.")
    expect((await store.getProfile())?.startDate).toBe('2026-12-02')
  })

  it("avant le début : message, aperçu « Demain », ni Commencer ni bilan, série à 0", async () => {
    const store = createMemoryStore({ profile: { ...defaultProfile('2026-11-29'), startDate: '2026-12-02' } })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText('Ton entraînement commence mercredi 02/12.')).toBeTruthy()
    expect(screen.getByText('Demain')).toBeTruthy()
    expect(screen.queryByText('Commencer')).toBeNull()
    expect(screen.queryByText(/Faire mon bilan/)).toBeNull()
    expect(document.querySelector('.streak-n')?.textContent).toBe('0')
    const ticks = document.querySelectorAll('.ticks li')
    expect([...ticks].slice(0, 2).every((li) => li.classList.contains('before'))).toBe(true)
    expect([...ticks].slice(0, 6).some((li) => li.classList.contains('rest'))).toBe(false)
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
    await waitFor(() => expect((screen.getByText('Enregistrer') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByLabelText('Énergie 2'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect(await store.listChecks()).toHaveLength(1))
    expect((await store.listChecks())[0].energy).toBe(2)
    await waitFor(() => expect(location.hash).toBe('#/'))
  })
})

describe('Today : bilan déjà fait, verrous, club', () => {
  const MON = '2026-11-30'

  it('bilan déjà fait : lien « Modifier mon bilan »', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check()] })
    render(<App store={store} today={TUE} />)
    const link = await screen.findByText('Modifier mon bilan')
    expect(link.getAttribute('href')).toBe('#/bilan')
  })

  it('verrou : dates jj/mm/aaaa et dernier jour bloqué inclus', async () => {
    const events = [{ id: 'k', date: '2026-11-20', type: 'ko' as const }]
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check()], events })
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/depuis le 20\/11\/2026.*\(jusqu'au 19\/12\/2026 inclus\)/)).toBeTruthy()
  })

  it('verrou de boxe ou d’opposition : pas de sparring au club', async () => {
    const events = [{ id: 'k', date: '2026-11-20', type: 'ko' as const }]
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), events })
    render(<App store={store} today={MON} />)
    expect(await screen.findByText('Pas de sparring ni de combat au club')).toBeTruthy()
  })

  it('sans verrou : pas de mention au club', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={MON} />)
    await screen.findByText("Club aujourd'hui")
    expect(screen.queryByText('Pas de sparring ni de combat au club')).toBeNull()
  })
})

describe('MorningForm : chargement', () => {
  it('Enregistrer bloqué tant que le bilan existant n’est pas chargé', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check({ energy: 5, muscle: 2 })] })
    const real = store.listChecks
    let release!: () => void
    store.listChecks = () => new Promise((r) => (release = () => r(real())))
    location.hash = '#/bilan'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Bilan du matin')
    const btn = screen.getByText('Enregistrer') as HTMLButtonElement
    expect(btn.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText('Énergie 2')) // touché avant la fin du chargement
    release()
    await waitFor(() => expect(btn.disabled).toBe(false))
    expect(screen.getByLabelText('Énergie 2').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Muscles 2').getAttribute('aria-pressed')).toBe('true')
  })

  it('chargement impossible : erreur et Enregistrer reste bloqué', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    store.listChecks = async () => {
      throw new Error('boom')
    }
    location.hash = '#/bilan'
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/Impossible de lire tes données/)).toBeTruthy()
    expect((screen.getByText('Enregistrer') as HTMLButtonElement).disabled).toBe(true)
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

describe('erreurs de stockage', () => {
  it('saveCheck qui échoue : erreur visible, pas de navigation', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    store.saveCheck = async () => {
      throw new Error('boom')
    }
    location.hash = '#/bilan'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Bilan du matin')
    await waitFor(() => expect((screen.getByText('Enregistrer') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Impossible d'enregistrer/)).toBeTruthy()
    expect(location.hash).toBe('#/bilan')
  })

  it('lecture impossible : erreur visible au lieu de Chargement', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    store.listChecks = async () => {
      throw new Error('boom')
    }
    render(<App store={store} today={TUE} />)
    expect(await screen.findByText(/Impossible de lire tes données/)).toBeTruthy()
  })

  it("ajout d'événement qui échoue : pas de message de succès", async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    store.saveEvent = async () => {
      throw new Error('boom')
    }
    location.hash = '#/reglages'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Réglages')
    fireEvent.click(screen.getByText("Ajouter l'événement"))
    expect(await screen.findByText(/Impossible d'enregistrer/)).toBeTruthy()
    expect(screen.queryByText('Événement ajouté.')).toBeNull()
  })
})

describe('Settings : nombres décimaux', () => {
  it('permet de taper 58.5 et 0.5', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/reglages'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Réglages')
    const start = screen.getByLabelText('Poids de départ (kg)') as HTMLInputElement
    const gain = screen.getByLabelText('Prise par semaine (kg)') as HTMLInputElement
    fireEvent.input(start, { target: { value: '' } })
    expect(start.value).toBe('')
    fireEvent.input(start, { target: { value: '58.' } })
    expect(start.value).toBe('58.')
    fireEvent.input(start, { target: { value: '58.5' } })
    fireEvent.input(gain, { target: { value: '0.' } })
    expect(gain.value).toBe('0.')
    fireEvent.input(gain, { target: { value: '0.5' } })
    fireEvent.click(screen.getByText('Enregistrer les réglages'))
    await screen.findByText('Réglages enregistrés.')
    const saved = await store.getProfile()
    expect(saved?.startWeightKg).toBe(58.5)
    expect(saved?.gainKgPerWeek).toBe(0.5)
  })

  it('refuse un nombre invalide', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/reglages'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Réglages')
    fireEvent.input(screen.getByLabelText('Poids visé (kg)'), { target: { value: 'abc' } })
    fireEvent.click(screen.getByText('Enregistrer les réglages'))
    expect(await screen.findByText(/doit être un nombre/)).toBeTruthy()
    expect((await store.getProfile())?.targetWeightKg).toBe(60)
  })
})

describe('MorningForm : douleurs', () => {
  it('conserve toutes les douleurs au rechargement et à la sauvegarde', async () => {
    const pains = [
      { zone: 'epaule' as const, score: 3 },
      { zone: 'main' as const, score: 2 },
    ]
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      checks: [check({ pains })],
    })
    location.hash = '#/bilan'
    render(<App store={store} today={TUE} />)
    await waitFor(() => expect(screen.getByText('Douleur épaule').getAttribute('aria-pressed')).toBe('true'))
    expect(screen.getByText('Douleur main').getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByLabelText('Douleur épaule 3').getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/'))
    expect((await store.listChecks())[0].pains).toEqual(pains)
  })
})

describe('Today : doublons et nouveau jour', () => {
  it("n'affiche le blocage épaule qu'une fois", async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), checks: [check()] })
    render(<App store={store} today={TUE} />)
    await screen.findByText('En forme')
    expect(screen.getAllByText(/Restriction d'épaule/)).toHaveLength(1)
  })

  it("rafraîchit le jour quand l'app redevient visible", async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      vi.setSystemTime(new Date(2026, 11, 1, 10))
      const p = { ...defaultProfile('2026-11-29'), startWeightKg: 50, targetWeightKg: 60, gainKgPerWeek: 7 }
      const store = createMemoryStore({ profile: p })
      render(<App store={store} />)
      expect(await screen.findByText(/Poids prévu : 52\.0 kg/)).toBeTruthy()
      vi.setSystemTime(new Date(2026, 11, 2, 10))
      document.dispatchEvent(new Event('visibilitychange'))
      expect(await screen.findByText(/Poids prévu : 53\.0 kg/)).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('Douleur autre : note', () => {
  it('bilan : bloque sans note, enregistre la note nettoyée', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/bilan'
    render(<App store={store} today={TUE} />)
    await waitFor(() => expect((screen.getByText('Enregistrer') as HTMLButtonElement).disabled).toBe(false))
    fireEvent.click(screen.getByText('Douleur autre'))
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Précise où tu as mal/)).toBeTruthy()
    expect(await store.listChecks()).toHaveLength(0)
    fireEvent.input(screen.getByLabelText('Où as-tu mal ?'), { target: { value: '   ' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await store.listChecks()).toHaveLength(0)
    fireEvent.input(screen.getByLabelText('Où as-tu mal ?'), { target: { value: '  genou  ' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/'))
    expect((await store.listChecks())[0].pains).toEqual([{ zone: 'autre', score: 0, note: 'genou' }])
  })
})

describe('Mobilité du matin (Accueil)', () => {
  it('une rangée vers la page Mobilité avec la version conseillée, puis cochée une fois la routine notée', async () => {
    const profile = { ...defaultProfile('2026-11-29'), startDate: '2026-12-01' }
    const store = createMemoryStore({ profile, checks: [check()] })
    const { unmount } = render(<App store={store} today={TUE} />)
    const row = (await screen.findByTestId('mobilite')) as HTMLAnchorElement
    expect(row.getAttribute('href')).toBe('#/mobilite')
    expect(row.textContent).toMatch(/Quotidienne conseillée/)
    expect(row.textContent).toMatch(/\d+ min/)
    expect(screen.getByText('Commencer')).toBeTruthy()
    unmount()
    const done = createMemoryStore({
      profile,
      checks: [check()],
      logs: [{ id: 'm', date: TUE, origin: 'solo', templateCode: 'MOB1', durationMin: 10, rpe: 2, pains: [] }],
    })
    render(<App store={done} today={TUE} />)
    const row2 = await screen.findByTestId('mobilite')
    expect(row2.getAttribute('href')).toBe('#/mobilite')
    expect(row2.textContent).toMatch(/faite/)
  })
})
