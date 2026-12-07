import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import DeckDetailsPage from './DeckDetailsPage'
import { ADMIN, loginAs, renderRoutes } from '../test/utils'

const deck = (ownerId: string | null) => ({
  id: 'd1', title: 'Pets', topic: 'Animals', isDefault: ownerId === null, ownerId,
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
