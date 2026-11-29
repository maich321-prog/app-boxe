import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/ui/App'
import { createMemoryStore } from '../src/storage/store'
import { defaultProfile } from '../src/storage/db'
import type { MorningCheck, SessionLog } from '../src/domain/types'

const MON = '2026-11-30'
const TUE = '2026-12-01'

function check(o: Partial<MorningCheck> = {}): MorningCheck {
  return { date: TUE, sleepH: 8, muscle: 4, energy: 4, mood: 4, sick: false, headSymptoms: false, busyDay: false, pains: [], ...o }
}
function log(o: Partial<SessionLog> = {}): SessionLog {
  return { id: 'a', date: MON, origin: 'club', durationMin: 90, rpe: 6, pains: [], ...o }
}

beforeEach(() => {
  location.hash = '#/'
  localStorage.clear()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('LogForm', () => {
  it('club 90 min rpe 6 + sparring 3 rounds intensité 2 contact tête : saveLog avec date locale', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    expect((screen.getByLabelText('Durée (minutes)') as HTMLInputElement).value).toBe('90')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    fireEvent.click(screen.getByLabelText('Sparring'))
    fireEvent.click(screen.getByLabelText('Intensité 2'))
    fireEvent.click(screen.getByLabelText('Coups à la tête'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/'))
    const saved = await store.listLogs()
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({
      date: MON,
      origin: 'club',
      durationMin: 90,
      rpe: 6,
      sparring: { rounds: 3, intensity: 2, headContact: true },
    })
    expect(saved[0].id).toBeTruthy()
    expect(saved[0].overrideOfLight).toBeUndefined()
  })

  it('séance solo depuis un modèle : code, plannedRpe, durée préremplie', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?code=T1_garde&prpe=4'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Noter la séance')
    expect((screen.getByLabelText('Durée (minutes)') as HTMLInputElement).value).toBe('42')
    fireEvent.click(screen.getByLabelText('Effort 5'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect(await store.listLogs()).toHaveLength(1))
    expect((await store.listLogs())[0]).toMatchObject({ origin: 'solo', templateCode: 'T1_garde', plannedRpe: 4, rpe: 5, date: TUE })
  })

  it("affiche le repère de l'effort choisi sous l'échelle", async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Noter la séance')
    for (const [n, text] of [[0, 'repos'], [3, 'facile (on parle)'], [7, 'dur'], [9, 'presque max'], [10, 'maximum']] as const) {
      fireEvent.click(screen.getByLabelText(`Effort ${n}`))
      expect(screen.getByLabelText(`Effort ${n}`).getAttribute('aria-pressed')).toBe('true')
      expect(screen.getByText(`${n} · ${text.charAt(0).toUpperCase()}${text.slice(1)}`)).toBeTruthy()
    }
  })

  it('séance dure seul un matin orange : overrideOfLight rempli', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      checks: [check({ energy: 2 })],
    })
    location.hash = '#/noter?code=C2_4x4'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 8'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(async () => expect(await store.listLogs()).toHaveLength(1))
    expect((await store.listLogs())[0].overrideOfLight).toBe('orange')
  })

  it('effort non choisi : message, rien enregistré', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Choisis ton effort/)).toBeTruthy()
    expect(await store.listLogs()).toHaveLength(0)
  })

  it('saveLog qui échoue : erreur visible, pas de navigation', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    store.saveLog = async () => {
      throw new Error('boom')
    }
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Impossible d'enregistrer/)).toBeTruthy()
    expect(location.hash).toBe('#/noter?origin=club')
  })
})

