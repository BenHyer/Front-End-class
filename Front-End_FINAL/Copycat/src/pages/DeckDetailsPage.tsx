import { useParams, Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchDeckById } from "../api";

export default function DeckDetailsPage() {
  const { deckId } = useParams();

  const { data: deck, isPending, isError, error } = useQuery({
    queryKey: ["decks", deckId],
    queryFn: () => fetchDeckById(deckId!),
  });

  if (isPending) return <p>Loading deck...</p>;
  if (isError) return <p className="text-red-400">{error.message}</p>;

  return (
    <div className="space-y-4">
      <Link to="/decks" className="text-fuchsia-400">← Back to Decks</Link>
      <p className="text-sm text-fuchsia-400">{deck.topic}</p>
      <h1 className="text-3xl font-bold">{deck.title}</h1>

      <ol className="list-decimal space-y-2 pl-6">
        {deck.questions.map((q) => (
          <li key={q.id}>{q.text}</li>
        ))}
      </ol>
    </div>
  );
}