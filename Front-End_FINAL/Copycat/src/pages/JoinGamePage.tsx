import {useEffect, useState, type FormEvent} from "react";
import {useNavigate} from "react-router";
import {socket} from "../socket";
import type {Player} from "../types";


export default function JoinGamePage() {
  const [roomCode, setRoomCode] = useState("");
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    function onJoinError(message: string) {
      setError(message);
      setPending(false);
    }
    function onPlayerList(players: Player[]) {
      navigate(`/game/${roomCode}`, {state: {players}});
    }

    socket.on("joinError", onJoinError);
    socket.on("playerList", onPlayerList);

    return () => {
      socket.off("joinError", onJoinError);
      socket.off("playerList", onPlayerList);
    };
  }, [roomCode, navigate]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

  if (!roomCode.trim()) {
      setError("Room code is required");
      return;
    }

    if (!nickname.trim()) {
      setError("Nickname is required");
      return;
    }
    setPending(true);
    socket.connect();

    socket.emit("joinRoom", {roomCode: roomCode.trim(),nickname});
  }
  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-bold">Join Game</h1>

      <input
        value={roomCode}
        onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
        placeholder="Room code"
        maxLength={6}
        className="w-full rounded-xl bg-slate-800 px-4 py-3 text-2xl tracking-widest uppercase"
      />

      <input
        value={nickname}
        onChange={(e) => setNickname(e.target.value)}
        placeholder="Your name"
        maxLength={20}
        className="w-full rounded-xl bg-slate-800 px-4 py-3 text-lg"
      />

      {error && <p className="text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={!roomCode.trim() || !nickname.trim() || pending}
        className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Joining…" : "Join"}
      </button>
    </form>
  );
}
