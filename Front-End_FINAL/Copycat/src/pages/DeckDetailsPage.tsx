import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteDeckRequest, duplicateDeckRequest, fetchDeckById } from "../api";
import { useAuth } from "../context/auth";
import { useGame } from "../context/game";
import ConfirmDialog from "../components/ConfirmDialog";
import { usePageTitle } from "../lib/usePageTitle";

export default function DeckDetailsPage() {
  const { deckId } = useParams();
  const { admin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const { createGame } = useGame();
  const [hosting, setHosting] = useState(false);

  async function hostGame() {
    setHosting(true);
    const ack = await createGame(deckId!);
    if (ack.ok) navigate(`/game/${ack.roomCode}`);
    else {
      toast.error(ack.error);
      setHosting(false);
    }
  }

  const { data: deck, isPending, isError, error } = useQuery({
    queryKey: ["decks", deckId],
    queryFn: () => fetchDeckById(deckId!),
  });
  usePageTitle(deck?.title ?? "Deck");

  const remove = useMutation({
    mutationFn: () => deleteDeckRequest(deckId!),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["decks"] });
      toast.success("Deck deleted");
      navigate("/decks");
    },
    onError: (err) => {
      toast.error(err.message);
      setConfirming(false);
    },
  });

  const duplicate = useMutation({
    mutationFn: () => duplicateDeckRequest(deckId!),
    onSuccess: async (copy) => {
      await queryClient.invalidateQueries({ queryKey: ["decks"] });
      toast.success("Copied! It's your deck now, so edit away.");
      navigate(`/decks/${copy.id}/edit`);
    },
    onError: (err) => toast.error(err.message),
  });

  if (isPending) return <p role="status">Loading deck...</p>;
  if (isError) return <p role="alert" className="text-red-400">{error.message}</p>;

  const isOwner = Boolean(admin) && !deck.isDefault && deck.ownerId === admin?.id;

  return (
    <div className="space-y-4">
      <Link to="/decks" className="text-fuchsia-400 underline">← Back to Decks</Link>
      <p className="text-sm text-fuchsia-400">{deck.topic}</p>
      <h1 className="text-3xl font-bold">{deck.title}</h1>
      {deck.description && <p className="text-slate-300">{deck.description}</p>}

      {admin && (
        <button
          onClick={hostGame}
          disabled={hosting || deck.questions.length === 0}
          className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50 sm:w-auto sm:px-8"
        >
          {hosting ? "Creating…" : "Host Game"}
        </button>
      )}

      {admin && (
        <div className="flex flex-wrap gap-2">
          {isOwner && <Link to={`/decks/${deck.id}/edit`} className="rounded-xl bg-slate-800 px-4 py-2">Edit</Link>}
          <button
            onClick={() => duplicate.mutate()}
            disabled={duplicate.isPending}
            className="rounded-xl bg-slate-800 px-4 py-2 disabled:opacity-50"
          >
            Duplicate
          </button>
          {isOwner && (
            <button onClick={() => setConfirming(true)} className="rounded-xl bg-slate-800 px-4 py-2 text-red-400">Delete</button>
          )}
        </div>
      )}

      <section className="space-y-3 pt-2">
        <h2 className="text-xl font-bold">
          Questions <span className="font-normal text-slate-400">({deck.questions.length})</span>
        </h2>
        <ol className="space-y-3">
          {deck.questions.map((q, i) => (
            <li key={q.id} className="flex items-start gap-3 rounded-2xl bg-slate-800 p-4">
              {/* The <ol> already tells screen readers the number. */}
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-fuchsia-500 text-sm font-bold text-white"
              >
                {i + 1}
              </span>
              <p className="pt-1 text-lg leading-snug">
                <QuestionText text={q.text} />
              </p>
            </li>
          ))}
        </ol>
      </section>

      <ConfirmDialog
        open={confirming}
        title="Delete this deck?"
        message={`"${deck.title}" and its ${deck.questions.length} questions will be gone for good.`}
        confirmLabel="Delete deck"
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}

// Shows a question with each {player} placeholder as a small "player" tag,
// since in a game it's replaced by the name of the player it's about.
function QuestionText({ text }: { text: string }) {
  const parts = text.split("{player}");
  return parts.map((part, i) => (
    <span key={i}>
      {part}
      {i < parts.length - 1 && (
        <span className="rounded-md bg-fuchsia-500/20 px-1.5 font-semibold text-fuchsia-300">player</span>
      )}
    </span>
  ));
}
