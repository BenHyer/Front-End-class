import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/db/pool.js";
import { createAdmin } from "../src/db/adminsRepo.js";
import { createDeck, deleteDeck, getDeck } from "../src/db/decksRepo.js";
import { createRecorder } from "../src/db/gameRecorder.js";
import { getGame, listGames, markInProgressIncomplete } from "../src/db/gamesRepo.js";
import { signToken } from "../src/auth/tokens.js";
import { LiveGame } from "../src/game/LiveGame.js";
import type { Deck } from "../src/types.js";
import { api, resetDb, startTestServer, type TestServer } from "./helpers.js";
import { fakeClock } from "./gameHelpers.js";

let server: TestServer;
let host: { id: string; username: string };
let other: { id: string; username: string };

before(async () => {
  await resetDb();
  server = await startTestServer();
  host = await createAdmin("gamehost", "gamehost@example.com", "x");
  other = await createAdmin("someoneelse", "else@example.com", "x");
});
after(async () => {
  await server.close();
  await pool.end();
});

// Play a whole game on `deck`: everyone votes for the turn player's answer.
async function playGame(deck: Deck, rounds = deck.questions.length) {
  const recorder = createRecorder(host.id, deck);
  const game = new LiveGame({ roomCode: "TEST", hostAdminId: host.id, deck, clock: fakeClock(), onChange: () => {}, ...recorder.hooks });
  const ids: Record<string, string> = {};
  for (const [i, name] of ["Hana", "Ivo", "Jun"].entries()) {
    const r = game.addPlayer(name, `s${i}`, i === 0);
    if (r.ok) ids[name] = r.playerId;
  }
  game.start(ids.Hana);
  for (let r = 0; r < rounds; r++) {
    for (const id of Object.values(ids)) game.submitAnswer(id, `answer ${r} by ${id}`);
    const turn = game.stateFor(ids.Hana).round!.turnPlayerId;
    for (const id of Object.values(ids)) {
      const choices = game.stateFor(id).choices;
      const pick = choices.find((c) => !c.isYours && c.text.endsWith(turn)) ?? choices.find((c) => !c.isYours)!;
      game.submitVote(id, pick.answerId);
    }
    game.nextQuestion(ids.Hana);
  }
  if (game.currentPhase !== "finished") game.endGame(ids.Hana);
  await recorder.flush();
  return recorder.gameId()!;
}

describe("saving a game", () => {
  it("saves the game, every round, every answer with its votes, and the final places", async () => {
    const deck = (await getDeck("the-future"))!;
    const gameId = await playGame(deck);
    const saved = (await getGame(gameId))!;
    assert.equal(saved.status, "completed");
    assert.equal(saved.deckTitle, "The Future");
    assert.equal(saved.rounds.length, deck.questions.length);
    for (const round of saved.rounds) {
      assert.equal(round.answers.length, 3);
      const real = round.answers.find((a) => a.isTurnPlayerAnswer)!;
      assert.equal(real.votes, 2);
      assert.equal(real.authorNickname, round.turnPlayerNickname);
      assert.ok(!round.questionText.includes("{player}"));
    }
    // 3 voters per round, 1 point per vote.
    assert.equal(saved.players.reduce((sum, p) => sum + p.score, 0), 3 * deck.questions.length);
    const top = Math.max(...saved.players.map((p) => p.score));
    const winners = saved.players.filter((p) => p.score === top);
    assert.ok(winners.every((p) => p.place === 1));
    assert.deepEqual(saved.winnerNickname!.split(" & ").sort(), winners.map((p) => p.nickname).sort());
  });

  it("keeps the deck title and questions after the deck is deleted (Review Focus 5)", async () => {
    const deck = await createDeck(host.id, { title: "Doomed", topic: "Other", description: "", questions: ["Q about {player}?"] });
    const gameId = await playGame(deck);
    await deleteDeck(deck.id);
    const saved = (await getGame(gameId))!;
    assert.equal(saved.deckTitle, "Doomed");
    assert.match(saved.rounds[0].questionText, /^Q about (Hana|Ivo|Jun)\?$/);
  });

  it("marks games left in progress (server crash) as incomplete", async () => {
    const deck = (await getDeck("survival-mode"))!;
    const recorder = createRecorder(host.id, deck);
    recorder.hooks.onStart([{ playerId: "a", nickname: "A" }]);
    await recorder.flush();
    assert.equal((await getGame(recorder.gameId()!))!.status, "inProgress");
    await markInProgressIncomplete();
    assert.equal((await getGame(recorder.gameId()!))!.status, "incomplete");
  });

  it("lists a host's games newest first", async () => {
    const games = await listGames(host.id);
    assert.equal(games.length, 3);
    assert.deepEqual(Object.keys(games[0]).sort(), ["deckTitle", "id", "playedAt", "status", "winnerNickname"]);
    assert.deepEqual(await listGames(other.id), []);
  });
});

describe("GET /api/games", () => {
  it("requires a login", async () => {
    assert.equal((await api(server.url, "/api/games")).status, 401);
  });

  it("lists only your own games", async () => {
    const mine = await api(server.url, "/api/games", { token: signToken(host) });
    assert.equal(mine.body.length, 3);
    const theirs = await api(server.url, "/api/games", { token: signToken(other) });
    assert.deepEqual(theirs.body, []);
  });

  it("shows a game to its host, 403 to anyone else, 404 for unknown ids", async () => {
    const [game] = (await api(server.url, "/api/games", { token: signToken(host) })).body;
    assert.equal((await api(server.url, `/api/games/${game.id}`, { token: signToken(host) })).status, 200);
    assert.equal((await api(server.url, `/api/games/${game.id}`, { token: signToken(other) })).status, 403);
    assert.equal((await api(server.url, "/api/games/00000000-0000-0000-0000-000000000000", { token: signToken(host) })).status, 404);
    assert.equal((await api(server.url, "/api/games/not-a-uuid", { token: signToken(host) })).status, 404);
  });
});
