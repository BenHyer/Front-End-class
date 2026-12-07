// =====================================================================
// validate.ts: checking deck input and parsing imported question text
// =====================================================================
// Copycat/src/lib/parseQuestionText.ts is a copy of parseQuestionText
// for the Deck Editor. Keep them in sync.
// ---------------------------------------------------------------------

export const LIMITS = { title: 60, topic: 30, question: 200 } as const;

export type DeckInput = { title: string; topic: string; questions: string[] };
export type ValidationResult = { ok: true; value: DeckInput } | { ok: false; errors: Record<string, string> };

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function validateDeckInput(body: unknown): ValidationResult {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const title = str(input.title);
  const topic = str(input.topic);
  const questions = Array.isArray(input.questions) ? input.questions.map(str).filter(Boolean) : [];

  const errors: Record<string, string> = {};
  if (!title) errors.title = "Title is required";
  else if (title.length > LIMITS.title) errors.title = `Title must be ${LIMITS.title} characters or less`;
  if (!topic) errors.topic = "Topic is required";
  else if (topic.length > LIMITS.topic) errors.topic = `Topic must be ${LIMITS.topic} characters or less`;
  if (questions.length === 0) errors.questions = "Add at least one question";
  else if (questions.some((q) => q.length > LIMITS.question))
    errors.questions = `Questions must be ${LIMITS.question} characters or less`;

  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value: { title, topic, questions } };
}

// One question per line. Blank lines are skipped, and "1." / "2)" numbering
// at the start of a line is removed.
export function parseQuestionText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^\d+[.)]\s*/, "").trim())
    .filter(Boolean);
}
