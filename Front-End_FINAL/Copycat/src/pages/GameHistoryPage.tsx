import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchGames } from "../api";
import { usePageTitle } from "../lib/usePageTitle";

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

export default function GameHistoryPage() {
  const { data: games, isPending, isError, error } = useQuery({ queryKey: ["games"], queryFn: fetchGames });
  usePageTitle("Game history");

  if (isPending) return <p role="status">Loading game history…</p>;
  if (isError) return <p role="alert" className="text-red-400">{error.message}</p>;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Game History</h1>
      {games.length === 0 ? (
        <p className="text-slate-400">No games yet. Host one from the Home page and it'll show up here.</p>
      ) : (
        <ul className="space-y-3">
          {games.map((g) => (
            <li key={g.id}>
              <Link to={`/history/${g.id}`} className="block rounded-2xl bg-slate-800 p-4 hover:bg-slate-700">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-bold">{g.deckTitle}</span>
                  {g.status === "incomplete" && <span className="rounded-full bg-amber-500/20 px-2 text-sm text-amber-300">Incomplete</span>}
                  {g.status === "inProgress" && <span className="rounded-full bg-sky-500/20 px-2 text-sm text-sky-300">In progress</span>}
                </div>
                <p className="text-sm text-slate-400">{formatDate(g.playedAt)}</p>
                {g.winnerNickname && <p className="text-sm">Winner: {g.winnerNickname}</p>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
