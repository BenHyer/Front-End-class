import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchDecks } from "../api";
import DeckCard from "../components/DeckCard";

export default function DecksPage() {
  const [topic, setTopic] = useState("All");

  const { data: decks, isPending, isError, error } = useQuery({
    queryKey: ["decks"],
    queryFn: fetchDecks,
  });

  if (isPending) return <p>Loading decks...</p>;
  if (isError) return <p className="text-red-400">{error.message}</p>;

  // Build the topic buttons from the data, so new topics show up automatically
  const topics = ["All", ...new Set(decks.map((d) => d.topic))];

  const shownDecks =
    topic === "All" ? decks : decks.filter((d) => d.topic === topic);

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Decks</h1>

      <div className="flex flex-wrap gap-2">
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setTopic(t)}
            className={`rounded-full px-4 py-1 ${
              t === topic ? "bg-fuchsia-500 text-white" : "bg-slate-800"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shownDecks.map((deck) => (
          <DeckCard key={deck.id} deck={deck} />
        ))}
      </div>
    </div>
  );
}