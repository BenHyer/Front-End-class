import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { rankPlayers, tallyVotes } from "../src/game/scoring.js";

describe("tallyVotes", () => {
  const answers = [
    { answerId: "a1", authorId: "p1" },
    { answerId: "a2", authorId: "p2" },
  ];

  it("gives an author 1 point per vote: 3 votes = 3 points (Acceptance Test 4)", () => {
    const votes = new Map([["p2", "a1"], ["p3", "a1"], ["p4", "a1"], ["p1", "a2"]]);
    const points = tallyVotes(votes, answers);
    assert.equal(points.get("p1"), 3);
    assert.equal(points.get("p2"), 1);
  });

  it("gives 0 to an author nobody voted for", () => {
    assert.equal(tallyVotes(new Map([["p2", "a1"]]), answers).get("p2"), 0);
  });

  it("ignores votes for an answer that doesn't exist", () => {
    const points = tallyVotes(new Map([["p2", "zzz"]]), answers);
    assert.deepEqual([...points.values()], [0, 0]);
  });
});

describe("rankPlayers", () => {
  it("sorts by score and shares places on ties (1, 1, 3)", () => {
    const standings = rankPlayers([
      { playerId: "c", nickname: "Cara", score: 3, roundPoints: 1 },
      { playerId: "b", nickname: "Ben", score: 5, roundPoints: 2 },
      { playerId: "a", nickname: "Ann", score: 5, roundPoints: 0 },
    ]);
    assert.deepEqual(standings.map((s) => [s.nickname, s.place]), [["Ann", 1], ["Ben", 1], ["Cara", 3]]);
    assert.equal(standings[1].roundPoints, 2);
  });

  it("handles an empty list", () => {
    assert.deepEqual(rankPlayers([]), []);
  });
});
