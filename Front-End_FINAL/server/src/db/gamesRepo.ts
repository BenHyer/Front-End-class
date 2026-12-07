// =====================================================================
// gamesRepo.ts: SQL for saved game results (Game History)
// =====================================================================

import { pool } from "./pool.js";
import type { RevealedAnswer, Standing } from "../types.js";

export type GameSummary = {
  id: string;
  playedAt: string;
  deckTitle: string;
  winnerNickname: string | null;
  status: "inProgress" | "completed" | "incomplete";
};

export type SavedGame = GameSummary & {
  hostId: string;
  players: { nickname: string; score: number; place: number | null }[];
  rounds: {
    roundNumber: number;
    questionText: string;
    turnPlayerNickname: string;
    answers: { text: string; authorNickname: string; votes: number; isTurnPlayerAnswer: boolean }[];
  }[];
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Live player id -> game_players row id, for one game.
export type PlayerIdMap = Map<string, string>;

export async function createGameRecord(
  hostId: string,
  deck: { id: string; title: string },
  players: { playerId: string; nickname: string }[]
): Promise<{ gameId: string; playerIds: PlayerIdMap }> {
  const { rows } = await pool.query(
    `INSERT INTO games (deck_id, deck_title, host_id, status) VALUES ($1, $2, $3, 'inProgress') RETURNING id`,
    [deck.id, deck.title, hostId]
  );
  const gameId: string = rows[0].id;
  const playerIds: PlayerIdMap = new Map();
  for (const p of players) {
    const inserted = await pool.query(`INSERT INTO game_players (game_id, nickname) VALUES ($1, $2) RETURNING id`, [gameId, p.nickname]);
    playerIds.set(p.playerId, inserted.rows[0].id);
  }
  return { gameId, playerIds };
}

async function saveScores(playerIds: PlayerIdMap, standings: Standing[], withPlaces: boolean) {
  for (const s of standings) {
    const id = playerIds.get(s.playerId);
    if (!id) continue;
    if (withPlaces) await pool.query(`UPDATE game_players SET score = $1, place = $2 WHERE id = $3`, [s.score, s.place, id]);
    else await pool.query(`UPDATE game_players SET score = $1 WHERE id = $2`, [s.score, id]);
  }
}

export async function saveRound(
  gameId: string,
  playerIds: PlayerIdMap,
  round: { roundNumber: number; questionText: string; turnPlayerId: string; answers: RevealedAnswer[]; standings: Standing[] }
): Promise<void> {
  const { rows } = await pool.query(
    `INSERT INTO rounds (game_id, round_number, question_text, turn_player_id) VALUES ($1, $2, $3, $4) RETURNING id`,
    [gameId, round.roundNumber, round.questionText, playerIds.get(round.turnPlayerId)]
  );
  for (const a of round.answers) {
    await pool.query(
      `INSERT INTO round_answers (round_id, player_id, text, votes, is_turn_player_answer) VALUES ($1, $2, $3, $4, $5)`,
      [rows[0].id, playerIds.get(a.authorId), a.text, a.votes, a.isTurnPlayerAnswer]
    );
  }
  await saveScores(playerIds, round.standings, false);
}

export async function finishGame(gameId: string, playerIds: PlayerIdMap, standings: Standing[], winnerNickname: string | null) {
  await saveScores(playerIds, standings, true);
  await pool.query(`UPDATE games SET status = 'completed', winner_nickname = $1 WHERE id = $2`, [winnerNickname, gameId]);
}

// On startup: any game still "in progress" was cut off by a crash/restart.
export async function markInProgressIncomplete(): Promise<number> {
  const { rowCount } = await pool.query(`UPDATE games SET status = 'incomplete' WHERE status = 'inProgress'`);
  return rowCount ?? 0;
}

const SUMMARY = `id, played_at AS "playedAt", deck_title AS "deckTitle", winner_nickname AS "winnerNickname", status`;

export async function listGames(hostId: string): Promise<GameSummary[]> {
  const { rows } = await pool.query(`SELECT ${SUMMARY} FROM games WHERE host_id = $1 ORDER BY played_at DESC`, [hostId]);
  return rows;
}

export async function getGame(id: string): Promise<SavedGame | null> {
  if (!UUID_RE.test(id)) return null;
  const game = await pool.query(`SELECT ${SUMMARY}, host_id AS "hostId" FROM games WHERE id = $1`, [id]);
  if (game.rows.length === 0) return null;

  const players = await pool.query(
    `SELECT nickname, score, place FROM game_players WHERE game_id = $1 ORDER BY place NULLS LAST, score DESC, nickname`,
    [id]
  );
  const rounds = await pool.query(
    `SELECT r.id, r.round_number AS "roundNumber", r.question_text AS "questionText", tp.nickname AS "turnPlayerNickname"
     FROM rounds r JOIN game_players tp ON tp.id = r.turn_player_id
     WHERE r.game_id = $1 ORDER BY r.round_number`,
    [id]
  );
  const answers = await pool.query(
    `SELECT a.round_id AS "roundId", a.text, gp.nickname AS "authorNickname", a.votes, a.is_turn_player_answer AS "isTurnPlayerAnswer"
     FROM round_answers a JOIN rounds r ON r.id = a.round_id JOIN game_players gp ON gp.id = a.player_id
     WHERE r.game_id = $1 ORDER BY a.votes DESC, gp.nickname`,
    [id]
  );

  return {
    ...game.rows[0],
    players: players.rows,
    rounds: rounds.rows.map(({ id: roundId, ...round }) => ({
      ...round,
      answers: answers.rows.filter((a) => a.roundId === roundId).map(({ roundId: _r, ...a }) => a),
    })),
  };
}
