import { describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DecksPage from './DecksPage'
import { mockApi, page } from '../test/utils'

const deck = (id: string, title: string, topic: string, description = '') => ({
  id, title, topic, description, isDefault: true, ownerId: null, questionCount: 11,
})

const DECKS = [
  deck('the-future', 'The Future', 'What If', 'Predictions.'),
  deck('survival-mode', 'Survival Mode', 'What If', 'Zombies, desert islands, and other disasters.'),
  deck('petty-crimes', 'Petty Crimes', 'Busted', 'Small grudges and annoying habits.'),
  deck('the-group-chat', 'The Group Chat', 'Friends & Dating'),
]

async function renderDecks() {
  mockApi({ '/decks': DECKS })
  page(<DecksPage />, '/decks')
  await screen.findByText('The Future')
}

const shownTitles = () => screen.queryAllByRole('heading', { level: 2 }).map((h) => h.textContent)

describe('DecksPage', () => {
  it('shows a button for each category that has decks, in the fixed order', async () => {
    await renderDecks()
    const buttons = screen.getAllByRole('button').map((b) => b.textContent)
    expect(buttons).toEqual(['All', 'Busted', 'What If', 'Friends & Dating'])
  })

  it('filters by category', async () => {
    await renderDecks()
    await userEvent.click(screen.getByRole('button', { name: 'What If' }))
    expect(shownTitles()).toEqual(['The Future', 'Survival Mode'])
    await userEvent.click(screen.getByRole('button', { name: 'All' }))
    expect(shownTitles()).toHaveLength(4)
  })

  it('searches titles and descriptions, ignoring capitals', async () => {
    await renderDecks()
    const search = screen.getByRole('searchbox', { name: 'Search decks' })
    await userEvent.type(search, 'group')
    expect(shownTitles()).toEqual(['The Group Chat'])
    await userEvent.clear(search)
    await userEvent.type(search, 'ZOMBIES')
    expect(shownTitles()).toEqual(['Survival Mode'])
  })

  it('combines search with the category, and says when nothing matches', async () => {
    await renderDecks()
    await userEvent.click(screen.getByRole('button', { name: 'Busted' }))
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search decks' }), 'zombies')
    expect(shownTitles()).toEqual([])
    expect(screen.getByText('No decks match.')).toBeInTheDocument()
  })

  it('shows the description on each card', async () => {
    await renderDecks()
    const card = screen.getByRole('link', { name: /Petty Crimes/ })
    expect(within(card).getByText('Small grudges and annoying habits.')).toBeInTheDocument()
  })
})
