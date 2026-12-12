import { Navigate, useSearchParams } from "react-router";
import JoinForm from "../components/JoinForm";
import { useGame } from "../context/game";
import { usePageTitle } from "../lib/usePageTitle";

// The Game tab: takes you back to your game, or lets you join one.
export default function JoinGamePage() {
  usePageTitle("Join game");
  const { state, session } = useGame();
  const [params] = useSearchParams();
  if (session && state && state.phase !== "finished") return <Navigate to={`/game/${session.roomCode}`} replace />;

  return (
    <div className="mx-auto max-w-sm space-y-4">
      <h1 className="text-3xl font-bold">Join Game</h1>
      <JoinForm initialCode={params.get("code") ?? ""} />
    </div>
  );
}
