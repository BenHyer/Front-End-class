// =====================================================================
// socket.test.ts: tests for the live lobby (server/src/socket.ts)
// =====================================================================
// These start the real app in-process on a random port, connect fake
// players the same way the React app does, and check what comes back.
//
// Run:  npm test   (no separate dev server needed)
//
// Uses Node's built-in test runner (node:test), so no test framework to
// install. socket.io-client is the same package the React app uses.
// ---------------------------------------------------------------------

import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Socket } from "socket.io-client";
import { startTestServer, connect as connectTo, nextEvent, type TestServer } from "./helpers.js";

const ROOM = "TEST";

// Random suffix so these fake players never clash with each other.
const id = Math.random().toString(36).slice(2, 6);
const ALICE = `Alice-${id}`;
const BOB = `Bob-${id}`;

type Player = { playerId: string; socketId: string; nickname: string };

// ---- helpers --------------------------------------------------------

let server: TestServer;
const sockets: Socket[] = [];

async function connect(): Promise<Socket> {
  const socket = await connectTo(server.url);
  sockets.push(socket);
  return socket;
}

const names = (players: Player[]) => players.map((p) => p.nickname);

// ---- tests ----------------------------------------------------------

describe("lobby: joining a room", () => {
  let alice: Socket;
  let bob: Socket;

  before(async () => {
    server = await startTestServer();
    alice = await connect();
    bob = await connect();
  });

  after(async () => {
    sockets.forEach((s) => s.disconnect());
    await server.close();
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

  for (const [label, payload] of [
    ["an empty object", {}],
    ["null", null],
    ["a non-string nickname", { roomCode: ROOM, nickname: 5 }],
  ] as const) {
    it(`rejects ${label} without crashing the server`, async () => {
      const bad = await connect();
      const error = nextEvent<string>(bad, "joinError");
      bad.emit("joinRoom", payload);
      assert.equal(typeof (await error), "string");

      // The server is still alive and answers a valid join afterwards.
      const ok = nextEvent<Player[]>(bad, "playerList");
      bad.emit("joinRoom", { roomCode: ROOM, nickname: `Eve-${label.length}-${id}` });
      assert.ok((await ok).length > 0);
    });
  }

  it("a socket already in a room can't join again as a second player", async () => {
    const twice = await connect();
    const first = nextEvent<Player[]>(twice, "playerList");
    twice.emit("joinRoom", { roomCode: ROOM, nickname: `Twice-${id}` });
    await first;

    const error = nextEvent<string>(twice, "joinError");
    twice.emit("joinRoom", { roomCode: ROOM, nickname: `TwiceAgain-${id}` });
    assert.equal(await error, "Already in a game");
  });

  it("when a player disconnects, everyone else's list drops them", async () => {
    const list = nextEvent<Player[]>(alice, "playerList");
    bob.disconnect();

    const remaining = names(await list);
    assert.ok(!remaining.includes(BOB));
    assert.ok(remaining.includes(ALICE));
  });
});
