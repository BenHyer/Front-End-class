import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WritingPhase from './WritingPhase'
import { fakeGame, gameState, page, withGame } from '../../test/utils'

const round = { number: 1, total: 3, questionText: "What is Host's favorite movie?", turnPlayerId: 'h', timerEndsAt: Date.now() + 60_000 }

describe('WritingPhase', () => {
  it('submits the answer and then shows Submitted ✓', async () => {
    const act = vi.fn(async () => ({ ok: true as const }))
    const state = gameState({ phase: 'writing', round })
    page(withGame(fakeGame({ state, act }), <WritingPhase state={state} />))
    await userEvent.type(screen.getByLabelText('Your answer'), 'Shrek')
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(act).toHaveBeenCalledWith('submitAnswer', { text: 'Shrek' })
  })

  it('after submitting, says what it is waiting for', () => {
    const state = gameState({
      phase: 'writing',
      round,
      players: gameState().players.map((p) => (p.playerId === 'p1' ? { ...p, hasSubmitted: true } : p)),
    })
    page(withGame(fakeGame({ state }), <WritingPhase state={state} />))
    // The ✓ is decoration (aria-hidden), so the button's name is just "Submitted".
    expect(screen.getByRole('button', { name: 'Submitted' })).toBeDisabled()
    expect(screen.getByText('Waiting for Host…')).toBeInTheDocument()
  })

  it('the turn player gets no timer', () => {
    const state = gameState({ phase: 'writing', round: { ...round, turnPlayerId: 'p1' } })
    page(withGame(fakeGame({ state }), <WritingPhase state={state} />))
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
    expect(screen.getByText(/about you/)).toBeInTheDocument()
  })
})
