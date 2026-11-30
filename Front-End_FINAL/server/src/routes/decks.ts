// =====================================================================
// routes/decks.ts: the /api/decks routes
// =====================================================================
// A Router is a mini Express app. index.ts mounts it at "/api/decks", so a
// path of "/" here means /api/decks and "/:id" means /api/decks/:id.
// ---------------------------------------------------------------------

// 1. IMPORTS
//    - Router from "express"
//    - your `decks` array from "../data/decks.js"

// 2. CREATE THE ROUTER
//    - const router = Router()

// 3. GET /   (list decks)
//    - Read an optional topic from req.query.topic.
//    - If there's a topic, send only the decks with that topic.
//      Otherwise send all of them.
//    - The list page doesn't need every question. Consider sending each deck
//      with a questionCount instead of the full questions array (DeckCard
//      only shows the count).
//    - res.json(...) sends the data back as JSON.

// 4. GET /:id   (one deck with its questions)
//    - Read the id from req.params.id.
//    - Find the matching deck.
//    - Not found -> res.status(404).json({ message: "Deck not found" })
//      The 404 makes TanStack Query treat it as an error, so your
//      error state shows.
//    - Found -> res.json(deck)

// 5. EXPORT
//    - export default router

// LATER (step 5, auth): POST /, PUT /:id, DELETE /:id, POST /:id/import,
// protected by JWT middleware plus an ownership check.
