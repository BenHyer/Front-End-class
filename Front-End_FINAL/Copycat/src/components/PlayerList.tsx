import type { PublicPlayer } from "../types";

export type PlayerListProps = {
  players: PublicPlayer[];
  youId?: string;
};

// The players in a game. Disconnected players are faded.
export default function PlayerList({ players, youId }: PlayerListProps) {
  return (
    <ul className="space-y-2">
      {players.map((player) => (
        <li key={player.playerId} className={`flex items-center gap-3 ${player.isConnected ? "" : "opacity-60"}`}>
          {/* The initial is decoration: the name is read right after it. */}
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-fuchsia-500 font-bold text-white">
            {player.nickname.charAt(0).toUpperCase()}
          </span>
          <span className="font-medium">{player.nickname}</span>
          {player.playerId === youId && <span className="text-sm text-slate-400">(you)</span>}
          {player.isHost && <span className="rounded-full bg-slate-700 px-2 text-xs">host</span>}
          {!player.isConnected && <span className="text-xs text-slate-400">disconnected</span>}
        </li>
      ))}
    </ul>
  );
}
