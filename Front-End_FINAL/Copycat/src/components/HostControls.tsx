import { useState } from "react";
import { toast } from "sonner";
import type { Phase } from "../types";
import { useGame } from "../context/game";
import ConfirmDialog from "./ConfirmDialog";

// The host's buttons during a game. (Start Game lives in the Lobby.)
export default function HostControls({ phase, isLastRound }: { phase: Phase; isLastRound: boolean }) {
  const { act } = useGame();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [busy, setBusy] = useState(false);

  async function run(event: string) {
    setBusy(true);
    const ack = await act(event);
    if (!ack.ok) toast.error(ack.error);
    setBusy(false);
    setConfirmEnd(false);
  }

  if (phase === "lobby" || phase === "finished") return null;

  const primary = "w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:opacity-50";
  return (
    <div className="space-y-2 rounded-2xl border border-slate-700 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Host controls</p>
      {phase === "choosing" && (
        <button onClick={() => run("skipVoting")} disabled={busy} className={primary}>Skip to Results</button>
      )}
      {phase === "roundResults" && (
        <button onClick={() => run("nextQuestion")} disabled={busy} className={primary}>
          {isLastRound ? "Final Results" : "Next Question"}
        </button>
      )}
      <button onClick={() => setConfirmEnd(true)} disabled={busy} className="w-full rounded-xl py-2 text-sm text-red-400 hover:bg-slate-800">
        End Game
      </button>
      <ConfirmDialog
        open={confirmEnd}
        title="End the game now?"
        message="Scores so far become the final results."
        confirmLabel="End Game"
        pending={busy}
        onConfirm={() => run("endGame")}
        onCancel={() => setConfirmEnd(false)}
      />
    </div>
  );
}
