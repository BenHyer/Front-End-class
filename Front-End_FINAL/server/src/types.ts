// =====================================================================
// types.ts: data shapes shared by the API, the live game and the client
// =====================================================================
// Copycat/src/types.ts mirrors this file. Keep them in sync.
// ---------------------------------------------------------------------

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
