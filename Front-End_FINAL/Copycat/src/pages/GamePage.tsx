// =====================================================================
// GamePage: the whole live game on one route (/game/:roomCode)
// =====================================================================
// The server says which phase we're in; this page just shows the view
// for it. Refreshing or pressing Back can't put you in the wrong phase.
// ---------------------------------------------------------------------

import { Navigate } from "react-router";
import { useGame } from "../context/game";
import Lobby from "./game/Lobby";

export default function GamePage() {
  const { state, session, leave } = useGame();

  if (!session) return <Navigate to="/game" replace />;

  return (
    <div className="min-h-svh bg-slate-900 p-4 text-slate-100">
      <div className="mx-auto max-w-md space-y-6">
        {!state ? (
          <p className="pt-20 text-center text-slate-400">Connecting to the game…</p>
        ) : state.phase === "lobby" ? (
          <Lobby state={state} />
        ) : (
          <p className="text-center text-slate-400">Phase: {state.phase}</p>
        )}

        <div className="text-center">
          <button onClick={leave} className="text-sm text-slate-400 underline">
            Leave game
          </button>
        </div>
      </div>
    </div>
  );
}