describe('LogForm : double envoi, sparring, club noté en retard', () => {
  const WED = '2026-12-02'
  const THU = '2026-12-03'

  it('un double clic n’enregistre qu’une fois (bouton bloqué)', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    let release!: () => void
    const save = vi.fn(() => new Promise<void>((r) => (release = r)))
    store.saveLog = save
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    const btn = screen.getByText('Enregistrer') as HTMLButtonElement
    fireEvent.click(btn)
    await waitFor(() => expect(btn.disabled).toBe(true))
    fireEvent.click(btn)
    expect(save).toHaveBeenCalledTimes(1)
    release()
    await waitFor(() => expect(location.hash).toBe('#/'))
  })

  it('deux envois dans le même tick : un seul enregistrement', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    const save = vi.fn(() => new Promise<void>(() => {}))
    store.saveLog = save
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    const form = screen.getByText('Enregistrer').closest('form')!
    fireEvent.submit(form)
    fireEvent.submit(form)
    await waitFor(() => expect(save).toHaveBeenCalled())
    expect(save).toHaveBeenCalledTimes(1)
  })

  it('un nouvel essai après un échec réécrit la même séance (même id)', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    const real = store.saveLog
    const ids: string[] = []
    let fails = 1
    store.saveLog = async (l) => {
      ids.push(l.id)
      if (fails-- > 0) throw new Error('boom')
      await real(l)
    }
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    fireEvent.click(screen.getByText('Enregistrer'))
    await screen.findByText(/Impossible d'enregistrer/)
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/'))
    expect(ids).toHaveLength(2)
    expect(ids[0]).toBe(ids[1])
    expect(await store.listLogs()).toHaveLength(1)
  })

  it("sparring sans intensité choisie : message, rien d'enregistré", async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    fireEvent.click(screen.getByLabelText('Sparring'))
    for (const n of [1, 2, 3, 4]) expect(screen.getByLabelText(`Intensité ${n}`).getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText("Choisis l'intensité du sparring.")).toBeTruthy()
    expect(await store.listLogs()).toHaveLength(0)
  })

  it('club noté un jour sans club : date du dernier club, durée recalculée', async () => {
    const p = defaultProfile('2026-11-29')
    p.clubSlots[0] = { weekday: 1, start: '18:00', end: '20:00' } // lundi 120 min
    const store = createMemoryStore({ profile: p })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={THU} />)
    await screen.findByText('Noter la séance')
    const date = screen.getByLabelText('Date') as HTMLInputElement
    const dur = screen.getByLabelText('Durée (minutes)') as HTMLInputElement
    expect(date.value).toBe(WED)
    expect(dur.value).toBe('90')
    fireEvent.input(date, { target: { value: MON } })
    await waitFor(() => expect(dur.value).toBe('120'))
    fireEvent.click(screen.getByText('Seul'))
    await waitFor(() => expect(dur.value).toBe('60'))
    fireEvent.click(screen.getByText('Club'))
    await waitFor(() => expect(dur.value).toBe('120'))
    fireEvent.input(dur, { target: { value: '75' } })
    fireEvent.click(screen.getByText('Seul'))
    expect(dur.value).toBe('75')
  })

  it('un jour de club : la date reste aujourd’hui', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    expect((screen.getByLabelText('Date') as HTMLInputElement).value).toBe(MON)
  })
})

describe('Today : séance du club', () => {
  it('lien « Noter une séance » toujours présent', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={TUE} />)
    const link = await screen.findByText('Noter une séance')
    expect(link.getAttribute('href')).toBe('#/noter')
  })

  it('le bouton mène à #/noter?origin=club', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    render(<App store={store} today={MON} />)
    const link = await screen.findByText('Noter la séance du club')
    expect(link.getAttribute('href')).toBe('#/noter?origin=club')
  })
})

