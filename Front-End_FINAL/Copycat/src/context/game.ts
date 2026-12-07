// The live-game context object and its hook. The provider is GameProvider.tsx.
import { createContext, useContext } from "react";
import type { GameState } from "../types";

export type Ack = { ok: true; roomCode?: string; playerId?: string; rejoinToken?: string } | { ok: false; error: string };
// rejoinToken is this player's private key to their spot (player ids are public).
export type Session = { roomCode: string; playerId: string; rejoinToken: string };

export type GameValue = {
  state: GameState | null; // latest gameState from the server, or null when not in a game
  session: Session | null; // saved in sessionStorage so a refresh can rejoin
  createGame(deckId: string, nickname?: string): Promise<Ack>;
  join(roomCode: string, nickname: string): Promise<Ack>;
  act(event: string, payload?: unknown): Promise<Ack>; // startGame, submitAnswer, ...
  leave(): Promise<void>;
};

export const GameContext = createContext<GameValue | null>(null);

export function useGame(): GameValue {
  const value = useContext(GameContext);
  if (!value) throw new Error("useGame must be used inside <GameProvider>");
  return value;
}
