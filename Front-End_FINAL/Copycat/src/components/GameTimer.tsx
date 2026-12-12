import { useNow } from "../lib/useNow";

// Seconds left until `endsAt` (a server timestamp). Red near the end.
// role="timer" isn't read out on every tick (that would be noise), so
// screen readers get one warning when 10 seconds are left.
export default function GameTimer({ endsAt }: { endsAt: number }) {
  const now = useNow();

  const seconds = Math.max(0, Math.ceil((endsAt - now) / 1000));
  const warning = seconds > 0 && seconds <= 10;
  return (
    <>
      <span
        role="timer"
        aria-label={`${seconds} seconds left`}
        className={`text-3xl font-black tabular-nums ${warning || seconds === 0 ? "text-red-400" : "text-slate-200"}`}
      >
        {seconds}
      </span>
      {/* The text stays the same from 10 down to 1, so it's announced once. */}
      <span role="status" className="sr-only">{warning ? "10 seconds or less left" : ""}</span>
    </>
  );
}
