import { useState } from "react";
import { useParams, Link, useNavigate } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { deleteDeckRequest, fetchDeckById } from "../api";
import { useAuth } from "../context/auth";
import ConfirmDialog from "../components/ConfirmDialog";

export default function DeckDetailsPage() {
  const { deckId } = useParams();
  const { admin } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);

  const { data: deck, isPending, isError, error } = useQuery({
    queryKey: ["decks", deckId],
    queryFn: () => fetchDeckById(deckId!),
  });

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

  if (isPending) return <p>Loading deck...</p>;
  if (isError) return <p className="text-red-400">{error.message}</p>;

  const isOwner = Boolean(admin) && !deck.isDefault && deck.ownerId === admin?.id;

  return (
    <div className="space-y-4">
      <Link to="/decks" className="text-fuchsia-400">← Back to Decks</Link>
      <p className="text-sm text-fuchsia-400">{deck.topic}</p>
      <h1 className="text-3xl font-bold">{deck.title}</h1>

      {isOwner && (
        <div className="flex gap-2">
          <Link to={`/decks/${deck.id}/edit`} className="rounded-xl bg-slate-800 px-4 py-2">Edit</Link>
          <button onClick={() => setConfirming(true)} className="rounded-xl bg-slate-800 px-4 py-2 text-red-400">Delete</button>
        </div>
      )}

      <ol className="list-decimal space-y-2 pl-6">
        {deck.questions.map((q) => (
          <li key={q.id}>{q.text}</li>
        ))}
      </ol>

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
