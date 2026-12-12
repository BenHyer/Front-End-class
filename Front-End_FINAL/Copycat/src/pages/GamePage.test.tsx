// Leaving mid-game asks first (a mis-tap shouldn't drop you from a round).
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import GamePage from './GamePage'
import { fakeGame, gameState, withGame } from '../test/utils'

const session = { roomCode: 'ABCD', playerId: 'p1', rejoinToken: 't' }

function renderGame(phase: 'lobby' | 'choosing') {
  const game = fakeGame({
    session,
    state: gameState({
      phase,
      round: phase === 'lobby' ? null : { number: 1, total: 3, questionText: 'Q?', turnPlayerId: 'h', timerEndsAt: null },
    }),
  })
  render(<MemoryRouter>{withGame(game, <GamePage />)}</MemoryRouter>)
  return game
}

describe('GamePage leave button', () => {
  it('asks before leaving a game in progress (review #1)', async () => {
    const game = renderGame('choosing')
    await userEvent.click(screen.getByRole('button', { name: 'Leave game' }))
    expect(game.leave).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(game.leave).toHaveBeenCalled()
  })

  it('leaves the lobby straight away', async () => {
    const game = renderGame('lobby')
    await userEvent.click(screen.getByRole('button', { name: 'Leave game' }))
    expect(game.leave).toHaveBeenCalled()
  })
})

describe('GamePage announcements', () => {
  it('announces the phase and names the tab', () => {
    renderGame('choosing')
    expect(screen.getByText('Voting started for question 1. Pick your favorite answer.')).toHaveAttribute('role', 'status')
    expect(document.title).toBe('Vote · Room ABCD · Copycat')
  })

  it('makes the room code the lobby heading', () => {
    renderGame('lobby')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Room codeABCD')
    expect(document.title).toBe('Lobby · Room ABCD · Copycat')
  })
})
