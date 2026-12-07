import type { GameState } from "../../types";
import AnswerCard from "../../components/AnswerCard";
import Leaderboard from "../../components/Leaderboard";

export default function RoundResults({ state }: { state: GameState }) {
  const results = state.results!;
  const answers = [...results.answers].sort((a, b) => b.votes - a.votes);
  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-400">Results for question {state.round!.number} of {state.round!.total}</p>
      <h1 className="text-2xl font-black leading-tight">{state.round!.questionText}</h1>

      <section className="space-y-3">
        {answers.length === 0 && <p className="text-slate-400">No answers this round.</p>}
        {answers.map((a) => (
          <AnswerCard key={a.answerId} text={a.text} author={a.authorNickname} votes={a.votes} isTurnPlayerAnswer={a.isTurnPlayerAnswer} />
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-bold">Leaderboard</h2>
        <Leaderboard standings={results.standings} showRoundPoints highlightId={state.you.playerId} />
      </section>

      {!state.you.isHost && <p className="text-center text-slate-400">Waiting for the host to continue…</p>}
    </div>
  );
}
