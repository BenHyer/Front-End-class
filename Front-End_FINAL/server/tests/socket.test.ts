// =====================================================================
// socket.test.ts: the live game over real Socket.IO connections
// =====================================================================
// Starts the app in-process, connects fake players like the React app
// does, and checks the acks and gameState messages they get back.
// Run: npm test   (Postgres must be up: npm run db:up)
// ---------------------------------------------------------------------

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Socket } from "socket.io-client";
import { pool } from "../src/db/pool.js";
import type { GameState } from "../src/types.js";
import { ask, connect as connectTo, resetDb, signupAdmin, startTestServer, stateWhere, type TestServer } from "./helpers.js";

let server: TestServer;
let token: string;
const sockets: Socket[] = [];

async function connect(): Promise<Socket> {
  const socket = await connectTo(server.url);
  sockets.push(socket);
  return socket;
}

before(async () => {
  await resetDb();
  server = await startTestServer();
  token = (await signupAdmin(server.url, "hostadmin")).token;
});
after(async () => {
  sockets.forEach((s) => s.disconnect());
  await server.close();
  await pool.end();
});

// A host who created a game on the Movies deck, plus joined players.
async function gameWith(names: string[]) {
  const host = await connect();
  const created = await ask(host, "createGame", { token, deckId: "movies", nickname: "Host" });
  assert.equal(created.ok, true, created.error);
  const players: Record<string, { socket: Socket; playerId: string }> = { Host: { socket: host, playerId: created.playerId } };
  for (const name of names) {
    const socket = await connect();
    const joined = await ask(socket, "joinRoom", { roomCode: created.roomCode, nickname: name });
    assert.equal(joined.ok, true, joined.error);
    players[name] = { socket, playerId: joined.playerId };
  }
  return { roomCode: created.roomCode as string, players };
}

describe("creating and joining", () => {
  it("rejects createGame without a valid login", async () => {
    const s = await connect();
    assert.deepEqual(await ask(s, "createGame", { deckId: "movies" }), { ok: false, error: "Please log in" });
    assert.deepEqual(await ask(s, "createGame", { token: "bad", deckId: "movies" }), { ok: false, error: "Please log in" });
  });

  it("rejects createGame for a deck that doesn't exist", async () => {
    const s = await connect();
    assert.deepEqual(await ask(s, "createGame", { token, deckId: "nope" }), { ok: false, error: "Deck not found" });
  });

  it("creates a 4-letter room with the host in the lobby", async () => {
    const host = await connect();
    const lobby = stateWhere<GameState>(host, (s) => s.phase === "lobby");
    const created = await ask(host, "createGame", { token, deckId: "movies", nickname: "Hosty" });
    assert.match(created.roomCode, /^[A-Z]{4}$/);
    const state = await lobby;
    assert.equal(state.you.isHost, true);
    assert.deepEqual(state.players.map((p) => p.nickname), ["Hosty"]);
  });

  it('says "Room not found" for an unknown code (Acceptance Test 1)', async () => {
    const s = await connect();
    assert.deepEqual(await ask(s, "joinRoom", { roomCode: "ZZZZ", nickname: "Ann" }), { ok: false, error: "Room not found" });
  });

  it("shows new players to the host live (Acceptance Test 2)", async () => {
    const { roomCode, players } = await gameWith([]);
    const seen = stateWhere<GameState>(players.Host.socket, (s) => s.players.length === 3);
    for (const name of ["Ann", "Ben"]) await ask(await connect(), "joinRoom", { roomCode, nickname: name });
    assert.deepEqual((await seen).players.map((p) => p.nickname), ["Host", "Ann", "Ben"]);
  });

  it("accepts a lowercase room code", async () => {
    const { roomCode } = await gameWith([]);
    const joined = await ask(await connect(), "joinRoom", { roomCode: ` ${roomCode.toLowerCase()} `, nickname: "Low" });
    assert.equal(joined.ok, true);
    assert.equal(joined.roomCode, roomCode);
  });

  it("survives junk payloads and still answers afterwards", async () => {
    const s = await connect();
    for (const junk of [null, {}, { roomCode: 5, nickname: [] }, "text"]) {
      const reply = await ask(s, "joinRoom", junk);
      assert.equal(reply.ok, false);
    }
    assert.deepEqual(await ask(s, "joinRoom", { roomCode: "ZZZZ", nickname: "Ok" }), { ok: false, error: "Room not found" });
  });

  it("won't let one socket join twice (double click)", async () => {
    const { roomCode, players } = await gameWith(["Ann"]);
    assert.deepEqual(await ask(players.Ann.socket, "joinRoom", { roomCode, nickname: "Ann2" }), { ok: false, error: "Already in a game" });
  });

  it("only the host can start, and only with 3+ players", async () => {
    const { players } = await gameWith(["Ann"]);
    assert.deepEqual(await ask(players.Ann.socket, "startGame"), { ok: false, error: "Only the host can do that" });
    assert.deepEqual(await ask(players.Host.socket, "startGame"), { ok: false, error: "Need at least 3 players" });
  });

  it("actions from a socket that isn't in a game fail politely", async () => {
    assert.deepEqual(await ask(await connect(), "startGame"), { ok: false, error: "You're not in a game" });
  });
});

