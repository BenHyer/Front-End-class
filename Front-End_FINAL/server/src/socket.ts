// =====================================================================
// socket.ts: Socket.IO events <-> LiveGame
// =====================================================================
// This file only routes messages. The rules live in game/LiveGame.ts.
//
// Every request from a client carries an ack callback and gets back
//   { ok: true, ... }  or  { ok: false, error: "message to show" }
// Whenever a game changes, each connected player receives "gameState"
// with only what THEY are allowed to see (LiveGame.stateFor).
// ---------------------------------------------------------------------

import type { Server, Socket } from "socket.io";
import { LiveGame } from "./game/LiveGame.js";
import { generateRoomCode } from "./game/roomCodes.js";
import { verifyToken } from "./auth/tokens.js";
import { getDeck } from "./db/decksRepo.js";
import { createRecorder } from "./db/gameRecorder.js";

type Reply = { ok: boolean; [key: string]: unknown };
type Ack = (reply: Reply) => void;

// Finished games stay around a little so players can read the results.
const FINISHED_GAME_TTL_MS = 10 * 60 * 1000;

const games = new Map<string, LiveGame>();

const str = (value: unknown) => (typeof value === "string" ? value : "");
const field = (payload: unknown, key: string): unknown =>
  payload && typeof payload === "object" ? (payload as Record<string, unknown>)[key] : undefined;

export default function setupSocket(io: Server) {
  function broadcast(game: LiveGame) {
    for (const { playerId, socketId } of game.connectedPlayers()) {
      io.to(socketId).emit("gameState", game.stateFor(playerId));
    }
  }

  function scheduleCleanup(game: LiveGame) {
    setTimeout(() => {
      if (games.get(game.roomCode) === game) {
        game.dispose();
        games.delete(game.roomCode);
      }
    }, FINISHED_GAME_TTL_MS).unref();
  }

  function createLiveGame(roomCode: string, hostAdminId: string, deck: NonNullable<Awaited<ReturnType<typeof getDeck>>>) {
    let cleanupScheduled = false;
    const game: LiveGame = new LiveGame({
      roomCode,
      hostAdminId,
      deck,
      ...createRecorder(hostAdminId, deck).hooks, // saves results as the game is played
      onChange: () => {
        broadcast(game);
        if (game.currentPhase === "finished" && !cleanupScheduled) {
          cleanupScheduled = true;
          scheduleCleanup(game);
        }
      },
    });
    return game;
  }

  io.on("connection", (socket: Socket) => {
    // Wrap a handler: always answer the ack, never crash the server.
    function on(event: string, handler: (payload: unknown) => Reply | Promise<Reply>) {
      socket.on(event, async (payload: unknown, ack?: unknown) => {
        const reply: Ack = typeof ack === "function" ? (ack as Ack) : () => {};
        try {
          reply(await handler(payload));
        } catch (err) {
          console.error(`socket "${event}" failed:`, err);
          reply({ ok: false, error: "Something went wrong" });
        }
      });
    }

    // The game and player this socket is playing as, if any. A socket that
    // was replaced by a rejoin (e.g. after a refresh) no longer counts.
    function current(): { game: LiveGame; playerId: string } | null {
      const game = games.get(socket.data.roomCode);
      return game && game.socketOf(socket.data.playerId) === socket.id ? { game, playerId: socket.data.playerId } : null;
    }

    function remember(roomCode: string, playerId: string) {
      socket.data.roomCode = roomCode;
      socket.data.playerId = playerId;
    }

    on("createGame", async (payload) => {
      const admin = verifyToken(field(payload, "token"));
      if (!admin) return { ok: false, error: "Please log in" };
      if (current()) return { ok: false, error: "Already in a game" };
      const deck = await getDeck(str(field(payload, "deckId")));
      if (!deck) return { ok: false, error: "Deck not found" };

      const roomCode = generateRoomCode(new Set(games.keys()));
      const game = createLiveGame(roomCode, admin.id, deck);
      games.set(roomCode, game);
      const nickname = str(field(payload, "nickname")).trim() || admin.username;
      const joined = game.addPlayer(nickname.slice(0, 20), socket.id, true);
      if (!joined.ok) {
        games.delete(roomCode);
        return joined;
      }
      remember(roomCode, joined.playerId);
      return { ok: true, roomCode, playerId: joined.playerId, rejoinToken: joined.rejoinToken };
    });

    on("joinRoom", (payload) => {
      const roomCode = str(field(payload, "roomCode")).trim().toUpperCase();
      const nickname = field(payload, "nickname");
      if (!roomCode || typeof nickname !== "string") return { ok: false, error: "Enter a room code and nickname" };
      if (current()) return { ok: false, error: "Already in a game" };
      const game = games.get(roomCode);
      if (!game) return { ok: false, error: "Room not found" };
      if (game.currentPhase === "finished") return { ok: false, error: "That game is over" };

      // Lobby: a new player. Started: take back a disconnected player's spot.
      // Either way the player is stored with socket.id, so the broadcast
      // that follows already reaches this socket.
      const result = game.currentPhase === "lobby" ? game.addPlayer(nickname, socket.id) : game.reclaim(nickname, socket.id);
      if (!result.ok) return result;
      remember(roomCode, result.playerId);
      return { ok: true, roomCode, playerId: result.playerId, rejoinToken: result.rejoinToken };
    });

    // After a refresh or a dropped connection: the browser still has the
    // room code, player id and that player's private rejoin token, so put
    // this new socket back in that spot.
    on("rejoinRoom", (payload) => {
      const roomCode = str(field(payload, "roomCode")).trim().toUpperCase();
      const playerId = str(field(payload, "playerId"));
      const game = games.get(roomCode);
      if (!game) return { ok: false, error: "That game is no longer available" };
      if (current() && socket.data.playerId !== playerId) return { ok: false, error: "Already in a game" };

      // Replaces any older socket and re-sends everyone's state.
      const result = game.rejoin(playerId, field(payload, "rejoinToken"), socket.id);
      if (!result.ok) return result;
      remember(roomCode, playerId);
      // e.g. a duplicated tab took over: tell the old tab it's no longer playing.
      if (result.replacedSocketId) io.to(result.replacedSocketId).emit("replaced");
      return { ok: true, roomCode, playerId };
    });

    // Actions for a player who is already in a game.
    function action(event: string, run: (game: LiveGame, playerId: string, payload: unknown) => Reply) {
      on(event, (payload) => {
        const ctx = current();
        if (!ctx) return { ok: false, error: "You're not in a game" };
        return run(ctx.game, ctx.playerId, payload);
      });
    }

    action("startGame", (game, id) => game.start(id));
    action("submitAnswer", (game, id, payload) => game.submitAnswer(id, field(payload, "text")));
    action("submitVote", (game, id, payload) => game.submitVote(id, field(payload, "answerId")));
    action("skipVoting", (game, id) => game.skipVoting(id));
    action("nextQuestion", (game, id) => game.nextQuestion(id));
    action("endGame", (game, id) => game.endGame(id));
    action("leaveGame", (game, id) => {
      game.removePlayer(id);
      socket.data.roomCode = undefined;
      socket.data.playerId = undefined;
      if (game.connectedPlayers().length === 0 && game.currentPhase === "lobby") {
        game.dispose();
        games.delete(game.roomCode);
      }
      return { ok: true };
    });

    socket.on("disconnect", () => {
      const ctx = current();
      if (ctx) ctx.game.setConnected(ctx.playerId, null);
    });
  });
}
