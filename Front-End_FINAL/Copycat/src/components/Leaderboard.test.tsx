import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import Leaderboard from './Leaderboard'

const standings = [
  { playerId: 'a', nickname: 'Ann', score: 5, roundPoints: 2, place: 1 },
  { playerId: 'b', nickname: 'Ben', score: 5, roundPoints: 0, place: 1 },
  { playerId: 'c', nickname: 'Cal', score: 3, roundPoints: 1, place: 3 },
]

describe('Leaderboard', () => {
  it('shows shared places for ties (1, 1, 3)', () => {
    render(<Leaderboard standings={standings} showRoundPoints />)
    const rows = screen.getAllByRole('listitem')
    expect(rows.map((r) => within(r).getByTestId('place').textContent)).toEqual(['1', '1', '3'])
  })

  it("shows this round's points only when asked", () => {
    const { rerender } = render(<Leaderboard standings={standings} showRoundPoints />)
    expect(screen.getByText('+2')).toBeInTheDocument()
    rerender(<Leaderboard standings={standings} showRoundPoints={false} />)
    expect(screen.queryByText('+2')).not.toBeInTheDocument()
  })

  it('labels the numbers for screen readers', () => {
    render(<Leaderboard standings={standings} showRoundPoints />)
    expect(screen.getAllByRole('listitem')[0]).toHaveTextContent('Place 1Ann, this round +2, total 5')
  })

  it('highlights your own row', () => {
    render(<Leaderboard standings={standings} showRoundPoints={false} highlightId="c" />)
    expect(screen.getByText('Cal').closest('li')).toHaveAttribute('aria-current', 'true')
  })
})
