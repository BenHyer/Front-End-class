import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import JoinForm from "../components/JoinForm";
import { useAuth } from "../context/auth";
import { useGame } from "../context/game";
import { fetchDecks } from "../api";
import { usePageTitle } from "../lib/usePageTitle";

const steps = [
  { title: "Write", text: "A question about one player appears. They write their real answer; everyone else writes what they think they'd say, or something funny." },
  { title: "Vote", text: "All the answers are shown anonymously. Vote for your favorite, but not your own." },
  { title: "Score", text: "You get 1 point for every vote your answer gets. Most points at the end wins." },
];

export default function HomePage() {
  const { admin } = useAuth();
  usePageTitle("");
  return (
    <div className="space-y-8">
      <section className="space-y-2 text-center">
        <h1 className="text-5xl font-black text-fuchsia-400">Copycat</h1>
        <p className="text-lg text-slate-300">The party game where the questions are about you and your friends.</p>
      </section>

      <section className="mx-auto max-w-sm space-y-3">
        <h2 className="text-xl font-bold">Join a game</h2>
        <JoinForm />
      </section>

      {admin && <CreateGame />}

      <section className="space-y-3">
        <h2 className="text-xl font-bold">How to play</h2>
        <ol className="grid gap-3 sm:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rounded-2xl bg-slate-800 p-4">
              <p className="font-bold text-fuchsia-400">{i + 1}. {step.title}</p>
              <p className="text-sm text-slate-300">{step.text}</p>
            </li>
          ))}
        </ol>
        <p className="text-center text-sm text-slate-400">
          Want to look around first? <Link to="/decks" className="text-fuchsia-400 underline">Browse decks</Link>
        </p>
      </section>
    </div>
  );
}

// Admins: pick a deck and host a game.
function CreateGame() {
  const { createGame } = useGame();
  const navigate = useNavigate();
  const { data: decks } = useQuery({ queryKey: ["decks"], queryFn: fetchDecks });
  const [deckId, setDeckId] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function host() {
    if (!deckId) return;
    setPending(true);
    setError("");
    const ack = await createGame(deckId);
    if (ack.ok) navigate(`/game/${ack.roomCode}`);
    else {
      setError(ack.error);
      setPending(false);
    }
  }

  return (
    <section className="mx-auto max-w-sm space-y-3">
      <h2 className="text-xl font-bold">Host a game</h2>
      <label className="block space-y-1">
        <span className="text-sm text-slate-300">Deck</span>
        <select value={deckId} onChange={(e) => setDeckId(e.target.value)} className="w-full rounded-xl bg-slate-800 px-4 py-3">
          <option value="">Choose a deck…</option>
          {decks?.map((d) => (
            <option key={d.id} value={d.id}>{d.title} ({d.questionCount} questions)</option>
          ))}
        </select>
      </label>
      {error && <p role="alert" className="text-red-400">{error}</p>}
      <button
        onClick={host}
        disabled={!deckId || pending}
        className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50"
      >
        {pending ? "Creating…" : "Create Game"}
      </button>
    </section>
  );
}
