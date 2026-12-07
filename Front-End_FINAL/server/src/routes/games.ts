// =====================================================================
// routes/games.ts: /api/games (Game History). Hosts only see their own.
// =====================================================================

import { Router } from "express";
import { requireAuth } from "../auth/requireAuth.js";
import { getGame, listGames } from "../db/gamesRepo.js";

const router = Router();
router.use(requireAuth);

// GET /api/games -> the logged-in admin's games, newest first
router.get("/", async (req, res) => {
  res.json(await listGames(req.admin!.id));
});

// GET /api/games/:id -> rounds, answers, votes, and the final leaderboard
router.get("/:id", async (req, res) => {
  const game = await getGame(String(req.params.id));
  if (!game) {
    res.status(404).json({ message: "Game not found" });
    return;
  }
  if (game.hostId !== req.admin!.id) {
    res.status(403).json({ message: "You can only view games you hosted" });
    return;
  }
  res.json(game);
});

export default router;
