// =====================================================================
// helpers.ts: shared test utilities
// =====================================================================
// startTestServer() runs the real app in this process on a random free
// port, so `npm test` works without a separate `npm run dev`.
// ---------------------------------------------------------------------

import type { AddressInfo } from "node:net";
import { io, type Socket } from "socket.io-client";
import { createAppServer } from "../src/app.js";

export type TestServer = { url: string; close(): Promise<void> };

export async function startTestServer(): Promise<TestServer> {
  const { httpServer, io: ioServer } = createAppServer();
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  const { port } = httpServer.address() as AddressInfo;
  return {
    url: `http://localhost:${port}`,
    close: () =>
      new Promise<void>((resolve) => {
        ioServer.close(() => resolve());
      }),
  };
}

// Connect a new fake player and wait until the connection is open.
export function connect(url: string): Promise<Socket> {
  const socket = io(url, { transports: ["websocket"], forceNew: true });
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", (err) => reject(err));
  });
}

// Wait for the next time `socket` receives `event`, and return its data.
export function nextEvent<T>(socket: Socket, event: string, ms = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${event}"`)), ms);
    socket.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

// Drop and recreate every table in the test database, then seed it.
export { resetDatabase as resetDb } from "../src/db/reset.js";

// Small JSON fetch helper for HTTP tests.
export async function api(
  url: string,
  path: string,
  { method = "GET", body, token }: { method?: string; body?: unknown; token?: string } = {}
): Promise<{ status: number; body: any }> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${url}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

// Sign up a fresh admin and return its token + admin object.
export async function signupAdmin(url: string, name = `admin${Math.random().toString(36).slice(2, 8)}`) {
  const { body } = await api(url, "/api/auth/signup", {
    method: "POST",
    body: { username: name, email: `${name}@example.com`, password: "password123" },
  });
  return body as { token: string; admin: { id: string; username: string; email: string } };
}

// Emit an event and wait for the server's ack.
export function ask<T = any>(socket: Socket, event: string, payload?: unknown): Promise<T> {
  return socket.timeout(2000).emitWithAck(event, payload);
}

// Wait until `socket` receives a gameState matching `check`.
export function stateWhere<T>(socket: Socket, check: (state: T) => boolean, ms = 2000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off("gameState", listener);
      reject(new Error("Timed out waiting for a matching gameState"));
    }, ms);
    function listener(state: T) {
      if (!check(state)) return;
      clearTimeout(timer);
      socket.off("gameState", listener);
      resolve(state);
    }
    socket.on("gameState", listener);
  });
}
