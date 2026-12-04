import {Link} from "react-router";

import type {Deck} from "../types";

type DeckCardProps = {
  deck: Deck;
};

export default function DeckCard({deck}: DeckCardProps) {
  return (
    <Link
      to={`/decks/${deck.id}`}
      className="block p-4 border rounded shadow hover:shadow-lg transition-shadow duration-200"
    >
      <h2 className="text-xl font-bold">{deck.title}</h2>
      <p className="text-gray-600">Topic: {deck.topic}</p>
      <p className="text-gray-600">Number of Questions: {deck.questions.length}</p>
    </Link>
  );
}

