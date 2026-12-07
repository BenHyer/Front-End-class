// =====================================================================
// gameRecorder.ts: saves one live game to the database as it's played
// =====================================================================
// LiveGame calls the hooks synchronously; database writes are async. The
// recorder queues every write in order on one promise chain, so a round
// is never saved before its game row exists. A failed write is logged
// and never breaks the live game.
// ---------------------------------------------------------------------

import type { LiveGameOptions } from "../game/LiveGame.js";
import { createGameRecord, finishGame, saveRound, type PlayerIdMap } from "./gamesRepo.js";

type Hooks = Required<Pick<LiveGameOptions, "onStart" | "onRoundEnd" | "onGameEnd">>;

export function createRecorder(hostAdminId: string, deck: { id: string; title: string }) {
  let chain: Promise<void> = Promise.resolve();
  let gameId: string | null = null;
  let playerIds: PlayerIdMap = new Map();

  const queue = (work: () => Promise<void>) => {
    chain = chain.then(work).catch((err) => console.error("Saving game results failed:", err));
  };

  const hooks: Hooks = {
    onStart: (players) =>
      queue(async () => {
        ({ gameId, playerIds } = await createGameRecord(hostAdminId, deck, players));
      }),
    onRoundEnd: (round) =>
      queue(async () => {
        if (gameId) await saveRound(gameId, playerIds, round);
      }),
    onGameEnd: ({ standings, winnerNickname }) =>
      queue(async () => {
        if (gameId) await finishGame(gameId, playerIds, standings, winnerNickname);
      }),
  };

  return {
    hooks,
    flush: () => chain, // resolves once every queued write is done
    gameId: () => gameId,
  };
}
