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
import type { Deck, GameState, Phase, PublicPlayer } from "../types.js";
import { MAX_NICKNAME, MIN_PLAYERS, WRITING_SECONDS } from "./constants.js";

export type Clock = { now(): number; setTimeout(fn: () => void, ms: number): () => void };

export const realClock: Clock = {
  now: () => Date.now(),
  setTimeout(fn, ms) {
    const handle = setTimeout(fn, ms);
    return () => clearTimeout(handle);
  },
};

export type Result = { ok: true } | { ok: false; error: string };
export type JoinResult = { ok: true; playerId: string } | { ok: false; error: string };

export type LiveGameOptions = {
  roomCode: string;
  hostAdminId: string;
  deck: Deck;
  clock?: Clock;
  onChange(): void;
};

type LivePlayer = {
  playerId: string;
  nickname: string;
  socketId: string | null; // null while disconnected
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

  private phase: Phase = "lobby";
  private players: LivePlayer[] = [];
  private turnOrder: string[] = [];
  private roundIndex = -1; // 0-based; -1 before the game starts
  private turnPlayerId = "";
  private questionText = "";
  private timerEndsAt: number | null = null;
  private cancelTimer: (() => void) | null = null;

  constructor(options: LiveGameOptions) {
    this.roomCode = options.roomCode;
    this.hostAdminId = options.hostAdminId;
    this.deck = options.deck;
    this.clock = options.clock ?? realClock;
    this.onChange = options.onChange;
  }

  get currentPhase(): Phase {
    return this.phase;
  }

  // Every player id with an open connection, for socket.ts to broadcast to.
  connectedPlayers(): { playerId: string; socketId: string }[] {
    return this.players.filter((p) => p.socketId).map((p) => ({ playerId: p.playerId, socketId: p.socketId! }));
  }

  hasPlayer(playerId: string): boolean {
    return this.players.some((p) => p.playerId === playerId);
  }

  // ---- lobby ----

  addPlayer(nickname: unknown, socketId: string, isHost = false): JoinResult {
    const name = typeof nickname === "string" ? nickname.trim() : "";
    if (!name) return fail("Enter a nickname");
    if (name.length > MAX_NICKNAME) return fail(`Nickname must be ${MAX_NICKNAME} characters or less`);
    if (this.phase !== "lobby") return fail("Game already in progress");
    if (this.findByNickname(name)) return fail("Nickname already taken");

    const player: LivePlayer = { playerId: randomUUID(), nickname: name, socketId, isHost, score: 0, roundPoints: 0 };
    this.players.push(player);
    this.onChange();
    return { ok: true, playerId: player.playerId };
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
    this.onChange();
  }

  // After the game starts, a disconnected player can take their spot back
  // by entering the room code and the same nickname.
  reclaim(nickname: unknown, socketId: string): JoinResult {
    const player = typeof nickname === "string" ? this.findByNickname(nickname.trim()) : undefined;
    if (!player) return fail("Game already in progress");
    if (player.socketId) return fail("Nickname already taken");
    player.socketId = socketId;
    this.onChange();
    return { ok: true, playerId: player.playerId };
  }

  start(byPlayerId: string): Result {
    if (!this.isHost(byPlayerId)) return fail("Only the host can do that");
    if (this.phase !== "lobby") return fail("Game already started");
    if (this.players.filter((p) => p.socketId).length < MIN_PLAYERS) return fail(`Need at least ${MIN_PLAYERS} players`);
    if (this.deck.questions.length === 0) return fail("This deck has no questions");

    this.players = this.players.filter((p) => p.socketId);
    this.turnOrder = shuffle(this.players.map((p) => p.playerId));
    this.beginRound(0);
    return { ok: true };
  }

  // ---- rounds ----

  private beginRound(index: number): void {
    this.roundIndex = index;
    this.turnPlayerId = this.turnOrder[index % this.turnOrder.length];
    const turnPlayer = this.find(this.turnPlayerId)!;
    this.questionText = this.deck.questions[index].text.replaceAll("{player}", turnPlayer.nickname);
    for (const p of this.players) p.roundPoints = 0;

    this.phase = "writing";
    this.timerEndsAt = this.clock.now() + WRITING_SECONDS * 1000;
    this.cancelTimer?.();
    this.cancelTimer = this.clock.setTimeout(() => this.onChange(), WRITING_SECONDS * 1000);
    this.onChange();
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
      hasSubmitted: false,
      hasVoted: false,
    }));
    const inRound = this.phase !== "lobby" && this.roundIndex >= 0;
    return {
      roomCode: this.roomCode,
      phase: this.phase,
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
      choices: [],
      results: null,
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
