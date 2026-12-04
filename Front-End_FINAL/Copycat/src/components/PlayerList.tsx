import type {Player} from "../types";

export type PlayerListProps = {
  players: Player[];
};

export default function PlayerList({players}: PlayerListProps) {
  return (
    <div className="space-y-2">
      {players.map((player) => (
        <div key={player.playerId} className="flex items-center space-x-2">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
            <span className="text-white text-sm font-bold">{player.nickname.charAt(0)}</span>
          </div>
          <span>{player.nickname}</span>
        </div>
      ))}
    </div>
  );
}