import { useParams } from 'react-router'

export default function DeckDetailsPage() {
  const { deckId } = useParams()
  return <h1 className="text-3xl font-bold">Deck {deckId}</h1>
}
