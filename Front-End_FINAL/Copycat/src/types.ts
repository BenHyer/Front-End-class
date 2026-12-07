// Mirrors server/src/types.ts. Keep them in sync.

export type Question = { id: string; text: string; order: number };

export type DeckSummary = {
  id: string;
  title: string;
  topic: string;
  isDefault: boolean;
  ownerId: string | null; // null for default decks
  questionCount: number;
};

export type Deck = Omit<DeckSummary, "questionCount"> & { questions: Question[] };


export type Admin = { id: string; username: string; email: string };

// ---- live game (mirrors server/src/types.ts) ----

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

export type GameState = {
  roomCode: string;
  phase: Phase;
  deckId: string;
  deckTitle: string;
  you: { playerId: string; isHost: boolean };
  players: PublicPlayer[];
  round: { number: number; total: number; questionText: string; turnPlayerId: string; timerEndsAt: number | null } | null;
  choices: { answerId: string; text: string; isYours: boolean }[];
  results: { answers: RevealedAnswer[]; standings: Standing[] } | null;
};
