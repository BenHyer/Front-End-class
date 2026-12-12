import { Link } from "react-router";

import type { DeckSummary } from "../types";

type DeckCardProps = {
  deck: DeckSummary;
};

export default function DeckCard({ deck }: DeckCardProps) {
  return (
    <Link to={`/decks/${deck.id}`} className="block space-y-1 rounded-2xl bg-slate-800 p-4 hover:bg-slate-700">
      <p className="text-sm text-fuchsia-400">{deck.topic}</p>
      <h2 className="text-xl font-bold">{deck.title}</h2>
      {deck.description && <p className="text-slate-300">{deck.description}</p>}
      <p className="text-sm text-slate-400">{deck.questionCount} questions</p>
    </Link>
  );
}
