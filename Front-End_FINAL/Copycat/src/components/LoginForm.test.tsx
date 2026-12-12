import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginForm from './LoginForm'
import { mockFetch, page } from '../test/utils'

describe('LoginForm', () => {
  it('shows errors for an empty login and password', async () => {
    page(<LoginForm />)
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText('Enter your username or email')).toBeInTheDocument()
    expect(screen.getByText('Enter your password')).toBeInTheDocument()
  })

  it('ties each error to its field and focuses the first one', async () => {
    page(<LoginForm />)
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    const login = screen.getByLabelText('Username or email')
    expect(login).toHaveFocus()
    expect(login).toHaveAttribute('aria-invalid', 'true')
    expect(login).toHaveAccessibleDescription('Enter your username or email')
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Enter your password')
  })

  it('requires 8+ character passwords and a valid email in signup mode', async () => {
    page(<LoginForm />)
    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    await userEvent.type(screen.getByLabelText('Username'), 'sam')
    await userEvent.type(screen.getByLabelText('Email'), 'nope')
    await userEvent.type(screen.getByLabelText('Password'), 'short')
    await userEvent.click(screen.getByRole('button', { name: 'Sign up' }))
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument()
    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument()
  })

  it("shows the server's message on a 401", async () => {
    mockFetch({ status: 401, body: { message: 'Invalid login' } })
    page(<LoginForm />)
    await userEvent.type(screen.getByLabelText('Username or email'), 'sam')
    await userEvent.type(screen.getByLabelText('Password'), 'wrongpass1')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(await screen.findByText('Invalid login')).toBeInTheDocument()
  })
})
