import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useGame } from "../context/game";

// Room code + nickname -> join, then go to the game.
export default function JoinForm({ initialCode = "" }: { initialCode?: string }) {
  const { join } = useGame();
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState(initialCode.toUpperCase());
  const [nickname, setNickname] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending || !roomCode.trim() || !nickname.trim()) return;
    setError("");
    setPending(true);
    const ack = await join(roomCode.trim(), nickname.trim());
    if (ack.ok) {
      navigate(`/game/${ack.roomCode}`);
    } else {
      setError(ack.error);
      setPending(false);
    }
  }

  const inputClass = "w-full rounded-xl bg-slate-800 px-4 py-3";

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block space-y-1">
        <span className="text-sm text-slate-300">Room code</span>
        <input
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          placeholder="ABCD"
          maxLength={4}
          autoCapitalize="characters"
          autoComplete="off"
          className={`${inputClass} text-2xl tracking-widest uppercase`}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm text-slate-300">Your name</span>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Use your real name, the questions are about you!"
          maxLength={20}
          className={`${inputClass} text-lg`}
        />
      </label>

      {error && <p className="text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={pending || !roomCode.trim() || !nickname.trim()}
        className="w-full rounded-xl bg-fuchsia-500 py-3 text-lg font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pending ? "Joining…" : "Join"}
      </button>
    </form>
  );
}
