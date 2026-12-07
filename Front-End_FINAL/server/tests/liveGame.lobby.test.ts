import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { generateRoomCode, ROOM_CODE_LETTERS } from "../src/game/roomCodes.js";
import { makeGame } from "./gameHelpers.js";

describe("generateRoomCode", () => {
  it("makes 4 letters from the no-lookalikes alphabet", () => {
    for (let i = 0; i < 50; i++) {
      const code = generateRoomCode(new Set());
      assert.match(code, /^[A-Z]{4}$/);
      for (const ch of code) assert.ok(ROOM_CODE_LETTERS.includes(ch), `${ch} not allowed`);
    }
  });

  it("never returns a code that's already taken", () => {
    const taken = new Set<string>();
    for (let i = 0; i < 200; i++) taken.add(generateRoomCode(taken));
    assert.equal(taken.size, 200);
  });
});

describe("LiveGame lobby", () => {
  it("adds players with trimmed nicknames, the creator as host", () => {
    const { game, ids } = makeGame(["  Ann  "]);
    const state = game.stateFor(ids.Host);
    assert.equal(state.phase, "lobby");
    assert.deepEqual(state.players.map((p) => [p.nickname, p.isHost]), [["Host", true], ["Ann", false]]);
    assert.equal(state.you.isHost, true);
    assert.equal(state.deckId, "d1"); // the host's Play Again reuses it
    assert.equal(game.stateFor(ids["  Ann  "]).you.isHost, false);
  });

  it("rejects blank, too-long and duplicate nicknames (ignoring capitals)", () => {
    const { game } = makeGame(["Ann"]);
    assert.deepEqual(game.addPlayer("   ", "s1"), { ok: false, error: "Enter a nickname" });
    assert.deepEqual(game.addPlayer("x".repeat(21), "s2"), { ok: false, error: "Nickname must be 20 characters or less" });
    assert.deepEqual(game.addPlayer("ANN", "s3"), { ok: false, error: "Nickname already taken" });
    assert.equal(game.addPlayer("x".repeat(20), "s4").ok, true);
  });

  it("calls onChange when someone joins", () => {
    const { game, changes } = makeGame();
    const before = changes();
    game.addPlayer("Ann", "s1");
    assert.equal(changes(), before + 1);
  });

  it("only lets the host start", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    assert.deepEqual(game.start(ids.Ann), { ok: false, error: "Only the host can do that" });
  });

  it("needs at least 3 players to start", () => {
    const { game, ids } = makeGame(["Ann"]);
    assert.deepEqual(game.start(ids.Host), { ok: false, error: "Need at least 3 players" });
  });

  it("counts only connected players toward the minimum", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.setConnected(ids.Ben, null);
    assert.deepEqual(game.start(ids.Host), { ok: false, error: "Need at least 3 players" });
  });

  it("starts: drops disconnected lobby players and opens round 1 with the name filled in", () => {
    const { game, ids } = makeGame(["Ann", "Ben", "Cal"]);
    game.setConnected(ids.Cal, null);
    assert.deepEqual(game.start(ids.Host), { ok: true });
    const state = game.stateFor(ids.Host);
    assert.equal(state.phase, "writing");
    assert.deepEqual(state.players.map((p) => p.nickname).sort(), ["Ann", "Ben", "Host"]);
    assert.equal(state.round!.number, 1);
    assert.equal(state.round!.total, 2);
    const turn = state.players.find((p) => p.playerId === state.round!.turnPlayerId)!;
    assert.equal(state.round!.questionText, `What is ${turn.nickname}'s favorite movie?`);
  });

  it("rejects joining after the game started", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    assert.deepEqual(game.addPlayer("Late", "s9"), { ok: false, error: "Game already in progress" });
  });

  it("removes a player who leaves the lobby", () => {
    const { game, ids } = makeGame(["Ann"]);
    game.removePlayer(ids.Ann);
    assert.deepEqual(game.stateFor(ids.Host).players.map((p) => p.nickname), ["Host"]);
  });

  it("ends the game if the host leaves the lobby", () => {
    const { game, ids } = makeGame(["Ann"]);
    game.removePlayer(ids.Host);
    assert.equal(game.stateFor(ids.Ann).phase, "finished");
  });

  it("lets a disconnected player reclaim their spot by nickname once the game started", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    game.setConnected(ids.Ann, null);
    assert.deepEqual(game.reclaim("ann", "new-sock"), { ok: true, playerId: ids.Ann, rejoinToken: game.tokenOf(ids.Ann) });
    assert.equal(game.stateFor(ids.Ann).players.find((p) => p.playerId === ids.Ann)!.isConnected, true);
  });

  it("won't let anyone take a connected player's spot", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    assert.deepEqual(game.reclaim("Ann", "intruder"), { ok: false, error: "Nickname already taken" });
    assert.deepEqual(game.reclaim("Nobody", "x"), { ok: false, error: "Game already in progress" });
  });
});
