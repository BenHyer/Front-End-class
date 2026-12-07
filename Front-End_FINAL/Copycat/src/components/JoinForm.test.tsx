import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import JoinForm from './JoinForm'
import { fakeGame, page, withGame } from '../test/utils'

describe('JoinForm', () => {
  it('disables Join until both the room code and nickname are filled in', async () => {
    page(withGame(fakeGame(), <JoinForm />))
    const button = screen.getByRole('button', { name: 'Join' })
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Room code'), 'abcd')
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Your name'), '   ')
    expect(button).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Your name'), 'Ann')
    expect(button).toBeEnabled()
  })

  it('uppercases the code and shows "Joining…" disabled while waiting', async () => {
    let finish!: (v: { ok: false; error: string }) => void
    const join = vi.fn(() => new Promise<{ ok: false; error: string }>((r) => (finish = r)))
    page(withGame(fakeGame({ join }), <JoinForm />))
    await userEvent.type(screen.getByLabelText('Room code'), 'abcd')
    await userEvent.type(screen.getByLabelText('Your name'), 'Ann')
    await userEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(join).toHaveBeenCalledWith('ABCD', 'Ann')
    expect(screen.getByRole('button', { name: 'Joining…' })).toBeDisabled()
    finish({ ok: false, error: 'Room not found' })
    expect(await screen.findByText('Room not found')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Join' })).toBeEnabled()
  })
})
