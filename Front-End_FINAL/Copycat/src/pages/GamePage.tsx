// =====================================================================
// GamePage: the whole live game on one route (/game/:roomCode)
// =====================================================================
// The server says which phase we're in; this page just shows the view
// for it. Refreshing or pressing Back can't put you in the wrong phase.
// ---------------------------------------------------------------------

import { Navigate } from "react-router";
import { useGame } from "../context/game";
import HostControls from "../components/HostControls";
import Lobby from "./game/Lobby";
import WritingPhase from "./game/WritingPhase";
import ChoosingPhase from "./game/ChoosingPhase";
import RoundResults from "./game/RoundResults";
import FinalResults from "./game/FinalResults";

export default function GamePage() {
  const { state, session, leave } = useGame();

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
      <div className="mx-auto max-w-md space-y-6">
        {view()}

        {inRound && state.you.isHost && (
          <HostControls phase={state.phase} isLastRound={state.round !== null && state.round.number === state.round.total} />
        )}

        {state?.phase !== "finished" && (
          <div className="text-center">
            <button onClick={leave} className="text-sm text-slate-400 underline">
              Leave game
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
