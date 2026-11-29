import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/ui/App'
import { createMemoryStore } from '../src/storage/store'
import { defaultProfile } from '../src/storage/db'
import { lastBackupDate } from '../src/storage/backup'
import type { MedicalEvent } from '../src/domain/types'

const TUE = '2026-12-01'
const DELETE_CONFIRM = 'Supprimer cet événement ? À utiliser seulement pour corriger une erreur.'
const IMPORT_CONFIRM =
  "Remplacer toutes tes données actuelles par ce fichier ? Ce qui n'est pas dans ce fichier sera perdu."

beforeEach(() => {
  location.hash = '#/reglages'
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  delete (navigator as { share?: unknown }).share
  delete (navigator as { canShare?: unknown }).canShare
})

function renderSettings(seed: Parameters<typeof createMemoryStore>[0] = {}) {
  const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), ...seed })
  render(<App store={store} today={TUE} />)
  return store
}

describe('Réglages : événements médicaux', () => {
  const ko: MedicalEvent = { id: 'k', date: '2026-11-20', type: 'ko' }
  const injury: MedicalEvent = { id: 'b', date: '2026-11-25', type: 'blessure' }

  it('liste les événements avec leur date', async () => {
    renderSettings({ events: [ko] })
    expect(await screen.findByText(/KO · 20\/11\/2026/)).toBeTruthy()
  })

  it('supprime un événement après confirmation', async () => {
    const store = renderSettings({ events: [ko] })
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    fireEvent.click(await screen.findByText('Supprimer'))
    expect(confirm).toHaveBeenCalledWith(DELETE_CONFIRM)
    await waitFor(async () => expect(await store.listEvents()).toEqual([]))
    await waitFor(() => expect(screen.queryByText(/KO · 20\/11\/2026/)).toBeNull())
  })

  it('ne supprime rien si on refuse', async () => {
    const store = renderSettings({ events: [ko] })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    fireEvent.click(await screen.findByText('Supprimer'))
    expect(await store.listEvents()).toHaveLength(1)
  })

  it("blessure : « Le médecin a donné son accord » lève l'événement", async () => {
    const store = renderSettings({ events: [ko, injury] })
    expect(screen.queryAllByText('Le médecin a donné son accord')).toHaveLength(0)
    fireEvent.click(await screen.findByText('Le médecin a donné son accord'))
    await waitFor(async () =>
      expect((await store.listEvents()).find((e) => e.id === 'b')?.clearedByDoctor).toBe(true),
    )
    await waitFor(() => expect(screen.queryByText('Le médecin a donné son accord')).toBeNull())
  })

  it("l'événement ajouté apparaît dans la liste", async () => {
    renderSettings()
    await screen.findByText('Réglages')
    fireEvent.change(screen.getByLabelText("Type d'événement"), { target: { value: 'abandon' } })
    fireEvent.click(screen.getByText("Ajouter l'événement"))
    expect(await screen.findByText(/Abandon · 01\/12\/2026/)).toBeTruthy()
  })

  it("« Ajouter l'événement » est bloqué pendant l'enregistrement (pas de doublon)", async () => {
    const store = renderSettings()
    let release!: () => void
    const save = vi.fn(() => new Promise<void>((r) => (release = r)))
    store.saveEvent = save
    await screen.findByText('Réglages')
    const btn = screen.getByText("Ajouter l'événement") as HTMLButtonElement
    fireEvent.click(btn)
    await waitFor(() => expect(btn.disabled).toBe(true))
    fireEvent.click(btn)
    expect(save).toHaveBeenCalledTimes(1)
    release()
    await waitFor(() => expect(btn.disabled).toBe(false))
  })
})

describe('Réglages : import', () => {
  const file = (text: string) => new File([text], 'sauvegarde.json', { type: 'application/json' })

  it('demande confirmation et ne remplace rien si on refuse', async () => {
    const store = renderSettings({ logs: [{ id: 'x', date: TUE, origin: 'club', durationMin: 90, rpe: 6, pains: [] }] })
    const json = await createMemoryStore().exportBackup()
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
    const imp = vi.spyOn(store, 'importBackup')
    await screen.findByText('Réglages')
    fireEvent.change(screen.getByLabelText('Importer une sauvegarde'), { target: { files: [file(json)] } })
    await waitFor(() => expect(confirm).toHaveBeenCalledWith(IMPORT_CONFIRM))
    expect(imp).not.toHaveBeenCalled()
    expect(await store.listLogs()).toHaveLength(1)
  })

  it('importe après confirmation', async () => {
    const store = renderSettings({ logs: [{ id: 'x', date: TUE, origin: 'club', durationMin: 90, rpe: 6, pains: [] }] })
    const json = await createMemoryStore().exportBackup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    await screen.findByText('Réglages')
    fireEvent.change(screen.getByLabelText('Importer une sauvegarde'), { target: { files: [file(json)] } })
    expect(await screen.findByText(/Sauvegarde importée/)).toBeTruthy()
    expect(await store.listLogs()).toEqual([])
  })
})

