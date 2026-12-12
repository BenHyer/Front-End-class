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
          maxLength={20}
          aria-describedby="name-hint"
          className={`${inputClass} text-lg`}
        />
      </label>
      {/* A hint, not a placeholder: it stays visible while you type. Outside
          the label so it isn't part of the field's name. */}
      <p id="name-hint" className="-mt-2 text-sm text-slate-400">Use your real name. The questions are about you!</p>

      {error && <p role="alert" className="text-red-400">{error}</p>}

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
