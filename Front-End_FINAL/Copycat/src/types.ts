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

export type Player = {
  playerId: string;
  socketId: string;
  nickname: string;
};

export type Admin = { id: string; username: string; email: string };
