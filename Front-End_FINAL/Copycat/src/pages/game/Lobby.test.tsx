import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Lobby from './Lobby'
import { fakeGame, gameState, page, withGame } from '../../test/utils'

describe('Lobby', () => {
  it('shows the room code and players, and no Start button for players', () => {
    const state = gameState()
    page(withGame(fakeGame({ state }), <Lobby state={state} />))
    expect(screen.getByText('ABCD')).toBeInTheDocument()
    expect(screen.getByText('Ann')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start Game' })).not.toBeInTheDocument()
  })

  it("shows the host the server's error when starting fails", async () => {
    const state = gameState({ you: { playerId: 'h', isHost: true } })
    const act = vi.fn(async () => ({ ok: false as const, error: 'Need at least 3 players' }))
    page(withGame(fakeGame({ state, act }), <Lobby state={state} />))
    await userEvent.click(screen.getByRole('button', { name: 'Start Game' }))
    expect(act).toHaveBeenCalledWith('startGame')
    expect(await screen.findByText('Need at least 3 players')).toBeInTheDocument()
  })
})

describe('Lobby QR code', () => {
  it('shows a QR code that opens the join page with the code filled in', () => {
    const state = gameState()
    page(withGame(fakeGame({ state }), <Lobby state={state} />))
    const qr = screen.getByRole('img', { name: 'QR code to join room ABCD' })
    expect(qr).toBeInTheDocument()
    expect(qr.closest('[data-join-url]')).toHaveAttribute('data-join-url', `${location.origin}/game?code=ABCD`)
  })
})
