// Copy of parseQuestionText in server/src/decks/validate.ts. Keep in sync.
// One question per line. Blank lines are skipped, and "1." / "2)"
// numbering at the start of a line is removed.
export function parseQuestionText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^\d+[.)]\s*/, "").trim())
    .filter(Boolean);
}

export const LIMITS = { title: 60, description: 120, question: 200 } as const;
