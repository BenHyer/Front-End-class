// =====================================================================
// GamePage: the whole live game on one route (/game/:roomCode)
// =====================================================================
// The server says which phase we're in; this page just shows the view
// for it. Refreshing or pressing Back can't put you in the wrong phase.
// ---------------------------------------------------------------------

import { useState } from "react";
import { Navigate } from "react-router";
import ConfirmDialog from "../components/ConfirmDialog";
import { useGame } from "../context/game";
import HostControls from "../components/HostControls";
import Lobby from "./game/Lobby";
import WritingPhase from "./game/WritingPhase";
import ChoosingPhase from "./game/ChoosingPhase";
import RoundResults from "./game/RoundResults";
import FinalResults from "./game/FinalResults";
import { usePageTitle } from "../lib/usePageTitle";
import { useFocusHeading } from "../lib/useFocusHeading";
import type { GameState } from "../types";

// What a screen reader announces when the game moves to a new phase.
function phaseInfo(state: GameState | null): { title: string; announce: string } {
  if (!state) return { title: "Connecting", announce: "Connecting to the game." };
  const n = state.round?.number;
  const total = state.round?.total;
  switch (state.phase) {
    case "lobby":
      return { title: `Lobby · Room ${state.roomCode}`, announce: `Room ${state.roomCode}. Waiting for players.` };
    case "writing":
      return { title: `Write · Room ${state.roomCode}`, announce: `Question ${n} of ${total}. Write your answer.` };
    case "choosing":
      return { title: `Vote · Room ${state.roomCode}`, announce: `Voting started for question ${n}. Pick your favorite answer.` };
    case "roundResults":
      return { title: `Results · Room ${state.roomCode}`, announce: `Results for question ${n}.` };
    case "finished":
      return { title: `Game over · Room ${state.roomCode}`, announce: "Game over." };
  }
}

export default function GamePage() {
  const { state, session, leave } = useGame();
  const [confirmLeave, setConfirmLeave] = useState(false);
  const info = phaseInfo(state);
  usePageTitle(info.title);
  // A new phase or round replaces the whole screen: focus its heading.
  useFocusHeading(state ? `${state.phase}-${state.round?.number ?? 0}` : "connecting", false);

  if (!session) return <Navigate to="/game" replace />;

  function view() {
    if (!state) return <p className="pt-20 text-center text-slate-400">Connecting to the game…</p>;
    switch (state.phase) {
      case "lobby":
        return <Lobby state={state} />;
      case "writing":
        // key: a fresh form each round
        return <WritingPhase key={state.round?.number} state={state} />;
      case "choosing":
        return <ChoosingPhase key={state.round?.number} state={state} />;
      case "roundResults":
        return <RoundResults state={state} />;
      case "finished":
        return <FinalResults state={state} />;
    }
  }

  const inRound = state && state.phase !== "lobby" && state.phase !== "finished";

  return (
    <div className="min-h-svh bg-slate-900 p-4 pb-10 text-slate-100">
      <main className="mx-auto max-w-md space-y-6">
        {/* Always in the page, so changes to its text are read out. */}
        <p role="status" className="sr-only">{info.announce}</p>
        {view()}

        {inRound && state.you.isHost && (
          <HostControls phase={state.phase} isLastRound={state.round !== null && state.round.number === state.round.total} />
        )}

        {state?.phase !== "finished" && (
          <div className="text-center">
            {/* Mid-game, ask first: a mis-tap shouldn't drop you from the round. */}
            <button onClick={() => (inRound ? setConfirmLeave(true) : leave())} className="text-sm text-slate-400 underline">
              Leave game
            </button>
          </div>
        )}

        <ConfirmDialog
          open={confirmLeave}
          title="Leave this game?"
          message="You can come back by joining with the same room code and nickname."
          confirmLabel="Leave"
          onConfirm={() => {
            setConfirmLeave(false);
            leave();
          }}
          onCancel={() => setConfirmLeave(false)}
        />
      </main>
    </div>
  );
}
