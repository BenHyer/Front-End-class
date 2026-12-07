import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { makeGame } from "./gameHelpers.js";
import type { GameEndRecord, RoundRecord } from "../src/game/LiveGame.js";

// Start a game with Host + `names`, and work out whose turn it is.
function started(names = ["Ann", "Ben"], hooks: { rounds?: RoundRecord[]; ends?: GameEndRecord[] } = {}) {
  const setup = makeGame(names, {
    onRoundEnd: (r) => hooks.rounds?.push(r),
    onGameEnd: (r) => hooks.ends?.push(r),
  });
  setup.game.start(setup.ids.Host);
  const turn = setup.game.stateFor(setup.ids.Host).round!.turnPlayerId;
  const others = Object.values(setup.ids).filter((id) => id !== turn);
  return { ...setup, turn, others };
}

const phase = (g: ReturnType<typeof started>) => g.game.stateFor(g.ids.Host).phase;

// Everyone submits "answer by <id>".
function allSubmit(g: ReturnType<typeof started>) {
  for (const id of [g.turn, ...g.others]) assert.deepEqual(g.game.submitAnswer(id, `answer by ${id}`), { ok: true });
}

describe("writing phase", () => {
  it("starts a 60 second timer for everyone but the turn player", () => {
    const g = started();
    assert.equal(g.game.stateFor(g.ids.Host).round!.timerEndsAt, g.clock.now() + 60_000);
  });

  it("never shows anyone's answer text during writing, only who has submitted", () => {
    const g = started();
    g.game.submitAnswer(g.others[0], "SECRET ANSWER");
    const state = g.game.stateFor(g.others[1]);
    assert.ok(!JSON.stringify(state).includes("SECRET ANSWER"));
    assert.equal(state.players.find((p) => p.playerId === g.others[0])!.hasSubmitted, true);
    assert.equal(state.players.find((p) => p.playerId === g.others[1])!.hasSubmitted, false);
  });

  it("waits for the turn player even when everyone else has submitted", () => {
    const g = started();
    for (const id of g.others) g.game.submitAnswer(id, "x");
    assert.equal(phase(g), "writing");
    g.game.submitAnswer(g.turn, "real answer");
    assert.equal(phase(g), "choosing");
  });

  it("when time runs out, others can't submit but the turn player still can", () => {
    const g = started();
    g.game.submitAnswer(g.others[0], "made it");
    g.clock.advance(60_000);
    assert.equal(phase(g), "writing");
    assert.deepEqual(g.game.submitAnswer(g.others[1], "too late"), { ok: false, error: "Time's up" });
    assert.deepEqual(g.game.submitAnswer(g.turn, "real answer"), { ok: true });
    assert.equal(phase(g), "choosing");
    assert.equal(g.game.stateFor(g.ids.Host).choices.length, 2);
  });

  it("moves on when time runs out if the turn player already answered", () => {
    const g = started();
    g.game.submitAnswer(g.turn, "real answer");
    g.clock.advance(60_000);
    assert.equal(phase(g), "choosing");
  });

  it("doesn't wait for a disconnected (non-turn) player", () => {
    const g = started();
    g.game.setConnected(g.others[1], null);
    g.game.submitAnswer(g.others[0], "x");
    g.game.submitAnswer(g.turn, "y");
    assert.equal(phase(g), "choosing");
  });

  it("trims answers and rejects blank, too-long and second answers", () => {
    const g = started();
    assert.deepEqual(g.game.submitAnswer(g.others[0], "   "), { ok: false, error: "Write an answer first" });
    assert.deepEqual(g.game.submitAnswer(g.others[0], "a".repeat(201)), { ok: false, error: "Answers must be 200 characters or less" });
    assert.deepEqual(g.game.submitAnswer(g.others[0], 42), { ok: false, error: "Write an answer first" });
    assert.deepEqual(g.game.submitAnswer(g.others[0], "  <b>hi</b>  "), { ok: true });
    assert.deepEqual(g.game.submitAnswer(g.others[0], "again"), { ok: false, error: "Already submitted" });
    allSubmitRest(g, [g.others[0]]);
    assert.ok(g.game.stateFor(g.turn).choices.some((c) => c.text === "<b>hi</b>"));
  });
});

function allSubmitRest(g: ReturnType<typeof started>, done: string[]) {
  for (const id of [g.turn, ...g.others]) if (!done.includes(id)) g.game.submitAnswer(id, `answer by ${id}`);
}

