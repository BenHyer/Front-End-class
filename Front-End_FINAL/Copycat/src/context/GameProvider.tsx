// =====================================================================
// GameProvider: the live game connection, for the whole app
// =====================================================================
// Lives above the router, so switching tabs (e.g. to Decks) during a
// game doesn't disconnect. The server decides everything; this just
// stores the latest gameState it sent and passes requests along.
// ---------------------------------------------------------------------

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { socket } from "../socket";
import { TOKEN_KEY } from "../api";
import type { GameState } from "../types";
import { GameContext, type Ack, type GameValue, type Session } from "./game";

export const SESSION_KEY = "copycat.session";
const ACK_TIMEOUT_MS = 5000;

function loadSession(): Session | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "null");
    const valid = saved && ["roomCode", "playerId", "rejoinToken"].every((key) => typeof saved[key] === "string");
    return valid ? saved : null;
  } catch {
    return null;
  }
}

function connected(): Promise<void> {
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const onConnect = () => {
      socket.off("connect_error", onError);
      resolve();
    };
    const onError = () => {
      socket.off("connect", onConnect);
      reject(new Error("offline"));
    };
    socket.once("connect", onConnect);
    socket.once("connect_error", onError);
    socket.connect();
  });
}

async function send(event: string, payload?: unknown): Promise<Ack> {
  try {
    await connected();
    return await socket.timeout(ACK_TIMEOUT_MS).emitWithAck(event, payload);
  } catch {
    return { ok: false, error: "Can't reach the server. Try again." };
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [session, setSession] = useState<Session | null>(loadSession);

  const saveSession = useCallback((next: Session | null) => {
    if (next) sessionStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else sessionStorage.removeItem(SESSION_KEY);
    setSession(next);
  }, []);

  useEffect(() => {
    // Another tab (e.g. a duplicated one) rejoined as this player.
    function onReplaced() {
      saveSession(null);
      setState(null);
      toast.error("This game was opened in another tab");
    }
    socket.on("gameState", setState);
    socket.on("replaced", onReplaced);
    return () => {
      socket.off("gameState", setState);
      socket.off("replaced", onReplaced);
    };
  }, [saveSession]);

  // Rejoin: after a refresh, or whenever Socket.IO reconnects by itself
  // (phone locked, Wi-Fi dropped), send the saved session so the server
  // puts this tab back in its spot.
  const sessionRef = useRef(session);
  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    async function onConnect() {
      const saved = sessionRef.current;
      if (!saved) return;
      let ack: Ack;
      try {
        ack = await socket.timeout(ACK_TIMEOUT_MS).emitWithAck("rejoinRoom", saved);
      } catch {
        // No answer (slow network): keep the session, the next reconnect retries.
        toast.error("Can't reach the server");
        return;
      }
      // Only a real "no" from the server means the spot is gone.
      if (!ack.ok && sessionRef.current === saved) {
        saveSession(null);
        setState(null);
        toast.error(ack.error);
      }
    }
    socket.on("connect", onConnect);
    if (sessionRef.current && !socket.connected) socket.connect();
    return () => {
      socket.off("connect", onConnect);
    };
  }, [saveSession]);

  const value = useMemo<GameValue>(() => {
    const enter = (ack: Ack) => {
      if (ack.ok && ack.roomCode && ack.playerId && ack.rejoinToken) {
        saveSession({ roomCode: ack.roomCode, playerId: ack.playerId, rejoinToken: ack.rejoinToken });
      }
      return ack;
    };
    return {
      state,
      session,
      createGame: async (deckId, nickname) =>
        enter(await send("createGame", { token: localStorage.getItem(TOKEN_KEY), deckId, nickname })),
      join: async (roomCode, nickname) => enter(await send("joinRoom", { roomCode, nickname })),
      act: (event, payload) => send(event, payload),
      leave: async () => {
        if (socket.connected) await send("leaveGame");
        saveSession(null);
        setState(null);
      },
    };
  }, [state, session, saveSession]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}
