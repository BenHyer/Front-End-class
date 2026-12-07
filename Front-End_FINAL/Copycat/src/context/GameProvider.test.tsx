// GameProvider with a fake socket: how the saved session survives (or
// doesn't) rejoining, and what happens when another tab takes over.
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GameProvider, SESSION_KEY } from './GameProvider'
import { useGame } from './game'

const fake = vi.hoisted(() => {
  const handlers = new Map<string, Set<(...args: unknown[]) => void>>()
  const socket = {
    connected: true,
    on(event: string, fn: (...args: unknown[]) => void) {
      if (!handlers.has(event)) handlers.set(event, new Set())
      handlers.get(event)!.add(fn)
      return socket
    },
    off(event: string, fn: (...args: unknown[]) => void) {
      handlers.get(event)?.delete(fn)
      return socket
    },
    once(event: string, fn: (...args: unknown[]) => void) {
      return socket.on(event, fn)
    },
    connect: () => socket,
    timeout: () => socket,
    emitWithAck: vi.fn(async (): Promise<unknown> => ({ ok: true })) as (...args: unknown[]) => Promise<unknown>,
    fire(event: string, ...args: unknown[]) {
      for (const fn of [...(handlers.get(event) ?? [])]) fn(...args)
    },
  }
  return socket
})
vi.mock('../socket', () => ({ socket: fake }))

const saved = { roomCode: 'ABCD', playerId: 'p1', rejoinToken: 'secret' }

function Probe() {
  const { session, state, join } = useGame()
  return (
    <>
      <p data-testid="session">{JSON.stringify(session)}</p>
      <p data-testid="room">{state?.roomCode ?? 'none'}</p>
      <button onClick={() => join('abcd', 'Ann')}>join</button>
    </>
  )
}

function renderProvider() {
  return render(
    <GameProvider>
      <Probe />
    </GameProvider>,
  )
}

const sessionText = () => screen.getByTestId('session').textContent

beforeEach(() => {
  sessionStorage.clear()
  fake.emitWithAck = vi.fn(async () => ({ ok: true }))
})

describe('GameProvider', () => {
  it('saves the private rejoin token from the join reply and sends it when rejoining', async () => {
    fake.emitWithAck = vi.fn(async () => ({ ok: true, roomCode: 'ABCD', playerId: 'p1', rejoinToken: 'secret' }))
    renderProvider()
    await userEvent.click(screen.getByText('join'))
    expect(JSON.parse(sessionStorage.getItem(SESSION_KEY)!)).toEqual(saved)

    await act(async () => fake.fire('connect'))
    expect(fake.emitWithAck).toHaveBeenLastCalledWith('rejoinRoom', saved)
  })

  it('keeps the saved session when the rejoin reply times out (review #5)', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved))
    fake.emitWithAck = vi.fn(async () => {
      throw new Error('operation has timed out')
    })
    renderProvider()
    await act(async () => fake.fire('connect'))
    expect(sessionStorage.getItem(SESSION_KEY)).not.toBeNull()
    expect(sessionText()).toContain('ABCD')
  })

  it('forgets the session when the server says the game is gone', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved))
    fake.emitWithAck = vi.fn(async () => ({ ok: false, error: 'That game is no longer available' }))
    renderProvider()
    await act(async () => fake.fire('connect'))
    await waitFor(() => expect(sessionText()).toBe('null'))
    expect(sessionStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('leaves the game view when another tab takes over this player (review #4)', async () => {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(saved))
    renderProvider()
    await act(async () => fake.fire('gameState', { roomCode: 'ABCD' }))
    expect(screen.getByTestId('room').textContent).toBe('ABCD')
    await act(async () => fake.fire('replaced'))
    expect(screen.getByTestId('room').textContent).toBe('none')
    expect(sessionText()).toBe('null')
  })
})
