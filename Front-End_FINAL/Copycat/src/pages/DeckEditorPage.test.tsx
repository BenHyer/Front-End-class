import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeckEditorPage from './DeckEditorPage'
import { loginAs, renderRoutes } from '../test/utils'

function renderNewDeck() {
  loginAs()
  return renderRoutes([{ path: '/decks/new', element: <DeckEditorPage /> }], '/decks/new')
}

describe('DeckEditorPage', () => {
  it('shows errors for an empty title and no questions', async () => {
    renderNewDeck()
    await userEvent.click(await screen.findByRole('button', { name: 'Save deck' }))
    expect(screen.getByText('Title is required')).toBeInTheDocument()
    expect(screen.getByText('Add at least one question')).toBeInTheDocument()
  })

  it('requires a category from the list', async () => {
    renderNewDeck()
    await userEvent.type(await screen.findByLabelText('Title'), 'Pets')
    await userEvent.type(screen.getByRole('textbox', { name: 'Question 1' }), 'Q?')
    await userEvent.click(screen.getByRole('button', { name: 'Save deck' }))
    expect(screen.getByText('Choose a category')).toBeInTheDocument()

    const select = screen.getByLabelText('Category')
    expect([...select.querySelectorAll('option')].map((o) => o.textContent)).toEqual([
      'Choose a category…', 'Busted', 'Behind Closed Doors', 'What If', 'Friends & Dating', 'Other',
    ])
  })

  it('imports a .txt file as one question per line', async () => {
    renderNewDeck()
    const file = new File(["1. What is {player}'s pet?\n\nBest pet name?\n"], 'pets.txt', { type: 'text/plain' })
    await userEvent.upload(await screen.findByLabelText('Import .txt'), file)
    const rows = await screen.findAllByRole('textbox', { name: /^Question \d+$/ })
    expect(rows.map((r) => (r as HTMLInputElement).value)).toEqual(["What is {player}'s pet?", 'Best pet name?'])
  })

  it('rejects a file that is not plain text', async () => {
    renderNewDeck()
    const file = new File(['{}'], 'deck.json', { type: 'application/json' })
    await userEvent.upload(await screen.findByLabelText('Import .txt'), file, { applyAccept: false })
    expect(await screen.findByText('Choose a plain-text (.txt) file')).toBeInTheDocument()
  })
})