describe('Week', () => {
  it('avant le début : pas de « Prévu » ni « À faire », dénominateur sans ces jours', async () => {
    const store = createMemoryStore({ profile: { ...defaultProfile('2026-11-29'), startDate: '2026-12-02' } })
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Semaine 49')
    // lundi + mardi avant le début ; mercredi→samedi comptent, dimanche = repos
    await waitFor(() => expect(document.querySelector('.week-sum .n')?.textContent?.replace(/s/g, '')).toBe('0/4'))
    const rows = [...document.querySelectorAll('.day')]
    expect(rows[0].classList.contains('before')).toBe(true)
    expect(rows[1].classList.contains('before')).toBe(true)
    expect(rows[0].textContent).toContain('—')
    expect(rows[1].textContent).not.toMatch(/Prévu|À faire|Rien noté/)
    expect(rows[2].textContent).toContain('Prévu')
  })

  it('affiche 7 jours, les rounds à la tête et la phrase de prudence', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      logs: [log({ sparring: { rounds: 3, intensity: 2, headContact: true } })],
    })
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    await screen.findByText('Semaine 49')
    await waitFor(() => expect(screen.getByTestId('head-week').textContent).toBe('3'))
    expect(screen.getByTestId('head-4w').textContent).toBe('0')
    expect(screen.getByText("Aucun seuil sûr n'est connu.")).toBeTruthy()
    for (const d of ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']) {
      expect(screen.getByText(d)).toBeTruthy()
    }
    const row = screen.getAllByText('Club')[0].closest('.day')!
    expect(row.textContent).toContain('90 min')
    expect(within(row as HTMLElement).getByLabelText('Effort 6 sur 10').textContent).toBe('6')
    expect(screen.getByText(/pas encore assez de données/)).toBeTruthy()
  })

  it('compte les 4 semaines précédentes à part', async () => {
    const store = createMemoryStore({
      profile: defaultProfile('2026-11-29'),
      logs: [log({ id: 'old', date: '2026-11-18', sparring: { rounds: 4, intensity: 3, headContact: true } })],
    })
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    await waitFor(() => expect(screen.getByTestId('head-4w').textContent).toBe('4'))
    expect(screen.getByTestId('head-week').textContent).toBe('0')
  })

  it('supprime une séance après confirmation', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), logs: [log()] })
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    fireEvent.click(await screen.findByLabelText(/^Supprimer Club/))
    await waitFor(async () => expect(await store.listLogs()).toHaveLength(0))
    await waitFor(() => expect(screen.queryByLabelText(/^Supprimer Club/)).toBeNull())
  })

  it('ne supprime rien si on refuse la confirmation', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), logs: [log()] })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    fireEvent.click(await screen.findByLabelText(/^Supprimer Club/))
    expect(await store.listLogs()).toHaveLength(1)
  })

  it('suppression qui échoue : erreur visible', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29'), logs: [log()] })
    store.deleteLog = async () => {
      throw new Error('boom')
    }
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    location.hash = '#/semaine'
    render(<App store={store} today={TUE} />)
    fireEvent.click(await screen.findByLabelText(/^Supprimer Club/))
    const alert = await screen.findByRole('alert')
    expect(within(alert).getByText(/Impossible d'enregistrer/)).toBeTruthy()
  })
})

describe('LogForm : douleur autre', () => {
  it('bloque sans note puis enregistre la note', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?origin=club'
    render(<App store={store} today={MON} />)
    await screen.findByText('Noter la séance')
    fireEvent.click(screen.getByLabelText('Effort 6'))
    fireEvent.click(screen.getByText('Douleur autre'))
    fireEvent.click(screen.getByText('Enregistrer'))
    expect(await screen.findByText(/Précise où tu as mal/)).toBeTruthy()
    expect(await store.listLogs()).toHaveLength(0)
    fireEvent.input(screen.getByLabelText('Où as-tu mal ?'), { target: { value: ' dos ' } })
    fireEvent.click(screen.getByText('Enregistrer'))
    await waitFor(() => expect(location.hash).toBe('#/'))
    expect((await store.listLogs())[0].pains).toEqual([{ zone: 'autre', score: 0, note: 'dos' }])
  })
})

describe('LogForm mobilité', () => {
  it('MOB : solo, 10 min, effort 2 préremplis', async () => {
    const store = createMemoryStore({ profile: defaultProfile('2026-11-29') })
    location.hash = '#/noter?code=MOB3&prpe=2'
    const spy = vi.spyOn(store, 'saveLog')
    render(<App store={store} today={TUE} />)
    fireEvent.submit((await screen.findByRole('button', { name: /enregistrer/i })).closest('form')!)
    await waitFor(() => expect(spy).toHaveBeenCalled())
    expect(spy.mock.calls[0][0]).toMatchObject({ origin: 'solo', durationMin: 10, rpe: 2, templateCode: 'MOB3' })
  })
})
