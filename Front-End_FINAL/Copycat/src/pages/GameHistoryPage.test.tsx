import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import GameHistoryPage from './GameHistoryPage'
import GameResultsPage from './GameResultsPage'
import { ADMIN, loginAs, renderRoutes } from '../test/utils'

const games = [
  { id: 'g1', playedAt: '2026-12-01T19:30:00Z', deckTitle: 'Movies', winnerNickname: 'Ann', status: 'completed' },
  { id: 'g2', playedAt: '2026-12-02T19:30:00Z', deckTitle: 'Food', winnerNickname: null, status: 'incomplete' },
]

describe('GameHistoryPage', () => {
  it('lists games with deck and winner, and badges incomplete ones', async () => {
    loginAs(ADMIN, { '/games': games })
    renderRoutes([{ path: '/history', element: <GameHistoryPage /> }], '/history')
    expect(await screen.findByText('Movies')).toBeInTheDocument()
    expect(screen.getByText('Winner: Ann')).toBeInTheDocument()
    expect(screen.getByText('Incomplete')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Food/ })).toHaveAttribute('href', '/history/g2')
  })

  it('says so when there are no games yet', async () => {
    loginAs(ADMIN, { '/games': [] })
    renderRoutes([{ path: '/history', element: <GameHistoryPage /> }], '/history')
    expect(await screen.findByText(/No games yet/)).toBeInTheDocument()
  })
})

describe('GameResultsPage', () => {
  it('shows every round with answers, votes and the real answer, then the final leaderboard', async () => {
    loginAs(ADMIN, {
      '/games/g1': {
        ...games[0],
        hostId: ADMIN.id,
        players: [
          { nickname: 'Ann', score: 3, place: 1 },
          { nickname: 'Ben', score: 1, place: 2 },
        ],
        rounds: [
          {
            roundNumber: 1,
            questionText: "What is Ann's favorite movie?",
            turnPlayerNickname: 'Ann',
            answers: [
              { text: 'Shrek', authorNickname: 'Ann', votes: 3, isTurnPlayerAnswer: true },
              { text: 'Cars', authorNickname: 'Ben', votes: 1, isTurnPlayerAnswer: false },
            ],
          },
        ],
      },
    })
    renderRoutes([{ path: '/history/:gameId', element: <GameResultsPage /> }], '/history/g1')
    expect(await screen.findByText("What is Ann's favorite movie?")).toBeInTheDocument()
    expect(screen.getByText('Shrek')).toBeInTheDocument()
    expect(screen.getByText('3 votes')).toBeInTheDocument()
    expect(screen.getByText('Real answer')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Final leaderboard' })).toBeInTheDocument()
  })
})
