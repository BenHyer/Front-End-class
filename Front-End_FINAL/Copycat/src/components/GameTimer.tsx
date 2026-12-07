import { useNow } from "../lib/useNow";

// Seconds left until `endsAt` (a server timestamp). Red near the end.
export default function GameTimer({ endsAt }: { endsAt: number }) {
  const now = useNow();

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  return (
    <span
      role="timer"
      aria-label={`${seconds} seconds left`}
      className={`text-3xl font-black tabular-nums ${seconds <= 10 ? "text-red-400" : "text-slate-200"}`}
    >
      {seconds}
    </span>
  );
}
