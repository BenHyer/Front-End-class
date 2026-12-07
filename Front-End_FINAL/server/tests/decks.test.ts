import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/db/pool.js";
import { defaultDecks } from "../src/data/defaultDecks.js";
import { resetDb, startTestServer, type TestServer } from "./helpers.js";

let server: TestServer;

before(async () => {
  await resetDb();
  server = await startTestServer();
});
after(async () => {
  await server.close();
  await pool.end();
});

const get = (path: string) => fetch(`${server.url}${path}`);

describe("GET /api/decks", () => {
  it("lists every default deck with a questionCount and no questions", async () => {
    const res = await get("/api/decks");
    assert.equal(res.status, 200);
    const decks = await res.json();
    assert.equal(decks.length, defaultDecks.length);
    for (const deck of decks) {
      assert.equal(deck.questionCount, 3);
      assert.equal(deck.questions, undefined);
      assert.equal(deck.isDefault, true);
      assert.equal(deck.ownerId, null);
    }
  });

  it("filters by topic", async () => {
    const decks = await (await get("/api/decks?topic=Movies")).json();
    assert.deepEqual(decks.map((d: { topic: string }) => d.topic), ["Movies"]);
  });
});

describe("GET /api/decks/:id", () => {
  it("returns one deck with its questions in order", async () => {
    const deck = await (await get("/api/decks/movies")).json();
    assert.equal(deck.title, "Movies");
    assert.deepEqual(deck.questions.map((q: { text: string }) => q.text), defaultDecks[0].questions);
    assert.deepEqual(deck.questions.map((q: { order: number }) => q.order), [1, 2, 3]);
  });

  it("returns 404 for an unknown deck", async () => {
    const res = await get("/api/decks/nope");
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { message: "Deck not found" });
  });
});
