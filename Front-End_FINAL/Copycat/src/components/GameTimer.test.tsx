import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import GameTimer from './GameTimer'

describe('GameTimer', () => {
  it('counts down the seconds left', () => {
    render(<GameTimer endsAt={Date.now() + 42_000} />)
    expect(screen.getByRole('timer')).toHaveTextContent('42')
  })

  it('turns red with 10 seconds or less', () => {
    const { rerender } = render(<GameTimer endsAt={Date.now() + 30_000} />)
    expect(screen.getByRole('timer')).not.toHaveClass('text-red-400')
    rerender(<GameTimer endsAt={Date.now() + 5_000} />)
    expect(screen.getByRole('timer')).toHaveClass('text-red-400')
  })

  it('warns screen readers once 10 seconds or less are left', () => {
    const { rerender } = render(<GameTimer endsAt={Date.now() + 30_000} />)
    expect(screen.getByRole('status')).toHaveTextContent('')
    rerender(<GameTimer endsAt={Date.now() + 9_000} />)
    expect(screen.getByRole('status')).toHaveTextContent('10 seconds or less left')
  })

  it('never shows a negative number', () => {
    render(<GameTimer endsAt={Date.now() - 5_000} />)
    expect(screen.getByRole('timer')).toHaveTextContent('0')
  })
})
