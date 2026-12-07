// =====================================================================
// scoring.ts: pure scoring rules (no sockets, no timers)
// =====================================================================

import type { Standing } from "../types.js";

// votes: voterId -> answerId. Returns authorId -> points (1 per vote).
// Every author is in the result, even with 0 points.
export function tallyVotes(
  votes: Map<string, string>,
  answers: { answerId: string; authorId: string }[]
): Map<string, number> {
  const points = new Map(answers.map((a) => [a.authorId, 0]));
  const authorOf = new Map(answers.map((a) => [a.answerId, a.authorId]));
  for (const answerId of votes.values()) {
    const author = authorOf.get(answerId);
    if (author !== undefined) points.set(author, (points.get(author) ?? 0) + 1);
  }
  return points;
}

// Highest score first; ties share a place (1, 1, 3) and are ordered by nickname.
export function rankPlayers(players: Omit<Standing, "place">[]): Standing[] {
  const sorted = [...players].sort((a, b) => b.score - a.score || a.nickname.localeCompare(b.nickname));
  return sorted.map((p, i) => {
    const firstWithScore = sorted.findIndex((q) => q.score === p.score);
    return { ...p, place: firstWithScore === i ? i + 1 : firstWithScore + 1 };
  });
}
