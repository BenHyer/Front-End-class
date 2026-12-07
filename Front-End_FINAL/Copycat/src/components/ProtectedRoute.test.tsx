import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import ProtectedRoute from './ProtectedRoute'
import { mockFetch, renderRoutes } from '../test/utils'

const routes = [
  { element: <ProtectedRoute />, children: [{ path: '/history', element: <p>secret history</p> }] },
  { path: '/login', element: <p>login page</p> },
]

describe('ProtectedRoute (Acceptance Test 6)', () => {
  it('sends a logged-out user to /login with a next param', async () => {
    const { router } = renderRoutes(routes, '/history')
    expect(await screen.findByText('login page')).toBeInTheDocument()
    expect(router.state.location.search).toBe('?next=%2Fhistory')
  })

  it('shows the page to a logged-in admin', async () => {
    localStorage.setItem('copycat.token', 'tok')
    mockFetch({ body: { admin: { id: '1', username: 'sam', email: 's@x.com' } } })
    renderRoutes(routes, '/history')
    expect(await screen.findByText('secret history')).toBeInTheDocument()
  })
})
