import { useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import type { GameState } from "../../types";
import { useGame } from "../../context/game";
import Leaderboard from "../../components/Leaderboard";

export default function FinalResults({ state }: { state: GameState }) {
  const { leave, createGame } = useGame();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const standings = state.results?.standings ?? [];
  const winners = standings.filter((s) => s.place === 1).map((s) => s.nickname);
  const started = standings.length > 0 && state.round !== null;

  async function playAgain() {
    setBusy(true);
    await leave();
    const ack = await createGame(state.deckId);
    if (ack.ok) navigate(`/game/${ack.roomCode}`, { replace: true });
    else {
      toast.error(ack.error);
      setBusy(false);
    }
  }

  async function goTo(path: string) {
    await leave();
    navigate(path);
  }

  return (
    <div className="space-y-6 text-center">
      <p className="text-sm uppercase tracking-wide text-slate-400">Game over</p>
      {started && winners.length > 0 ? (
        <h1 className="text-4xl font-black text-amber-300"><span aria-hidden="true">🏆</span> {winners.join(" & ")} {winners.length > 1 ? "win" : "wins"}!</h1>
      ) : (
        <h1 className="text-3xl font-black">The host ended the game.</h1>
      )}

      {standings.length > 0 && (
        <div className="text-left">
          <Leaderboard standings={standings} showRoundPoints={false} highlightId={state.you.playerId} />
        </div>
      )}

      <div className="space-y-2">
        {state.you.isHost && (
          <button onClick={playAgain} disabled={busy} className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50">
            Play Again
          </button>
        )}
        <button onClick={() => goTo("/decks")} className="w-full rounded-xl bg-slate-800 py-3">Back to Decks</button>
        <button onClick={() => goTo("/")} className="w-full text-sm text-slate-400 underline">Leave</button>
      </div>
    </div>
  );
}
