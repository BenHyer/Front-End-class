// Focus moves to the new screen's heading, but not on the first page load.
// Rendered in StrictMode (like the app in development), which runs effects twice.
import { StrictMode } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { useFocusHeading } from './useFocusHeading'

function Screen({ name, skipFirst }: { name: string; skipFirst?: boolean }) {
  useFocusHeading(name, skipFirst)
  return (
    <main>
      <h1>{name}</h1>
    </main>
  )
}

const app = (name: string, skipFirst?: boolean) => (
  <StrictMode>
    <Screen name={name} skipFirst={skipFirst} />
  </StrictMode>
)

describe('useFocusHeading', () => {
  it('leaves focus alone on the first load, then focuses the new heading', async () => {
    const { rerender } = render(app('Home'))
    await new Promise((r) => requestAnimationFrame(r))
    expect(document.body).toHaveFocus()

    rerender(app('Decks'))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Decks' })).toHaveFocus())
  })

  it('focuses the heading on mount when skipFirst is false', async () => {
    render(app('Lobby', false))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Lobby' })).toHaveFocus())
  })
})
