// =====================================================================
// api.ts: every HTTP call to the server (used with TanStack Query)
// =====================================================================

import type { Admin, Deck, DeckSummary, GameSummary, SavedGame } from "./types";

export const SERVER_URL = import.meta.env.VITE_SERVER_URL ?? "http://localhost:3001";
export const TOKEN_KEY = "copycat.token";

// Thrown for any non-OK response, carrying the server's message.
export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;
  constructor(status: number, message: string, errors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// fetch + JSON + the login token + error handling, in one place.
export async function apiFetch<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = {};
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) headers.Authorization = `Bearer ${token}`;
  if (init.body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${SERVER_URL}/api${path}`, {
      method: init.method ?? "GET",
      headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new ApiError(0, "Can't reach the server. Is it running?");
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ApiError(response.status, data?.message ?? `Request failed (${response.status})`, data?.errors);
  }
  return data as T;
}

// ---- decks ----
export const fetchDecks = () => apiFetch<DeckSummary[]>("/decks");
export const fetchDeckById = (id: string) => apiFetch<Deck>(`/decks/${encodeURIComponent(id)}`);

// ---- auth ----
export type AuthResponse = { token: string; admin: Admin };
export const loginRequest = (login: string, password: string) =>
  apiFetch<AuthResponse>("/auth/login", { method: "POST", body: { login, password } });
export const signupRequest = (username: string, email: string, password: string) =>
  apiFetch<AuthResponse>("/auth/signup", { method: "POST", body: { username, email, password } });
export const fetchMe = () => apiFetch<{ admin: Admin }>("/auth/me");

export type DeckInput = { title: string; topic: string; description: string; questions: string[] };
export const createDeckRequest = (input: DeckInput) => apiFetch<Deck>("/decks", { method: "POST", body: input });
export const updateDeckRequest = (id: string, input: DeckInput) =>
  apiFetch<void>(`/decks/${encodeURIComponent(id)}`, { method: "PUT", body: input });
export const duplicateDeckRequest = (id: string) =>
  apiFetch<Deck>(`/decks/${encodeURIComponent(id)}/duplicate`, { method: "POST" });
export const deleteDeckRequest = (id: string) => apiFetch<void>(`/decks/${encodeURIComponent(id)}`, { method: "DELETE" });

// ---- game history ----
export const fetchGames = () => apiFetch<GameSummary[]>("/games");
export const fetchGame = (id: string) => apiFetch<SavedGame>(`/games/${encodeURIComponent(id)}`);
