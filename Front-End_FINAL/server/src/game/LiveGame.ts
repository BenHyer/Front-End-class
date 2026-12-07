// =====================================================================
// LiveGame.ts: the rules of one live game, with no sockets in sight
// =====================================================================
// socket.ts turns events into method calls here and, whenever onChange
// fires, sends each player stateFor(theirId). Because this class owns
// all the rules and the timer (through an injectable clock), the whole
// game can be unit-tested without a network.
//
// Phases: lobby -> writing -> choosing -> roundResults -> (writing ...) -> finished
// ---------------------------------------------------------------------

import { randomUUID } from "node:crypto";
import type { Deck, GameState, Phase, PublicPlayer, RevealedAnswer, Standing } from "../types.js";
import { MAX_ANSWER, MAX_NICKNAME, MIN_PLAYERS, WRITING_SECONDS } from "./constants.js";
import { rankPlayers, tallyVotes } from "./scoring.js";

export type Clock = { now(): number; setTimeout(fn: () => void, ms: number): () => void };

export const realClock: Clock = {
  now: () => Date.now(),
  setTimeout(fn, ms) {
    // unref: a pending game timer alone never keeps the process alive
    // (the HTTP server does that), so tests and shutdown don't hang.
    const handle = setTimeout(fn, ms).unref();
    return () => clearTimeout(handle);
  },
};

export type Result = { ok: true } | { ok: false; error: string };
// rejoinToken is a secret for this player only (never in any game state):
// it is what lets a refreshed browser take its spot back.
export type JoinResult = { ok: true; playerId: string; rejoinToken: string } | { ok: false; error: string };
export type RejoinResult = { ok: true; replacedSocketId: string | null } | { ok: false; error: string };

// How long a disconnected host has to come back before someone else gets
// the host controls (so a game can't get stuck without a host).
export const HOST_GRACE_MS = 30_000;

// What gets saved: passed to the hooks below (socket.ts saves them to the DB).
export type RoundRecord = {
  roundNumber: number;
  questionText: string;
  turnPlayerId: string;
  answers: RevealedAnswer[];
  standings: Standing[]; // overall scores after this round
};
export type GameEndRecord = { standings: Standing[]; winnerNickname: string | null };

export type LiveGameOptions = {
  roomCode: string;
  hostAdminId: string;
  deck: Deck;
  clock?: Clock;
  onChange(): void; // something visible changed: re-send everyone's state
  onStart?(players: { playerId: string; nickname: string }[]): void;
  onRoundEnd?(round: RoundRecord): void;
  onGameEnd?(result: GameEndRecord): void;
};

type LivePlayer = {
  playerId: string;
  nickname: string;
  socketId: string | null; // null while disconnected
  rejoinToken: string;
  isHost: boolean;
  score: number;
  roundPoints: number;
};

