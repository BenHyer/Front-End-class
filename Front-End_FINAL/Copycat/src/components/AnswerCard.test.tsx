import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import AnswerCard from './AnswerCard'

describe('AnswerCard', () => {
  it("can't be picked when it's your own answer (Acceptance Test 3)", async () => {
    const onSelect = vi.fn()
    render(<AnswerCard text="mine" disabled onSelect={onSelect} />)
    const card = screen.getByRole('button', { name: /mine/ })
    expect(card).toBeDisabled()
    await userEvent.click(card)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('can be picked when it is someone else\'s', async () => {
    const onSelect = vi.fn()
    render(<AnswerCard text="theirs" onSelect={onSelect} />)
    await userEvent.click(screen.getByRole('button', { name: /theirs/ }))
    expect(onSelect).toHaveBeenCalled()
  })

  it('shows HTML in an answer as plain text', () => {
    render(<AnswerCard text="<b>bold?</b>" />)
    expect(screen.getByText('<b>bold?</b>')).toBeInTheDocument()
    expect(document.querySelector('b')).toBeNull()
  })

  it('shows the author, votes and the real-answer badge on results', () => {
    render(<AnswerCard text="pizza" author="Ann" votes={2} isTurnPlayerAnswer />)
    expect(screen.getByText('Ann')).toBeInTheDocument()
    expect(screen.getByText('2 votes')).toBeInTheDocument()
    expect(screen.getByText('Real answer')).toBeInTheDocument()
  })
})
