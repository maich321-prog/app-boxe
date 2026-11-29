import { act, cleanup, fireEvent, render, screen } from '@testing-library/preact'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Session } from '../src/ui/Session'

vi.mock('../src/ui/audio', () => ({
  unlockAudio: vi.fn(),
  beep: vi.fn(),
  say: vi.fn(),
  keepAwake: vi.fn(async () => () => {}),
}))

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 11, 1, 10))
  sessionStorage.clear()
  location.hash = '#/'
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Session', () => {
  it('code inconnu : message français et lien de retour', () => {
    render(<Session code="nope" volumeFactor={1} />)
    expect(screen.getByText(/n'existe pas/)).toBeTruthy()
    expect(screen.getByText(/Retour/)).toBeTruthy()
  })

  it('Démarrer puis le temps passe : le compte à rebours baisse ; Quitter va vers #/noter', async () => {
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    const timer = () => screen.getByRole('timer').textContent
    expect(timer()).toBe('03:00')
    fireEvent.click(screen.getByText('Démarrer'))
    await act(async () => {
      vi.advanceTimersByTime(5000)
    })
    expect(timer()).toBe('02:55')
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false)
    fireEvent.click(screen.getByText('Quitter'))
    expect(confirm).toHaveBeenCalledWith('Arrêter la séance ?')
    expect(location.hash).toBe('#/')
    confirm.mockReturnValueOnce(true)
    fireEvent.click(screen.getByText('Quitter'))
    expect(location.hash).toBe('#/noter?code=C6_rythme_combat&prpe=8')
  })

  const save = (o: object) =>
    sessionStorage.setItem('seance:C6_rythme_combat', JSON.stringify({ startedAt: null, pausedTotal: 0, pausedAt: null, vf: 1, savedAt: Date.now(), ...o }))

  it('état sauvegardé périmé : séance neuve au premier segment, sans redirection', () => {
    save({ startedAt: Date.now() - 5 * 3600 * 1000, savedAt: Date.now() - 5 * 3600 * 1000 })
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    expect(screen.getByText('Démarrer')).toBeTruthy()
    expect(screen.getByRole('timer').textContent).toBe('03:00')
    expect(location.hash).toBe('#/')
  })

  it('état sauvegardé avec un autre vf : ignoré', () => {
    save({ startedAt: Date.now() - 20_000, vf: 0.7 })
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    expect(screen.getByText('Démarrer')).toBeTruthy()
  })

  it('état sauvegardé récent : reprend', () => {
    save({ startedAt: Date.now() - 20_000 })
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    expect(screen.queryByText('Démarrer')).toBeNull()
    expect(screen.getByRole('timer').textContent).toBe('02:40')
  })

  it('aperçu : prochain round du même exercice', async () => {
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    expect(screen.getByText('Ensuite')).toBeTruthy()
    expect(screen.getByText('Corde à sauter · round 2/3')).toBeTruthy()
  })
})