describe('Réglages : export', () => {
  function stubDownload() {
    const create = vi.fn(() => 'blob:x')
    const revoke = vi.fn()
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    return { create, revoke, click }
  }

  it('sans partage : téléchargement, URL gardée 60 s, date enregistrée', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    try {
      const { revoke, click } = stubDownload()
      renderSettings()
      await screen.findByText('Réglages')
      fireEvent.click(screen.getByText('Exporter mes données'))
      await waitFor(() => expect(click).toHaveBeenCalled())
      expect(revoke).not.toHaveBeenCalled()
      vi.advanceTimersByTime(60000)
      expect(revoke).toHaveBeenCalledWith('blob:x')
      expect(lastBackupDate()).toBe(TUE)
    } finally {
      vi.useRealTimers()
    }
  })

  it('avec partage (iPhone) : partage un fichier JSON, date enregistrée', async () => {
    const { click } = stubDownload()
    const share = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    renderSettings()
    await screen.findByText('Réglages')
    fireEvent.click(screen.getByText('Exporter mes données'))
    await waitFor(() => expect(share).toHaveBeenCalled())
    const f = share.mock.calls[0][0].files[0] as File
    expect(f.name).toBe(`app-boxe-sauvegarde-${TUE}.json`)
    expect(f.type).toBe('application/json')
    expect(click).not.toHaveBeenCalled()
    await waitFor(() => expect(lastBackupDate()).toBe(TUE))
  })

  it('partage refusé (NotAllowedError) : téléchargement à la place, date enregistrée', async () => {
    const { click } = stubDownload()
    const share = vi.fn().mockRejectedValue(new DOMException('geste perdu', 'NotAllowedError'))
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    renderSettings()
    await screen.findByText('Réglages')
    fireEvent.click(screen.getByText('Exporter mes données'))
    await waitFor(() => expect(click).toHaveBeenCalled())
    expect(share).toHaveBeenCalled()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(await screen.findByText('Sauvegarde téléchargée.')).toBeTruthy()
    expect(lastBackupDate()).toBe(TUE)
  })

  it('partage annulé : pas d’erreur, pas de date', async () => {
    stubDownload()
    const share = vi.fn().mockRejectedValue(new DOMException('annulé', 'AbortError'))
    Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true })
    Object.defineProperty(navigator, 'share', { value: share, configurable: true })
    renderSettings()
    await screen.findByText('Réglages')
    fireEvent.click(screen.getByText('Exporter mes données'))
    await waitFor(() => expect(share).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(lastBackupDate()).toBeNull()
  })

  it('données invalides : export refusé avec un message', async () => {
    const { click } = stubDownload()
    const bad = { ...defaultProfile('2026-11-29'), clubSlots: [{ weekday: 1 as const, start: '', end: '19:30' }] }
    renderSettings({ profile: bad })
    await screen.findByText('Réglages')
    fireEvent.click(screen.getByText('Exporter mes données'))
    expect(await screen.findByText(/Export impossible/)).toBeTruthy()
    expect(click).not.toHaveBeenCalled()
    expect(lastBackupDate()).toBeNull()
  })
})

describe('Réglages : heures du club', () => {
  it('refuse une heure vide', async () => {
    const store = renderSettings()
    await screen.findByText('Réglages')
    fireEvent.input(screen.getByLabelText('Début lundi'), { target: { value: '' } })
    fireEvent.click(screen.getByText('Enregistrer les réglages'))
    expect(await screen.findByText(/Heures du club invalides pour lundi/)).toBeTruthy()
    expect((await store.getProfile())?.clubSlots[0].start).toBe('18:00')
  })

  it('refuse une fin avant le début', async () => {
    const store = renderSettings()
    await screen.findByText('Réglages')
    fireEvent.input(screen.getByLabelText('Fin lundi'), { target: { value: '17:00' } })
    fireEvent.click(screen.getByText('Enregistrer les réglages'))
    expect(await screen.findByText(/Heures du club invalides pour lundi/)).toBeTruthy()
    expect((await store.getProfile())?.clubSlots[0].end).toBe('19:30')
  })
})

describe('Réglages : format de combat', () => {
  it('champs marqués (bientôt) et désactivés', async () => {
    renderSettings()
    await screen.findByText('Réglages')
    for (const label of ['Rounds (bientôt)', "Durée d'un round (secondes) (bientôt)", 'Repos entre rounds (secondes) (bientôt)']) {
      expect((screen.getByLabelText(label) as HTMLInputElement).disabled).toBe(true)
    }
  })
})
