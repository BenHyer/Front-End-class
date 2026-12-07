import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from './LoginPage'
import { ADMIN, mockApi, renderRoutes } from '../test/utils'

describe('LoginPage', () => {
  it('returns to the ?next page after logging in, not Home', async () => {
    mockApi({ '/auth/login': { token: 't', admin: ADMIN } })
    const { router } = renderRoutes(
      [
        { path: '/login', element: <LoginPage /> },
        { path: '/decks/new', element: <p>editor</p> },
        { path: '/', element: <p>home</p> },
      ],
      '/login?next=%2Fdecks%2Fnew',
    )
    await userEvent.type(screen.getByLabelText('Username or email'), 'sam')
    await userEvent.type(screen.getByLabelText('Password'), 'password123')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('editor')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/decks/new')
  })
})
