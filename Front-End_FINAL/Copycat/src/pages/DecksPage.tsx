import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchDecks } from "../api";
import { Link } from "react-router";
import DeckCard from "../components/DeckCard";
import { useAuth } from "../context/auth";
import { CATEGORIES } from "../lib/categories";
import { usePageTitle } from "../lib/usePageTitle";

export default function DecksPage() {
  usePageTitle("Decks");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const { admin } = useAuth();

  const { data: decks, isPending, isError, error } = useQuery({
    queryKey: ["decks"],
    queryFn: fetchDecks,
  });

  if (isPending) return <p role="status">Loading decks...</p>;
  if (isError) return <p role="alert" className="text-red-400">{error.message}</p>;

  // One button per category that has decks, always in the same order.
  const categories = ["All", ...CATEGORIES.filter((c) => decks.some((d) => d.topic === c))];

  // Category and search work together. Search ignores capitals and looks
  // at the title and the description.
  const query = search.trim().toLowerCase();
  const shownDecks = decks.filter(
    (d) =>
      (category === "All" || d.topic === category) &&
      (!query || d.title.toLowerCase().includes(query) || d.description.toLowerCase().includes(query)),
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Decks</h1>
        {admin && (
          <Link to="/decks/new" className="rounded-xl bg-fuchsia-500 px-4 py-2 font-bold text-white">
            + Create Deck
          </Link>
        )}
      </div>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search decks…"
        aria-label="Search decks"
        className="w-full rounded-xl bg-slate-800 px-4 py-3"
      />

      <div className="flex flex-wrap gap-2">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            aria-pressed={c === category}
            className={`rounded-full px-4 py-1 ${c === category ? "bg-fuchsia-500 text-white" : "bg-slate-800"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {shownDecks.length === 0 ? (
        <p className="text-slate-400">No decks match.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shownDecks.map((deck) => (
            <DeckCard key={deck.id} deck={deck} />
          ))}
        </div>
      )}
    </div>
  );
}
