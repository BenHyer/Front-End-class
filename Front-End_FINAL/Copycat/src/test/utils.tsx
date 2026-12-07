import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'
import { AuthProvider } from '../context/AuthProvider'
import { GameProvider } from '../context/GameProvider'

// Render routes inside every provider the app uses, starting at `path`.
export function renderRoutes(routes: RouteObject[], path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const utils = render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <GameProvider>
          <RouterProvider router={router} />
        </GameProvider>
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { ...utils, router }
}

export function page(element: ReactNode, path = '/') {
  return renderRoutes([{ path, element }], path)
}

// Make the next fetch calls resolve with these JSON responses, in order.
export function mockFetch(...responses: { status?: number; body?: unknown }[]) {
  const spy = vi.spyOn(globalThis, 'fetch')
  for (const { status = 200, body = null } of responses) {
    spy.mockResolvedValueOnce(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }))
  }
  return spy
}

// Answer fetch calls by URL path (after /api), e.g. { '/auth/me': {...} }.
// A value of { status, body } sets the status; anything else is a 200 body.
export function mockApi(routes: Record<string, unknown>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const path = new URL(String(input)).pathname.replace(/^\/api/, '')
    if (!(path in routes)) return new Response(JSON.stringify({ message: 'not mocked' }), { status: 404 })
    const value = routes[path] as { status?: number; body?: unknown }
    // { status: <number>, body } is a wrapper; a saved game's status: 'completed' is not.
    const isWrapped = value && typeof value === 'object' && typeof value.status === 'number'
    const status = isWrapped ? value.status! : 200
    const body = isWrapped ? value.body : value
    return new Response(status === 204 ? null : JSON.stringify(body ?? null), { status })
  })
}

export const ADMIN = { id: 'admin-1', username: 'sam', email: 'sam@example.com' }

// Pretend an admin is logged in (token saved + /auth/me answers).
export function loginAs(admin = ADMIN, extraRoutes: Record<string, unknown> = {}) {
  localStorage.setItem('copycat.token', 'test-token')
  return mockApi({ '/auth/me': { admin }, ...extraRoutes })
}

// ---- live game test helpers ----
import type { GameState } from '../types'
import { GameContext, type GameValue } from '../context/game'

export function fakeGame(overrides: Partial<GameValue> = {}): GameValue {
  return {
    state: null,
    session: null,
    createGame: vi.fn(async () => ({ ok: true as const, roomCode: 'ABCD', playerId: 'p1' })),
    join: vi.fn(async () => ({ ok: true as const, roomCode: 'ABCD', playerId: 'p1' })),
    act: vi.fn(async () => ({ ok: true as const })),
    leave: vi.fn(async () => {}),
    ...overrides,
  }
}

export function withGame(game: GameValue, element: ReactNode) {
  return <GameContext.Provider value={game}>{element}</GameContext.Provider>
}

export function gameState(overrides: Partial<GameState> = {}): GameState {
  return {
    roomCode: 'ABCD',
    phase: 'lobby',
    deckId: 'movies',
    deckTitle: 'Movies',
    you: { playerId: 'p1', isHost: false },
    players: [
      { playerId: 'p1', nickname: 'Ann', score: 0, isHost: false, isConnected: true, hasSubmitted: false, hasVoted: false },
      { playerId: 'h', nickname: 'Host', score: 0, isHost: true, isConnected: true, hasSubmitted: false, hasVoted: false },
    ],
    round: null,
    choices: [],
    results: null,
    ...overrides,
  }
}
