import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider } from './ThemeProvider'
import { useTheme } from './theme'

function Toggle() {
  const { theme, toggle } = useTheme()
  return <button onClick={toggle}>theme is {theme}</button>
}

describe('ThemeProvider', () => {
  it('is dark by default', () => {
    render(<ThemeProvider><Toggle /></ThemeProvider>)
    expect(screen.getByRole('button')).toHaveTextContent('theme is dark')
    expect(document.documentElement).toHaveClass('dark')
  })

  it('toggles the class on <html> and remembers the choice', async () => {
    render(<ThemeProvider><Toggle /></ThemeProvider>)
    await userEvent.click(screen.getByRole('button'))
    expect(document.documentElement).not.toHaveClass('dark')
    expect(localStorage.getItem('copycat.theme')).toBe('light')
  })

  it('starts with the saved choice', () => {
    localStorage.setItem('copycat.theme', 'light')
    render(<ThemeProvider><Toggle /></ThemeProvider>)
    expect(screen.getByRole('button')).toHaveTextContent('theme is light')
  })
})
