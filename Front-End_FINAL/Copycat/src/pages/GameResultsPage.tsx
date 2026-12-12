import { Link, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { fetchGame } from "../api";
import AnswerCard from "../components/AnswerCard";
import Leaderboard from "../components/Leaderboard";
import { usePageTitle } from "../lib/usePageTitle";

export default function GameResultsPage() {
  const { gameId } = useParams();
  const { data: game, isPending, isError, error } = useQuery({
    queryKey: ["games", gameId],
    queryFn: () => fetchGame(gameId!),
  });
  usePageTitle(game ? `${game.deckTitle} results` : "Game results");

  if (isPending) return <p role="status">Loading game…</p>;
  if (isError) return <p role="alert" className="text-red-400">{error.message}</p>;

  // The saved players have no ids; the nickname is unique within a game.
  const standings = game.players.map((p) => ({
    playerId: p.nickname,
    nickname: p.nickname,
    score: p.score,
    roundPoints: 0,
    place: p.place ?? 0,
  }));

  return (
    <div className="space-y-6">
      <Link to="/history" className="text-fuchsia-400 underline">← Back to Game History</Link>
      <div>
        <h1 className="text-3xl font-bold">{game.deckTitle}</h1>
        <p className="text-slate-400">
          {new Date(game.playedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          {game.status === "incomplete" && " · Incomplete"}
        </p>
      </div>

      {game.rounds.length === 0 && <p className="text-slate-400">No rounds were finished in this game.</p>}
      {game.rounds.map((round) => (
        <section key={round.roundNumber} className="space-y-3">
          <p className="text-sm text-slate-400">Question {round.roundNumber}</p>
          <h2 className="text-xl font-bold">{round.questionText}</h2>
          {round.answers.map((a, i) => (
            <AnswerCard key={i} text={a.text} author={a.authorNickname} votes={a.votes} isTurnPlayerAnswer={a.isTurnPlayerAnswer} />
          ))}
        </section>
      ))}

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Final leaderboard</h2>
        <Leaderboard standings={standings} showRoundPoints={false} />
      </section>
    </div>
  );
}
