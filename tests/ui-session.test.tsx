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

  it('Démarrer puis le temps passe : le compte à rebours baisse ; Arrêter va vers #/noter', async () => {
    render(<Session code="C6_rythme_combat" volumeFactor={1} />)
    const timer = () => screen.getByRole('timer').textContent
    expect(timer()).toBe('03:00')
    fireEvent.click(screen.getByText('Démarrer'))
    await act(async () => {
      vi.advanceTimersByTime(5000)
    })
    expect(timer()).toBe('02:55')
    fireEvent.click(screen.getByText('Arrêter'))
    expect(location.hash).toBe('#/noter?code=C6_rythme_combat&prpe=8')
  })
})