describe("playing", () => {
  it("plays a full round with 3 players and scores the votes", async () => {
    const { players } = await gameWith(["Ann", "Ben"]);
    const host = players.Host.socket;
    const writing = stateWhere<GameState>(host, (s) => s.phase === "writing");
    assert.deepEqual(await ask(host, "startGame"), { ok: true });
    const turnId = (await writing).round!.turnPlayerId;

    const choosing = Object.fromEntries(
      Object.entries(players).map(([n, p]) => [n, stateWhere<GameState>(p.socket, (s) => s.phase === "choosing")])
    );
    for (const [name, p] of Object.entries(players)) {
      assert.deepEqual(await ask(p.socket, "submitAnswer", { text: `${name} says hi` }), { ok: true });
    }

    // Everyone votes for the turn player's answer (the turn player votes for anyone else).
    const results = stateWhere<GameState>(host, (s) => s.phase === "roundResults");
    for (const [name, p] of Object.entries(players)) {
      const state = await choosing[name];
      const turnAnswer = state.choices.find((c) => !c.isYours && p.playerId !== turnId && c.text.startsWith(nameOf(players, turnId)));
      const pick = turnAnswer ?? state.choices.find((c) => !c.isYours)!;
      assert.deepEqual(await ask(p.socket, "submitVote", { answerId: pick.answerId }), { ok: true });
    }
    const final = await results;
    const turnStanding = final.results!.standings.find((s) => s.playerId === turnId)!;
    assert.equal(turnStanding.roundPoints, 2);
  });

  it("a refreshed tab can't take a connected player's nickname, but can reclaim a disconnected one (Review Focus 2)", async () => {
    const { roomCode, players } = await gameWith(["Ann", "Ben"]);
    await ask(players.Host.socket, "startGame");
    const intruder = await connect();
    assert.deepEqual(await ask(intruder, "joinRoom", { roomCode, nickname: "Ann" }), { ok: false, error: "Nickname already taken" });

    players.Ann.socket.disconnect();
    await stateWhere<GameState>(players.Host.socket, (s) => s.players.some((p) => p.nickname === "Ann" && !p.isConnected));
    const back = await connect();
    const reply = await ask(back, "joinRoom", { roomCode, nickname: "ann" });
    assert.deepEqual(reply, { ok: true, roomCode, playerId: players.Ann.playerId });
  });

  it("someone new can't join a game in progress", async () => {
    const { roomCode, players } = await gameWith(["Ann", "Ben"]);
    await ask(players.Host.socket, "startGame");
    assert.deepEqual(await ask(await connect(), "joinRoom", { roomCode, nickname: "Late" }), {
      ok: false,
      error: "Game already in progress",
    });
  });
});

function nameOf(players: Record<string, { playerId: string }>, id: string): string {
  return Object.entries(players).find(([, p]) => p.playerId === id)![0];
}
