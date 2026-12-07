// =====================================================================
// app.ts: builds the Express app + Socket.IO server (without listening)
// =====================================================================
// index.ts calls this and listens on port 3001. Tests call it and listen
// on a random port, so they don't need a separately running server.
// ---------------------------------------------------------------------

import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import { createServer, type Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import decksRouter from "./routes/decks.js";
import authRouter from "./routes/auth.js";
import gamesRouter from "./routes/games.js";
import setupSocket from "./socket.js";

export const CLIENT_URL = process.env.CLIENT_URL ?? "http://localhost:5173";

export function createAppServer(): { httpServer: HttpServer; io: Server } {
  const app = express();
  app.use(cors({ origin: CLIENT_URL }));
  app.use(express.json());

  app.use("/api/auth", authRouter);
  app.use("/api/decks", decksRouter);
  app.use("/api/games", gamesRouter);
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  // Last: turns any thrown/rejected error into a JSON 500.
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ message: "Something went wrong" });
  };
  app.use(onError);

  const httpServer = createServer(app);
  const io = new Server(httpServer, { cors: { origin: CLIENT_URL } });
  setupSocket(io);

  return { httpServer, io };
}
