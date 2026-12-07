// Fixes from the final review: rejoin tokens, nobody leaving can freeze
// the game, and the host role moving on if the host is gone for good.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeGame } from "./gameHelpers.js";

describe("rejoin tokens (review #2)", () => {
  it("only the player's own secret token lets a socket rejoin as them", () => {
    const { game, ids } = makeGame(["Ann"]);
    const token = game.tokenOf(ids.Ann);
    assert.equal(typeof token, "string");
    assert.deepEqual(game.rejoin(ids.Ann, "wrong", "s-new"), { ok: false, error: "That game is no longer available" });
    assert.deepEqual(game.rejoin(ids.Ann, token, "s-new"), { ok: true, replacedSocketId: "sock-Ann" });
    assert.equal(game.socketOf(ids.Ann), "s-new");
  });

  it("player tokens are never in anyone's game state", () => {
    const { game, ids } = makeGame(["Ann"]);
    const json = JSON.stringify(game.stateFor(ids.Host));
    assert.ok(!json.includes(game.tokenOf(ids.Ann)!));
    assert.ok(!json.includes(game.tokenOf(ids.Host)!));
  });

  it("reclaiming by nickname issues a new token, so the old one stops working", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    const old = game.tokenOf(ids.Ann);
    game.setConnected(ids.Ann, null);
    const back = game.reclaim("Ann", "s2");
    assert.equal(back.ok, true);
    if (back.ok) assert.notEqual(back.rejoinToken, old);
    assert.equal(game.rejoin(ids.Ann, old, "s3").ok, false);
  });
});

describe("a closed tab can take its spot back in the lobby too (review #3)", () => {
  it("joining with a disconnected lobby player's nickname reclaims that player", () => {
    const { game, ids } = makeGame(["Ann"]);
    game.setConnected(ids.Ann, null);
    const again = game.addPlayer("ann", "s-again");
    assert.equal(again.ok, true);
    if (again.ok) assert.equal(again.playerId, ids.Ann);
    assert.equal(game.stateFor(ids.Host).players.length, 2);
  });

  it("still refuses a connected player's nickname", () => {
    const { game } = makeGame(["Ann"]);
    assert.deepEqual(game.addPlayer("Ann", "s-x"), { ok: false, error: "Nickname already taken" });
  });
});

describe("nobody leaving can freeze the game (review #1)", () => {
  it("skips a disconnected player when choosing whose turn it is", () => {
    const { game, ids } = makeGame(["Ann", "Ben", "Cal"]);
    game.start(ids.Host);
    for (const id of Object.values(ids)) game.submitAnswer(id, `a ${id}`);
    game.skipVoting(ids.Host);
    // Only the host and Ann stay connected for round 2.
    for (const id of [ids.Ben, ids.Cal]) game.setConnected(id, null);
    game.nextQuestion(ids.Host);
    const turn = game.stateFor(ids.Host).round!.turnPlayerId;
    assert.ok(turn === ids.Host || turn === ids.Ann, "turn went to a disconnected player");
  });

  it("if the turn player drops mid-writing, the round goes on once everyone else answers", () => {
    const { game, ids } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    const turn = game.stateFor(ids.Host).round!.turnPlayerId;
    game.setConnected(turn, null);
    for (const id of Object.values(ids)) if (id !== turn) game.submitAnswer(id, "x");
    assert.equal(game.stateFor(ids.Host === turn ? ids.Ann : ids.Host).phase, "choosing");
  });

  it("if the turn player drops and others are slow, the timer still ends the writing phase", () => {
    const { game, ids, clock } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    const turn = game.stateFor(ids.Host).round!.turnPlayerId;
    game.setConnected(turn, null);
    clock.advance(60_000);
    const watcher = Object.values(ids).find((id) => id !== turn)!;
    assert.notEqual(game.stateFor(watcher).phase, "writing");
  });
});

describe("the host role moves on if the host is gone for good (review #1)", () => {
  it("after 30 seconds disconnected, the next connected player becomes host", () => {
    const { game, ids, clock } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    game.setConnected(ids.Host, null);
    clock.advance(29_000);
    assert.equal(game.stateFor(ids.Ann).you.isHost, false);
    clock.advance(1_000);
    assert.equal(game.stateFor(ids.Ann).you.isHost, true);
    assert.equal(game.stateFor(ids.Host).you.isHost, false);
    assert.deepEqual(game.endGame(ids.Ann), { ok: true });
  });

  it("a host who comes back within 30 seconds stays host", () => {
    const { game, ids, clock } = makeGame(["Ann", "Ben"]);
    game.start(ids.Host);
    game.setConnected(ids.Host, null);
    clock.advance(10_000);
    game.rejoin(ids.Host, game.tokenOf(ids.Host), "back");
    clock.advance(60_000);
    assert.equal(game.stateFor(ids.Host).you.isHost, true);
    assert.equal(game.stateFor(ids.Ann).you.isHost, false);
  });
});
