// =====================================================================
// socket.test.ts: tests for the live lobby (server/src/socket.ts)
// =====================================================================
// These connect fake players to the REAL running server, the same way the
// React app does, and check what the server sends back.
//
// Run:
//   terminal 1:  npm run dev    (the server must be running)
//   terminal 2:  npm test
//
// Uses Node's built-in test runner (node:test), so no test framework to
// install. socket.io-client is the same package the React app uses.
// ---------------------------------------------------------------------

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { io, type Socket } from "socket.io-client";

const SERVER_URL = "http://localhost:3001";
const ROOM = "TEST";

// Random suffix so these fake players never clash with real browser tabs
// that are also sitting in the TEST room.
const id = Math.random().toString(36).slice(2, 6);
const ALICE = `Alice-${id}`;
const BOB = `Bob-${id}`;

type Player = { playerId: string; socketId: string; nickname: string };

// ---- helpers --------------------------------------------------------

const sockets: Socket[] = [];

// Connect a new fake player and wait until the connection is open.
function connect(): Promise<Socket> {
  const socket = io(SERVER_URL, { transports: ["websocket"], forceNew: true });
  sockets.push(socket);
  return new Promise((resolve, reject) => {
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", () =>
      reject(new Error(`Can't reach ${SERVER_URL}. Is the server running (npm run dev)?`))
    );
  });
}

// Wait for the next time `socket` receives `event`, and return its data.
// Fails the test if it doesn't arrive within 2 seconds.
function nextEvent<T>(socket: Socket, event: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error(`Timed out waiting for "${event}"`)),
      2000
    );
    socket.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

const names = (players: Player[]) => players.map((p) => p.nickname);

// ---- tests ----------------------------------------------------------

describe("lobby: joining a room", () => {
  let alice: Socket;
  let bob: Socket;

  before(async () => {
    alice = await connect();
    bob = await connect();
  });

  after(() => {
    sockets.forEach((s) => s.disconnect());
  });

  it("a player who joins receives the player list with their name", async () => {
    const list = nextEvent<Player[]>(alice, "playerList");
    alice.emit("joinRoom", { roomCode: ROOM, nickname: ALICE });

    assert.ok(names(await list).includes(ALICE));
  });

  it("when a second player joins, the first player gets the update live (Acceptance Test 2)", async () => {
    const aliceList = nextEvent<Player[]>(alice, "playerList");
    const bobList = nextEvent<Player[]>(bob, "playerList");
    bob.emit("joinRoom", { roomCode: ROOM, nickname: `  ${BOB}  ` });

    const seenByAlice = names(await aliceList);
    const seenByBob = names(await bobList);
    assert.ok(seenByAlice.includes(ALICE) && seenByAlice.includes(BOB));
    assert.deepEqual(seenByBob, seenByAlice);
  });

  it("trims spaces around the nickname", async () => {
    const list = nextEvent<Player[]>(alice, "playerList");
    const carol = await connect();
    carol.emit("joinRoom", { roomCode: ROOM, nickname: `  Carol-${id}  ` });

    assert.ok(names(await list).includes(`Carol-${id}`));
  });

  it("rejects a nickname already in the room, ignoring capitals", async () => {
    const dupe = await connect();
    const error = nextEvent<string>(dupe, "joinError");
    dupe.emit("joinRoom", { roomCode: ROOM, nickname: ALICE.toLowerCase() });

    assert.equal(await error, "Nickname already taken");
  });

  it("rejects a room code that doesn't exist", async () => {
    const lost = await connect();
    const error = nextEvent<string>(lost, "joinError");
    lost.emit("joinRoom", { roomCode: "NOPE", nickname: `Dan-${id}` });

    assert.equal(await error, "Room not found");
  });

  it("rejects a blank nickname", async () => {
    const blank = await connect();
    const error = nextEvent<string>(blank, "joinError");
    blank.emit("joinRoom", { roomCode: ROOM, nickname: "   " });

    assert.equal(await error, "Enter a nickname");
  });

  it("when a player disconnects, everyone else's list drops them", async () => {
    const list = nextEvent<Player[]>(alice, "playerList");
    bob.disconnect();

    const remaining = names(await list);
    assert.ok(!remaining.includes(BOB));
    assert.ok(remaining.includes(ALICE));
  });
});
