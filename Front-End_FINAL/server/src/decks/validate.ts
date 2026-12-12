// =====================================================================
// validate.ts: checking deck input and parsing imported question text
// =====================================================================
// The client keeps copies for the Deck Editor: CATEGORIES in
// Copycat/src/lib/categories.ts, LIMITS and parseQuestionText in
// Copycat/src/lib/parseQuestionText.ts. Keep them in sync.
// ---------------------------------------------------------------------

export const LIMITS = { title: 60, description: 120, question: 200 } as const;

// A deck's topic is one of these (the UI calls it "Category"). A fixed list
// means several decks share each one, so filtering by it actually groups them.
export const CATEGORIES = ["Busted", "Behind Closed Doors", "What If", "Friends & Dating", "Other"] as const;

export type DeckInput = { title: string; topic: string; description: string; questions: string[] };
export type ValidationResult = { ok: true; value: DeckInput } | { ok: false; errors: Record<string, string> };

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const isCategory = (value: string) => (CATEGORIES as readonly string[]).includes(value);

export function validateDeckInput(body: unknown): ValidationResult {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const title = str(input.title);
  const topic = str(input.topic);
  const description = str(input.description);
  const questions = Array.isArray(input.questions) ? input.questions.map(str).filter(Boolean) : [];

  const errors: Record<string, string> = {};
  if (!title) errors.title = "Title is required";
  else if (title.length > LIMITS.title) errors.title = `Title must be ${LIMITS.title} characters or less`;
  if (!isCategory(topic)) errors.topic = "Choose a category";
  if (description.length > LIMITS.description)
    errors.description = `Description must be ${LIMITS.description} characters or less`;
  if (questions.length === 0) errors.questions = "Add at least one question";
  else if (questions.some((q) => q.length > LIMITS.question))
    errors.questions = `Questions must be ${LIMITS.question} characters or less`;

  return Object.keys(errors).length > 0
    ? { ok: false, errors }
    : { ok: true, value: { title, topic, description, questions } };
}

// One question per line. Blank lines are skipped, and "1." / "2)" numbering
// at the start of a line is removed.
export function parseQuestionText(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().replace(/^\d+[.)]\s*/, "").trim())
    .filter(Boolean);
}
