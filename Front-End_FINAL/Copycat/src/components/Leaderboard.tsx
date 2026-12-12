import type { Standing } from "../types";

type LeaderboardProps = {
  standings: Standing[]; // already ranked by the server (ties share a place)
  showRoundPoints: boolean;
  highlightId?: string; // your own row
};

export default function Leaderboard({ standings, showRoundPoints, highlightId }: LeaderboardProps) {
  return (
    <ol className="space-y-2">
      {standings.map((s) => {
        const isYou = s.playerId === highlightId;
        return (
          <li
            key={s.playerId}
            aria-current={isYou ? "true" : undefined}
            className={`flex items-center gap-3 rounded-2xl px-4 py-3 ${
              s.place === 1 ? "bg-amber-400/20" : "bg-slate-800"
            } ${isYou ? "ring-2 ring-fuchsia-400" : ""}`}
          >
            {/* sr-only labels: a screen reader says "Place 1, Ann, this round +2, total 5" */}
            <span className="sr-only">Place </span>
            <span data-testid="place" className="w-6 text-center text-xl font-black">{s.place}</span>
            <span className="flex-1 font-semibold">{s.nickname}{isYou && <span className="text-sm font-normal text-slate-400"> (you)</span>}</span>
            {showRoundPoints && (
              <>
                <span className="sr-only">, this round </span>
                <span className="text-sm text-emerald-400">+{s.roundPoints}</span>
              </>
            )}
            <span className="sr-only">, total </span>
            <span className="w-10 text-right text-xl font-bold">{s.score}</span>
          </li>
        );
      })}
    </ol>
  );
}
