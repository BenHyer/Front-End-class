// =====================================================================
// routes/decks.ts: the /api/decks routes
// =====================================================================
// Mounted at "/api/decks" in app.ts, so "/" here is /api/decks.
// Handlers are async: Express 5 sends rejected promises to the error
// handler in app.ts, so a DB error becomes a 500 instead of a crash.
// ---------------------------------------------------------------------

import { Router } from "express";
import { getDeck, listDecks } from "../db/decksRepo.js";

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

export default router;
