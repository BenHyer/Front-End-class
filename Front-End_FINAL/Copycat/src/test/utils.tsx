import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { vi } from 'vitest'
import { AuthProvider } from '../context/AuthProvider'

// Render routes inside every provider the app uses, starting at `path`.
export function renderRoutes(routes: RouteObject[], path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const utils = render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <RouterProvider router={router} />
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
