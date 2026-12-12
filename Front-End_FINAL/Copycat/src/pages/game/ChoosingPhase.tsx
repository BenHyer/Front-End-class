import { useState } from "react";
import type { GameState } from "../../types";
import { useGame } from "../../context/game";
import AnswerCard from "../../components/AnswerCard";

export default function ChoosingPhase({ state }: { state: GameState }) {
  const { act } = useGame();
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const voted = state.players.find((p) => p.playerId === state.you.playerId)?.hasVoted ?? false;
  const canVote = state.choices.some((c) => !c.isYours);

  async function vote() {
    if (!picked) return;
    setSending(true);
    setError("");
    const ack = await act("submitVote", { answerId: picked });
    if (!ack.ok) setError(ack.error);
    setSending(false);
  }

  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-400">Question {state.round!.number} of {state.round!.total}</p>
      <h1 className="text-2xl font-black leading-tight">{state.round!.questionText}</h1>
      <p role="status" className="text-slate-300">{voted ? "Vote counted." : "Pick your favorite answer."}</p>

      <div className="space-y-3">
        {state.choices.map((c) => (
          <AnswerCard
            key={c.answerId}
            text={c.text}
            disabled={c.isYours || voted}
            selected={picked === c.answerId}
            onSelect={() => setPicked(c.answerId)}
          />
        ))}
      </div>

      {error && <p role="alert" className="text-red-400">{error}</p>}
      {canVote ? (
        <button
          onClick={vote}
          disabled={!picked || voted || sending}
          className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50"
        >
          {voted ? <>Voted <span aria-hidden="true">✓</span></> : sending ? "Sending…" : "Vote"}
        </button>
      ) : (
        <p className="text-center text-slate-400">There's nothing for you to vote for this round.</p>
      )}
      {voted && <p className="text-center text-slate-400">Waiting for other players…</p>}
    </div>
  );
}
