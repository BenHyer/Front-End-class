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
      const seed = defaultDecks.find((d) => d.id === deck.id)!;
      assert.equal(deck.questionCount, seed.questions.length);
      assert.equal(deck.description, seed.description);
      assert.equal(deck.questions, undefined);
      assert.equal(deck.isDefault, true);
      assert.equal(deck.ownerId, null);
    }
  });

  it("filters by topic (category)", async () => {
    const decks = await (await get(`/api/decks?topic=${encodeURIComponent("What If")}`)).json();
    assert.deepEqual(decks.map((d: { title: string }) => d.title).sort(), ["Survival Mode", "The Future"]);
  });
});

describe("GET /api/decks/:id", () => {
  it("returns one deck with its questions in order", async () => {
    const seed = defaultDecks.find((d) => d.id === "the-future")!;
    const deck = await (await get("/api/decks/the-future")).json();
    assert.equal(deck.title, "The Future");
    assert.equal(deck.topic, "What If");
    assert.equal(deck.description, seed.description);
    assert.deepEqual(deck.questions.map((q: { text: string }) => q.text), seed.questions);
    assert.deepEqual(
      deck.questions.map((q: { order: number }) => q.order),
      seed.questions.map((_, i) => i + 1)
    );
  });

  it("returns 404 for an unknown deck", async () => {
    const res = await get("/api/decks/nope");
    assert.equal(res.status, 404);
    assert.deepEqual(await res.json(), { message: "Deck not found" });
  });
});

describe("deck writes", () => {
  const body = { title: "Pets", topic: "Other", description: "All about pets.", questions: ["What is {player}'s pet?", "Best pet name?"] };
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
    assert.equal(res.body.topic, "Other");
    assert.equal(res.body.description, "All about pets.");
    assert.deepEqual(res.body.questions.map((q: { text: string }) => q.text), body.questions);
    deckId = res.body.id;
  });

  it("rejects an invalid body with 400", async () => {
    const res = await api(server.url, "/api/decks", { method: "POST", body: { title: "" }, token: alice.token });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.title);
  });

  it("rejects a category that isn't in the list (400)", async () => {
    const res = await api(server.url, "/api/decks", { method: "POST", body: { ...body, topic: "Animals" }, token: alice.token });
    assert.equal(res.status, 400);
    assert.equal(res.body.errors.topic, "Choose a category");
  });

  it("requires a token to create, edit or delete (401)", async () => {
    assert.equal((await api(server.url, "/api/decks", { method: "POST", body })).status, 401);
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "PUT", body })).status, 401);
    assert.equal((await api(server.url, `/api/decks/${deckId}`, { method: "DELETE" })).status, 401);
  });

  it("refuses to edit or delete a default deck (403)", async () => {
    assert.equal((await api(server.url, "/api/decks/the-future", { method: "PUT", body, token: alice.token })).status, 403);
    assert.equal((await api(server.url, "/api/decks/the-future", { method: "DELETE", token: alice.token })).status, 403);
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
    const edited = { title: "Pets 2", topic: "Busted", description: "", questions: ["Only one?"] };
    const res = await api(server.url, `/api/decks/${deckId}`, { method: "PUT", body: edited, token: alice.token });
    assert.equal(res.status, 204);
    const deck = (await api(server.url, `/api/decks/${deckId}`)).body;
    assert.equal(deck.title, "Pets 2");
    assert.equal(deck.topic, "Busted");
    assert.equal(deck.description, "");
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

describe("POST /api/decks/:id/duplicate", () => {
  let carol: { token: string; admin: { id: string } };
  before(async () => {
    carol = await signupAdmin(server.url, "carol");
  });

  it("copies a default deck into the caller's own editable deck", async () => {
    const seed = defaultDecks.find((d) => d.id === "the-future")!;
    const res = await api(server.url, "/api/decks/the-future/duplicate", { method: "POST", token: carol.token });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, "Copy of The Future");
    assert.equal(res.body.topic, "What If");
    assert.equal(res.body.description, seed.description);
    assert.equal(res.body.isDefault, false);
    assert.equal(res.body.ownerId, carol.admin.id);
    assert.deepEqual(res.body.questions.map((q: { text: string }) => q.text), seed.questions);
    // ...and Carol can now edit it
    const edit = await api(server.url, `/api/decks/${res.body.id}`, {
      method: "PUT",
      body: { title: "Mine now", topic: "What If", questions: ["One?"] },
      token: carol.token,
    });
    assert.equal(edit.status, 204);
  });

  it("needs a login, and 404s for an unknown deck", async () => {
    assert.equal((await api(server.url, "/api/decks/the-future/duplicate", { method: "POST" })).status, 401);
    assert.equal((await api(server.url, "/api/decks/nope/duplicate", { method: "POST", token: carol.token })).status, 404);
  });

  it("keeps the copy's title within the 60 character limit", async () => {
    const long = await api(server.url, "/api/decks", {
      method: "POST",
      body: { title: "x".repeat(60), topic: "Other", questions: ["Q?"] },
      token: carol.token,
    });
    const copy = await api(server.url, `/api/decks/${long.body.id}/duplicate`, { method: "POST", token: carol.token });
    assert.equal(copy.status, 201);
    assert.ok(copy.body.title.length <= 60);
  });
});
