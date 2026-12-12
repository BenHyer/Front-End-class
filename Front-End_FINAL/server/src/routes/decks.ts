// =====================================================================
// routes/decks.ts: the /api/decks routes
// =====================================================================
// Mounted at "/api/decks" in app.ts, so "/" here is /api/decks.
// Handlers are async: Express 5 sends rejected promises to the error
// handler in app.ts, so a DB error becomes a 500 instead of a crash.
//
// Reading is public. Writing needs a login (requireAuth -> 401), and only
// the deck's owner may change it (403). Default decks can't be changed.
// ---------------------------------------------------------------------

import { Router, type Request, type Response } from "express";
import { appendQuestions, createDeck, deleteDeck, getDeck, listDecks, updateDeck } from "../db/decksRepo.js";
import { requireAuth } from "../auth/requireAuth.js";
import { LIMITS, parseQuestionText, validateDeckInput } from "../decks/validate.js";
import type { Deck } from "../types.js";

const router = Router();

// GET /api/decks?topic=Movies  -> list (with questionCount, no questions)
router.get("/", async (req, res) => {
  const topic = typeof req.query.topic === "string" ? req.query.topic : undefined;
  res.json(await listDecks(topic));
});

// GET /api/decks/:id  -> one deck with its questions
router.get("/:id", async (req, res) => {
  const deck = await getDeck(req.params.id);
  if (!deck) {
    res.status(404).json({ message: "Deck not found" });
    return;
  }
  res.json(deck);
});

// Loads the deck and checks the caller may change it. Sends the error
// response itself and returns null if not.
async function loadOwnedDeck(req: Request, res: Response): Promise<Deck | null> {
  const deck = await getDeck(String(req.params.id));
  if (!deck) {
    res.status(404).json({ message: "Deck not found" });
    return null;
  }
  if (deck.isDefault || deck.ownerId !== req.admin!.id) {
    res.status(403).json({ message: "You can only change your own decks" });
    return null;
  }
  return deck;
}

// POST /api/decks  { title, topic, questions[] } -> 201 Deck
router.post("/", requireAuth, async (req, res) => {
  const result = validateDeckInput(req.body);
  if (!result.ok) {
    res.status(400).json({ message: "Please fix the errors", errors: result.errors });
    return;
  }
  res.status(201).json(await createDeck(req.admin!.id, result.value));
});

// PUT /api/decks/:id  { title, topic, questions[] } -> 204
router.put("/:id", requireAuth, async (req, res) => {
  if (!(await loadOwnedDeck(req, res))) return;
  const result = validateDeckInput(req.body);
  if (!result.ok) {
    res.status(400).json({ message: "Please fix the errors", errors: result.errors });
    return;
  }
  await updateDeck(String(req.params.id), result.value);
  res.sendStatus(204);
});

// DELETE /api/decks/:id -> 204
router.delete("/:id", requireAuth, async (req, res) => {
  if (!(await loadOwnedDeck(req, res))) return;
  await deleteDeck(String(req.params.id));
  res.sendStatus(204);
});

// POST /api/decks/:id/import  { text } -> the updated Deck
router.post("/:id/import", requireAuth, async (req, res) => {
  if (!(await loadOwnedDeck(req, res))) return;
  const questions = parseQuestionText(typeof req.body?.text === "string" ? req.body.text : "");
  if (questions.length === 0) {
    res.status(400).json({ message: "No questions found" });
    return;
  }
  if (questions.some((q) => q.length > LIMITS.question)) {
    res.status(400).json({ message: `Questions must be ${LIMITS.question} characters or less` });
    return;
  }
  res.json(await appendQuestions(String(req.params.id), questions));
});

// POST /api/decks/:id/duplicate -> 201 a copy of any deck, owned by the caller
router.post("/:id/duplicate", requireAuth, async (req, res) => {
  const deck = await getDeck(String(req.params.id));
  if (!deck) {
    res.status(404).json({ message: "Deck not found" });
    return;
  }
  const title = `Copy of ${deck.title}`.slice(0, LIMITS.title);
  const copy = await createDeck(req.admin!.id, {
    title,
    topic: deck.topic,
    description: deck.description,
    questions: deck.questions.map((q) => q.text),
  });
  res.status(201).json(copy);
});

export default router;
