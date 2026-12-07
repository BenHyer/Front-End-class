import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/db/pool.js";
import { defaultDecks } from "../src/data/defaultDecks.js";
import { api, resetDb, signupAdmin, startTestServer, type TestServer } from "./helpers.js";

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

describe("deck writes", () => {
  const body = { title: "Pets", topic: "Animals", questions: ["What is {player}'s pet?", "Best pet name?"] };
  let alice: { token: string; admin: { id: string } };
  let bob: { token: string };
  let deckId: string;

  before(async () => {
    alice = await signupAdmin(server.url, "alice");
    bob = await signupAdmin(server.url, "bob");
  });

  it("creates a deck owned by the caller", async () => {
    const res = await api(server.url, "/api/decks", { method: "POST", body, token: alice.token });
    assert.equal(res.status, 201);
    assert.equal(res.body.ownerId, alice.admin.id);
    assert.equal(res.body.isDefault, false);
    assert.deepEqual(res.body.questions.map((q: { text: string }) => q.text), body.questions);
    deckId = res.body.id;
  });

  it("rejects an invalid body with 400", async () => {
    const res = await api(server.url, "/api/decks", { method: "POST", body: { title: "" }, token: alice.token });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.title);
  });

  it("requires a token to create, edit or delete (401)", async () => {
    assert.equal((await api(server.url, "/api/decks", { method: "POST", body })).status, 401);
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "PUT", body })).status, 401);
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "DELETE" })).status, 401);
  });

  it("refuses to edit or delete a default deck (403)", async () => {
    assert.equal((await api(server.url, "/api/decks/movies", { method: "PUT", body, token: alice.token })).status, 403);
    assert.equal((await api(server.url, "/api/decks/movies", { method: "DELETE", token: alice.token })).status, 403);
  });

  it("refuses to edit, delete or import into another admin's deck (403)", async () => {
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "PUT", body, token: bob.token })).status, 403);
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "DELETE", token: bob.token })).status, 403);
    assert.equal(
      (await api(server.url, `/api/decks/${deckId}/import`, { method: "POST", body: { text: "Q?" }, token: bob.token })).status,
      403
    );
  });

  it("edits a deck, replacing its questions", async () => {
    const edited = { title: "Pets 2", topic: "Animals", questions: ["Only one?"] };
    const res = await api(server.url, `/api/decks/${deckId}`, { method: "PUT", body: edited, token: alice.token });
    assert.equal(res.status, 204);
    const deck = (await api(server.url, `/api/decks/${deckId}`)).body;
    assert.equal(deck.title, "Pets 2");
    assert.deepEqual(deck.questions.map((q: { text: string }) => q.text), ["Only one?"]);
  });

  it("imports questions from plain text, appending them in order", async () => {
    const res = await api(server.url, `/api/decks/${deckId}/import`, {
      method: "POST",
      body: { text: "1. What is {player}'s pet?\n\n  Fav food of {player}?  " },
      token: alice.token,
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.questions.map((q: { text: string }) => q.text), [
      "Only one?",
      "What is {player}'s pet?",
      "Fav food of {player}?",
    ]);
    assert.deepEqual(res.body.questions.map((q: { order: number }) => q.order), [1, 2, 3]);
  });

  it("rejects an import with no questions (400)", async () => {
    const res = await api(server.url, `/api/decks/${deckId}/import`, { method: "POST", body: { text: " \n " }, token: alice.token });
    assert.equal(res.status, 400);
    assert.equal(res.body.message, "No questions found");
  });

  it("deletes a deck (204), after which it's 404", async () => {
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "DELETE", token: alice.token })).status, 204);
    assert.equal((await api(server.url, `/api/decks/${deckId}`)).status, 404);
  });

  it("returns 404 when editing a deck that doesn't exist", async () => {
    assert.equal((await api(server.url, "/api/decks/nope", { method: "PUT", body, token: alice.token })).status, 404);
  });
});
