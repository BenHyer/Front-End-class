import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router";
import { socket } from "../socket";
import type { Player } from "../types";
import PlayerList from "../components/PlayerList";

export default function GamePage() {
  const { roomCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [players, setPlayers] = useState<Player[]>(location.state?.players ?? []);

  useEffect(() => {
    function onPlayerList(list: Player[]) {
      setPlayers(list);
    }
    socket.on("playerList", onPlayerList);
    return () => {
      socket.off("playerList", onPlayerList);
    };
  }, []);

  function handleLeave() {
    socket.disconnect();
    navigate("/game");
  }

  // Refreshed the page or typed the URL directly: not in the room anymore.
  if (!socket.connected) return <Navigate to="/game" replace />;

  return (
    <div className="min-h-svh bg-slate-900 p-4 text-slate-100">
      <div className="mx-auto max-w-md space-y-6 text-center">
        <p className="text-slate-400">Room code</p>
        <h1 className="text-6xl font-black tracking-widest text-fuchsia-400">{roomCode}</h1>

        <div className="space-y-2 text-left">
          <h2 className="text-xl font-bold">Players ({players.length})</h2>
          <PlayerList players={players} />
        </div>

        <p className="text-slate-400">Waiting for the host to start...</p>

        <button onClick={handleLeave} className="text-sm text-slate-400 underline">
          Leave
        </button>
      </div>
    </div>
  );
}