describe("choosing phase", () => {
  it("marks your own answer and won't let you vote for it (Acceptance Test 3)", () => {
    const g = started();
    allSubmit(g);
    const choices = g.game.stateFor(g.others[0]).choices;
    assert.equal(choices.length, 3);
    const mine = choices.filter((c) => c.isYours);
    assert.equal(mine.length, 1);
    assert.equal(mine[0].text, `answer by ${g.others[0]}`);
    assert.deepEqual(g.game.submitVote(g.others[0], mine[0].answerId), { ok: false, error: "You can't vote for your own answer" });
    const other = choices.find((c) => !c.isYours)!;
    assert.deepEqual(g.game.submitVote(g.others[0], other.answerId), { ok: true });
    assert.deepEqual(g.game.submitVote(g.others[0], other.answerId), { ok: false, error: "Already voted" });
    assert.deepEqual(g.game.submitVote(g.others[1], "nope"), { ok: false, error: "That answer doesn't exist" });
  });

  it("choices are anonymous: no author ids before results", () => {
    const g = started();
    allSubmit(g);
    const state = g.game.stateFor(g.others[0]);
    assert.deepEqual(Object.keys(state.choices[0]).sort(), ["answerId", "isYours", "text"]);
    assert.equal(state.results, null);
  });

  it("scores 1 point per vote: 3 votes = 3 points (Acceptance Test 4)", () => {
    const rounds: RoundRecord[] = [];
    const g = started(["Ann", "Ben", "Cal", "Dee"], { rounds });
    allSubmit(g);
    const turnAnswer = g.game.stateFor(g.others[0]).choices.find((c) => c.text === `answer by ${g.turn}`)!;
    for (const id of g.others.slice(0, 3)) g.game.submitVote(id, turnAnswer.answerId);
    // last voter votes for someone else; the turn player votes too
    const lastVoter = g.others[3];
    const pick = (voter: string) => g.game.stateFor(voter).choices.find((c) => !c.isYours && c.answerId !== turnAnswer.answerId)!;
    g.game.submitVote(lastVoter, pick(lastVoter).answerId);
    assert.equal(phase(g), "choosing");
    g.game.submitVote(g.turn, pick(g.turn).answerId);

    const state = g.game.stateFor(g.ids.Host);
    assert.equal(state.phase, "roundResults");
    const turnStanding = state.results!.standings.find((s) => s.playerId === g.turn)!;
    assert.equal(turnStanding.roundPoints, 3);
    assert.equal(turnStanding.score, 3);
    const revealed = state.results!.answers.find((a) => a.authorId === g.turn)!;
    assert.equal(revealed.votes, 3);
    assert.equal(revealed.isTurnPlayerAnswer, true);
    assert.equal(rounds.length, 1);
    assert.equal(rounds[0].roundNumber, 1);
  });

  it("players who didn't submit can still vote, and earn nothing", () => {
    const g = started();
    g.game.submitAnswer(g.turn, "real");
    g.game.submitAnswer(g.others[0], "fake");
    g.clock.advance(60_000); // others[1] never answered
    assert.equal(phase(g), "choosing");
    const target = g.game.stateFor(g.others[1]).choices[0];
    assert.deepEqual(g.game.submitVote(g.others[1], target.answerId), { ok: true });
  });

  it("doesn't wait on disconnected voters", () => {
    const g = started();
    allSubmit(g);
    g.game.setConnected(g.others[1], null);
    for (const id of [g.turn, g.others[0]]) {
      g.game.submitVote(id, g.game.stateFor(id).choices.find((c) => !c.isYours)!.answerId);
    }
    assert.equal(phase(g), "roundResults");
  });

  it("only the host can skip to results; missing votes just don't count", () => {
    const g = started();
    allSubmit(g);
    assert.deepEqual(g.game.skipVoting(g.ids.Ann), { ok: false, error: "Only the host can do that" });
    assert.deepEqual(g.game.skipVoting(g.ids.Host), { ok: true });
    const state = g.game.stateFor(g.ids.Host);
    assert.equal(state.phase, "roundResults");
    assert.ok(state.results!.standings.every((s) => s.roundPoints === 0));
  });
});

describe("advancing and ending", () => {
  function finishRound(g: ReturnType<typeof started>) {
    allSubmit(g);
    g.game.skipVoting(g.ids.Host);
  }

  it("Next Question starts round 2 with a different turn player", () => {
    const g = started();
    finishRound(g);
    assert.deepEqual(g.game.nextQuestion(g.ids.Host), { ok: true });
    const state = g.game.stateFor(g.ids.Host);
    assert.equal(state.phase, "writing");
    assert.equal(state.round!.number, 2);
    assert.notEqual(state.round!.turnPlayerId, g.turn);
    assert.ok(state.players.every((p) => !p.hasSubmitted && !p.hasVoted));
  });

  it("after the last question, Next finishes the game and reports the final standings", () => {
    const ends: GameEndRecord[] = [];
    const g = started(["Ann", "Ben"], { ends });
    finishRound(g);
    g.game.nextQuestion(g.ids.Host);
    // round 2 (last question in the test deck)
    for (const id of Object.values(g.ids)) g.game.submitAnswer(id, `r2 ${id}`);
    g.game.skipVoting(g.ids.Host);
    g.game.nextQuestion(g.ids.Host);
    const state = g.game.stateFor(g.ids.Host);
    assert.equal(state.phase, "finished");
    assert.equal(state.results!.standings.length, 3);
    assert.equal(ends.length, 1);
    assert.equal(ends[0].standings.length, 3);
  });

  it("End Game works mid-round, even if the turn player has left (Review Focus 1)", () => {
    const ends: GameEndRecord[] = [];
    const g = started(["Ann", "Ben"], { ends });
    g.game.setConnected(g.turn, null);
    assert.equal(phase(g), "writing");
    const host = g.ids.Host;
    assert.deepEqual(g.game.endGame(host), { ok: true });
    assert.equal(phase(g), "finished");
    assert.equal(ends.length, 1);
  });

  it("only the host can go next or end the game", () => {
    const g = started();
    const notHost = g.ids.Ann;
    assert.deepEqual(g.game.endGame(notHost), { ok: false, error: "Only the host can do that" });
    finishRound(g);
    assert.deepEqual(g.game.nextQuestion(notHost), { ok: false, error: "Only the host can do that" });
  });

  it("the writing timer from an ended game never fires", () => {
    const g = started();
    g.game.endGame(g.ids.Host);
    g.clock.advance(60_000);
    assert.equal(phase(g), "finished");
  });
});
