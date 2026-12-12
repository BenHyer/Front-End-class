import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { GameState } from "../../types";
import { useGame } from "../../context/game";
import PlayerList from "../../components/PlayerList";

// Waiting room: big room code, who's here, and Start Game for the host.
export default function Lobby({ state }: { state: GameState }) {
  const { act } = useGame();
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);

  async function start() {
    setError("");
    setStarting(true);
    const ack = await act("startGame");
    if (!ack.ok) setError(ack.error);
    setStarting(false);
  }

  return (
    <div className="space-y-6 text-center">
      <div>
        <h1>
          <span className="block text-base font-normal text-slate-400">Room code</span>
          <span className="block text-7xl font-black tracking-widest text-fuchsia-400">{state.roomCode}</span>
        </h1>
        <p className="mt-2 text-slate-400">Deck: {state.deckTitle}</p>
      </div>

      <JoinQrCode roomCode={state.roomCode} />

      <div className="space-y-2 text-left">
        <h2 className="text-xl font-bold">Players ({state.players.length})</h2>
        {/* Read out when someone joins or leaves. */}
        <p role="status" className="sr-only">{state.players.length} {state.players.length === 1 ? "player" : "players"} in the room</p>
        <PlayerList players={state.players} youId={state.you.playerId} />
      </div>

      {state.you.isHost ? (
        <div className="space-y-2">
          <button
            onClick={start}
            disabled={starting}
            className="w-full rounded-xl bg-fuchsia-500 py-4 text-xl font-bold text-white disabled:opacity-50"
          >
            Start Game
          </button>
          {error && <p role="alert" className="text-red-400">{error}</p>}
          <p className="text-sm text-slate-400">You need at least 3 players.</p>
        </div>
      ) : (
        <p className="text-slate-400">Waiting for the host to start…</p>
      )}
    </div>
  );
}

// Scan to open the join page with the room code already filled in.
function JoinQrCode({ roomCode }: { roomCode: string }) {
  const joinUrl = `${window.location.origin}/game?code=${roomCode}`;
  return (
    <div data-join-url={joinUrl} className="mx-auto w-fit rounded-2xl bg-white p-3">
      <QRCodeSVG value={joinUrl} size={140} role="img" aria-label={`QR code to join room ${roomCode}`} />
    </div>
  );
}
