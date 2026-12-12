// =====================================================================
// types.ts: data shapes shared by the API, the live game and the client
// =====================================================================
// Copycat/src/types.ts mirrors this file. Keep them in sync.
// ---------------------------------------------------------------------

export type Question = { id: string; text: string; order: number };

export type DeckSummary = {
  id: string;
  title: string;
  topic: string; // one of CATEGORIES (decks/validate.ts)
  description: string; // "" when there is none
  isDefault: boolean;
  ownerId: string | null; // null for default decks
  questionCount: number;
};

export type Deck = Omit<DeckSummary, "questionCount"> & { questions: Question[] };

// ---- live game ----

export type Phase = "lobby" | "writing" | "choosing" | "roundResults" | "finished";

export type PublicPlayer = {
  playerId: string;
  nickname: string;
  score: number;
  isHost: boolean;
  isConnected: boolean;
  hasSubmitted: boolean;
  hasVoted: boolean;
};

export type Standing = { playerId: string; nickname: string; score: number; roundPoints: number; place: number };

export type RevealedAnswer = {
  answerId: string;
  text: string;
  authorId: string;
  authorNickname: string;
  votes: number;
  isTurnPlayerAnswer: boolean;
};

// What one player's screen needs. Built per player, so it never contains
// anything that player isn't allowed to see yet.
export type GameState = {
  roomCode: string;
  phase: Phase;
  deckId: string;
  deckTitle: string;
  you: { playerId: string; isHost: boolean };
  players: PublicPlayer[];
  round: { number: number; total: number; questionText: string; turnPlayerId: string; timerEndsAt: number | null } | null;
  choices: { answerId: string; text: string; isYours: boolean }[]; // only in choosing; anonymous
  results: { answers: RevealedAnswer[]; standings: Standing[] } | null; // roundResults and finished
};
