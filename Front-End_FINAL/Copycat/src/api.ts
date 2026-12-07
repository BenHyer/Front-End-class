import type { Deck, DeckSummary } from "./types";

const API_BASE_URL = "http://localhost:3001/api";

export async function fetchDecks(): Promise<DeckSummary[]> {
  const response = await fetch(`${API_BASE_URL}/decks`);
  if (!response.ok) {
    throw new Error("Failed to fetch decks");
  }
  return response.json();
}

export async function fetchDeckById(Id: string): Promise<Deck> {
    const response = await fetch(`${API_BASE_URL}/decks/${Id}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch deck with id ${Id}`);
    }
    return response.json();
}

