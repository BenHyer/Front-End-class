import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DeckDetailsPage from './DeckDetailsPage'
import { ADMIN, loginAs, renderRoutes } from '../test/utils'

const deck = (ownerId: string | null) => ({
  id: 'd1', title: 'Pets', topic: 'Other', description: 'All about pets.', isDefault: ownerId === null, ownerId,
  questions: [{ id: 'q1', text: 'Q?', order: 1 }],
})

function renderDetails(ownerId: string | null) {
  loginAs(ADMIN, { '/decks/d1': deck(ownerId) })
  renderRoutes([{ path: '/decks/:deckId', element: <DeckDetailsPage /> }], '/decks/d1')
}

describe('DeckDetailsPage owner actions', () => {
  it("shows Edit and Delete on the admin's own deck", async () => {
    renderDetails(ADMIN.id)
    expect(await screen.findByRole('button', { name: 'Delete' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Edit' })).toBeInTheDocument()
  })

  it("hides Edit and Delete on someone else's deck", async () => {
    renderDetails('someone-else')
    await screen.findByText('Pets')
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument()
  })

  it('hides Edit and Delete on a default deck', async () => {
    renderDetails(null)
    await screen.findByText('Pets')
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })
})

describe('DeckDetailsPage Duplicate', () => {
  it('copies the deck and opens the copy in the editor', async () => {
    loginAs(ADMIN, {
      '/decks/d1': deck(null),
      '/decks/d1/duplicate': { status: 201, body: { ...deck(ADMIN.id), id: 'copy-1', title: 'Copy of Pets' } },
    })
    const { router } = renderRoutes(
      [
        { path: '/decks/:deckId', element: <DeckDetailsPage /> },
        { path: '/decks/:deckId/edit', element: <p>editor</p> },
      ],
      '/decks/d1',
    )
    await userEvent.click(await screen.findByRole('button', { name: 'Duplicate' }))
    expect(await screen.findByText('editor')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/decks/copy-1/edit')
  })
})

describe('DeckDetailsPage questions', () => {
  it('lists the questions with a count and shows {player} as a tag', async () => {
    loginAs(ADMIN, {
      '/decks/d1': { ...deck(null), questions: [{ id: 'q1', text: "What is {player}'s pet?", order: 1 }, { id: 'q2', text: 'Q2?', order: 2 }] },
    })
    renderRoutes([{ path: '/decks/:deckId', element: <DeckDetailsPage /> }], '/decks/d1')
    expect(await screen.findByRole('heading', { name: 'Questions (2)' })).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent("What is player's pet?")
    expect(items[0]).not.toHaveTextContent('{player}')
  })
})
