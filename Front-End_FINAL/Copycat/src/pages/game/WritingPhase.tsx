import { useState, type FormEvent } from "react";
import type { GameState } from "../../types";
import { useGame } from "../../context/game";
import GameTimer from "../../components/GameTimer";
import { useNow } from "../../lib/useNow";

const MAX_ANSWER = 200;

export default function WritingPhase({ state }: { state: GameState }) {
  const { act } = useGame();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const now = useNow(500);

  const round = state.round!;
  const me = state.players.find((p) => p.playerId === state.you.playerId);
  const turnPlayer = state.players.find((p) => p.playerId === round.turnPlayerId);
  const isMyTurn = round.turnPlayerId === state.you.playerId;
  const submitted = me?.hasSubmitted ?? false;
  const timeUp = round.timerEndsAt !== null && now >= round.timerEndsAt;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    setError("");
    const ack = await act("submitAnswer", { text: text.trim() });
    if (!ack.ok) setError(ack.error);
    setSending(false);
  }

  // Who are we waiting on? The turn player if everyone else is done.
  const othersDone = state.players.every((p) => p.playerId === round.turnPlayerId || p.hasSubmitted || !p.isConnected);
  const waitingText =
    !turnPlayer?.hasSubmitted && (othersDone || timeUp) && !isMyTurn
      ? `Waiting for ${turnPlayer?.nickname}…`
      : "Waiting for other players…";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-sm text-slate-400">
        <span>Question {round.number} of {round.total}</span>
        {!isMyTurn && round.timerEndsAt !== null && !submitted && <GameTimer endsAt={round.timerEndsAt} />}
      </div>

      <h1 className="text-3xl font-black leading-tight">{round.questionText}</h1>
      {isMyTurn && <p className="text-fuchsia-300">This one's about you! Write your real answer. Take your time.</p>}

      {!isMyTurn && timeUp && !submitted ? (
        <p role="status" className="rounded-2xl bg-slate-800 p-4 text-slate-300">Time's up! You'll sit this one out, but you can still vote.</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <label className="block space-y-1">
            <span className="text-sm text-slate-300">Your answer</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              disabled={submitted}
              maxLength={MAX_ANSWER}
              rows={3}
              className="w-full rounded-xl bg-slate-800 px-4 py-3 text-lg disabled:opacity-60"
            />
          </label>
          {error && <p role="alert" className="text-red-400">{error}</p>}
          <button
            type="submit"
            disabled={submitted || sending || !text.trim()}
            className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50"
          >
            {submitted ? <>Submitted <span aria-hidden="true">✓</span></> : sending ? "Sending…" : "Submit"}
          </button>
        </form>
      )}

      {submitted && <p role="status" className="text-center text-slate-400">{waitingText}</p>}
    </div>
  );
}