const fail = (error: string) => ({ ok: false as const, error });

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class LiveGame {
  readonly roomCode: string;
  readonly hostAdminId: string;
  readonly deck: Deck;
  private clock: Clock;
  private onChange: () => void;
  private hooks: Pick<LiveGameOptions, "onStart" | "onRoundEnd" | "onGameEnd">;

  private phase: Phase = "lobby";
  private players: LivePlayer[] = [];
  private turnOrder: string[] = [];
  private roundIndex = -1; // 0-based; -1 before the game starts
  private turnPlayerId = "";
  private questionText = "";
  private timerEndsAt: number | null = null;
  private timedOut = false;
  private cancelTimer: (() => void) | null = null;
  private cancelHostTimer: (() => void) | null = null;
  private answers = new Map<string, { answerId: string; authorId: string; text: string }>(); // by author
  private choiceOrder: string[] = []; // answerIds, shuffled once per round
  private votes = new Map<string, string>(); // voterId -> answerId
  private results: { answers: RevealedAnswer[]; standings: Standing[] } | null = null;

  constructor(options: LiveGameOptions) {
    this.roomCode = options.roomCode;
    this.hostAdminId = options.hostAdminId;
    this.deck = options.deck;
    this.clock = options.clock ?? realClock;
    this.onChange = options.onChange;
    this.hooks = { onStart: options.onStart, onRoundEnd: options.onRoundEnd, onGameEnd: options.onGameEnd };
  }

  // Stop the timer (when the game is thrown away).
  dispose(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.cancelHostTimer?.();
    this.cancelHostTimer = null;
  }

  get currentPhase(): Phase {
    return this.phase;
  }

  // Every player id with an open connection, for socket.ts to broadcast to.
  connectedPlayers(): { playerId: string; socketId: string }[] {
    return this.players.filter((p) => p.socketId).map((p) => ({ playerId: p.playerId, socketId: p.socketId! }));
  }

  // The socket currently playing as this player (null while disconnected).
  socketOf(playerId: string): string | null {
    return this.find(playerId)?.socketId ?? null;
  }

  tokenOf(playerId: string): string | null {
    return this.find(playerId)?.rejoinToken ?? null;
  }

  // A refreshed or reconnected browser takes its spot back. It must know the
  // player's secret token; the player id alone is public.
  rejoin(playerId: string, token: unknown, socketId: string): RejoinResult {
    const player = this.find(playerId);
    if (!player || typeof token !== "string" || token !== player.rejoinToken) return fail("That game is no longer available");
    const replacedSocketId = player.socketId === socketId ? null : player.socketId;
    this.setConnected(playerId, socketId);
    return { ok: true, replacedSocketId };
  }

  // ---- lobby ----

  addPlayer(nickname: unknown, socketId: string, isHost = false): JoinResult {
    const name = typeof nickname === "string" ? nickname.trim() : "";
    if (!name) return fail("Enter a nickname");
    if (name.length > MAX_NICKNAME) return fail(`Nickname must be ${MAX_NICKNAME} characters or less`);
    if (this.phase !== "lobby") return fail("Game already in progress");
    // Someone whose tab closed can take their own spot back with their nickname.
    if (this.findByNickname(name)) return this.reclaim(name, socketId);

    const player: LivePlayer = { playerId: randomUUID(), nickname: name, socketId, rejoinToken: randomUUID(), isHost, score: 0, roundPoints: 0 };
    this.players.push(player);
    this.onChange();
    return { ok: true, playerId: player.playerId, rejoinToken: player.rejoinToken };
  }

  // Leaving the lobby removes you. If the host leaves, the game is over.
  removePlayer(playerId: string): void {
    const player = this.find(playerId);
    if (!player) return;
    if (this.phase !== "lobby") {
      this.setConnected(playerId, null);
      return;
    }
    this.players = this.players.filter((p) => p !== player);
    if (player.isHost) this.phase = "finished";
    this.onChange();
  }

  setConnected(playerId: string, socketId: string | null): void {
    const player = this.find(playerId);
    if (!player) return;
    player.socketId = socketId;
    if (player.isHost) this.watchHost(player);
    // Someone leaving may mean everyone left is now done.
    if (!this.advanceIfDone()) this.onChange();
  }

  // A disconnected host gets HOST_GRACE_MS to come back; after that the
  // host controls pass to the first connected player.
  private watchHost(host: LivePlayer): void {
    this.cancelHostTimer?.();
    this.cancelHostTimer = null;
    if (host.socketId || this.phase === "finished") return;
    this.cancelHostTimer = this.clock.setTimeout(() => {
      this.cancelHostTimer = null;
      const next = this.players.find((p) => p.socketId && p !== host);
      if (!host.isHost || host.socketId || !next || this.phase === "finished") return;
      host.isHost = false;
      next.isHost = true;
      this.onChange();
    }, HOST_GRACE_MS);
  }

  // A disconnected player can take their spot back by entering the room
  // code and the same nickname. They get a new token, so whatever browser
  // had the old one can't take the spot again.
  reclaim(nickname: unknown, socketId: string): JoinResult {
    const player = typeof nickname === "string" ? this.findByNickname(nickname.trim()) : undefined;
    if (!player) return fail("Game already in progress");
    if (player.socketId) return fail("Nickname already taken");
    player.rejoinToken = randomUUID();
    this.setConnected(player.playerId, socketId);
    return { ok: true, playerId: player.playerId, rejoinToken: player.rejoinToken };
  }

  start(byPlayerId: string): Result {
    if (!this.isHost(byPlayerId)) return fail("Only the host can do that");
    if (this.phase !== "lobby") return fail("Game already started");
    if (this.players.filter((p) => p.socketId).length < MIN_PLAYERS) return fail(`Need at least ${MIN_PLAYERS} players`);
    if (this.deck.questions.length === 0) return fail("This deck has no questions");

    this.players = this.players.filter((p) => p.socketId);
    this.turnOrder = shuffle(this.players.map((p) => p.playerId));
    this.hooks.onStart?.(this.players.map((p) => ({ playerId: p.playerId, nickname: p.nickname })));
    this.beginRound(0);
    return { ok: true };
  }

  submitAnswer(playerId: string, text: unknown): Result {
    if (this.phase !== "writing" || !this.find(playerId)) return fail("Not accepting answers right now");
    if (this.answers.has(playerId)) return fail("Already submitted");
    if (this.timedOut && playerId !== this.turnPlayerId) return fail("Time's up");
    const answer = typeof text === "string" ? text.trim() : "";
    if (!answer) return fail("Write an answer first");
    if (answer.length > MAX_ANSWER) return fail(`Answers must be ${MAX_ANSWER} characters or less`);

    this.answers.set(playerId, { answerId: randomUUID(), authorId: playerId, text: answer });
    if (!this.advanceIfDone()) this.onChange();
    return { ok: true };
  }

  submitVote(playerId: string, answerId: unknown): Result {
    if (this.phase !== "choosing" || !this.find(playerId)) return fail("Voting is closed");
    if (this.votes.has(playerId)) return fail("Already voted");
    const answer = [...this.answers.values()].find((a) => a.answerId === answerId);
    if (!answer) return fail("That answer doesn't exist");
    if (answer.authorId === playerId) return fail("You can't vote for your own answer");

    this.votes.set(playerId, answer.answerId);
    if (!this.advanceIfDone()) this.onChange();
    return { ok: true };
  }

  skipVoting(byPlayerId: string): Result {
    if (!this.isHost(byPlayerId)) return fail("Only the host can do that");
    if (this.phase !== "choosing") return fail("Not voting right now");
    this.endRound();
    return { ok: true };
  }

  nextQuestion(byPlayerId: string): Result {
    if (!this.isHost(byPlayerId)) return fail("Only the host can do that");
    if (this.phase !== "roundResults") return fail("Finish this round first");
    if (this.roundIndex + 1 < this.deck.questions.length) this.beginRound(this.roundIndex + 1);
    else this.finish();
    return { ok: true };
  }

  // Works in any phase. A round that wasn't scored yet doesn't count.
  endGame(byPlayerId: string): Result {
    if (!this.isHost(byPlayerId)) return fail("Only the host can do that");
    if (this.phase === "finished") return fail("The game is already over");
    this.finish();
    return { ok: true };
  }

  // ---- rounds ----

  private beginRound(index: number): void {
    this.roundIndex = index;
    // Whoever is next in turn order, skipping anyone who has left.
    const n = this.turnOrder.length;
    const order = Array.from({ length: n }, (_, k) => this.turnOrder[(index + k) % n]);
    this.turnPlayerId = order.find((id) => this.find(id)?.socketId) ?? order[0];
    const turnPlayer = this.find(this.turnPlayerId)!;
    this.questionText = this.deck.questions[index].text.replaceAll("{player}", turnPlayer.nickname);
    for (const p of this.players) p.roundPoints = 0;
    this.answers.clear();
    this.votes.clear();
    this.choiceOrder = [];
    this.results = null;

    this.phase = "writing";
    this.timedOut = false;
    this.timerEndsAt = this.clock.now() + WRITING_SECONDS * 1000;
    this.cancelTimer?.();
    this.cancelTimer = this.clock.setTimeout(() => this.onTimeUp(), WRITING_SECONDS * 1000);
    this.onChange();
  }

  private onTimeUp(): void {
    this.cancelTimer = null;
    if (this.phase !== "writing") return;
    this.timedOut = true;
    if (!this.advanceIfDone()) this.onChange();
  }

  // Moves to the next phase if everyone who still counts is done.
  // Returns true if it moved (the new phase has already called onChange).
  private advanceIfDone(): boolean {
    if (this.phase === "writing" && this.writingDone()) {
      this.beginChoosing();
      return true;
    }
    if (this.phase === "choosing" && this.choosingDone()) {
      this.endRound();
      return true;
    }
    return false;
  }

  // The turn player must answer (no timer for them) unless they've left.
  // Everyone else must answer too, unless time is up or they're disconnected.
  private writingDone(): boolean {
    if (!this.answers.has(this.turnPlayerId) && this.find(this.turnPlayerId)?.socketId) return false;
    if (this.timedOut) return true;
    return this.players.every((p) => p.playerId === this.turnPlayerId || !p.socketId || this.answers.has(p.playerId));
  }

  // Every connected player who has something to vote for has voted.
  private choosingDone(): boolean {
    return this.players.every((p) => {
      if (!p.socketId || this.votes.has(p.playerId)) return true;
      const canVote = [...this.answers.values()].some((a) => a.authorId !== p.playerId);
      return !canVote;
    });
  }

  private beginChoosing(): void {
    this.cancelTimer?.();
    this.cancelTimer = null;
    this.timerEndsAt = null;
    this.choiceOrder = shuffle([...this.answers.values()].map((a) => a.answerId));
    this.phase = "choosing";
    if (!this.advanceIfDone()) this.onChange();
  }

  private endRound(): void {
    const answers = [...this.answers.values()];
    const points = tallyVotes(this.votes, answers);
    for (const p of this.players) {
      p.roundPoints = points.get(p.playerId) ?? 0;
      p.score += p.roundPoints;
    }
    const voteCount = (answerId: string) => [...this.votes.values()].filter((v) => v === answerId).length;
    const revealed: RevealedAnswer[] = this.choiceOrder.map((answerId) => {
      const a = answers.find((x) => x.answerId === answerId)!;
      return {
        answerId,
        text: a.text,
        authorId: a.authorId,
        authorNickname: this.find(a.authorId)?.nickname ?? "?",
        votes: voteCount(answerId),
        isTurnPlayerAnswer: a.authorId === this.turnPlayerId,
      };
    });
    this.results = { answers: revealed, standings: this.standings() };
    this.phase = "roundResults";
    this.hooks.onRoundEnd?.({
      roundNumber: this.roundIndex + 1,
      questionText: this.questionText,
      turnPlayerId: this.turnPlayerId,
      answers: revealed,
      standings: this.results.standings,
    });
    this.onChange();
  }

  private finish(): void {
    const wasStarted = this.roundIndex >= 0;
    this.dispose();
    this.timerEndsAt = null;
    // An unscored round (ended mid-writing/choosing) doesn't count.
    if (this.phase !== "roundResults") for (const p of this.players) p.roundPoints = 0;
    const standings = this.standings();
    this.results = { answers: this.phase === "roundResults" ? this.results?.answers ?? [] : [], standings };
    this.phase = "finished";
    if (wasStarted) {
      const winners = standings.filter((s) => s.place === 1).map((s) => s.nickname);
      this.hooks.onGameEnd?.({ standings, winnerNickname: winners.length ? winners.join(" & ") : null });
    }
    this.onChange();
  }

  private standings(): Standing[] {
    return rankPlayers(this.players.map((p) => ({ playerId: p.playerId, nickname: p.nickname, score: p.score, roundPoints: p.roundPoints })));
  }

  // ---- what each player sees ----

  stateFor(playerId: string): GameState {
    const me = this.find(playerId);
    const players: PublicPlayer[] = this.players.map((p) => ({
      playerId: p.playerId,
      nickname: p.nickname,
      score: p.score,
      isHost: p.isHost,
      isConnected: p.socketId !== null,
      hasSubmitted: this.answers.has(p.playerId),
      hasVoted: this.votes.has(p.playerId),
    }));
    const inRound = this.phase !== "lobby" && this.roundIndex >= 0;
    return {
      roomCode: this.roomCode,
      phase: this.phase,
      deckId: this.deck.id,
      deckTitle: this.deck.title,
      you: { playerId, isHost: me?.isHost ?? false },
      players,
      round: inRound
        ? {
            number: this.roundIndex + 1,
            total: this.deck.questions.length,
            questionText: this.questionText,
            turnPlayerId: this.turnPlayerId,
            timerEndsAt: this.timerEndsAt,
          }
        : null,
      choices:
        this.phase === "choosing"
          ? this.choiceOrder.map((answerId) => {
              const a = [...this.answers.values()].find((x) => x.answerId === answerId)!;
              return { answerId, text: a.text, isYours: a.authorId === playerId };
            })
          : [],
      results: this.phase === "roundResults" || this.phase === "finished" ? this.results : null,
    };
  }

  // ---- helpers ----

  private find(playerId: string): LivePlayer | undefined {
    return this.players.find((p) => p.playerId === playerId);
  }

  private findByNickname(nickname: string): LivePlayer | undefined {
    const lower = nickname.toLowerCase();
    return this.players.find((p) => p.nickname.toLowerCase() === lower);
  }

  private isHost(playerId: string): boolean {
    return this.find(playerId)?.isHost ?? false;
  }
}
