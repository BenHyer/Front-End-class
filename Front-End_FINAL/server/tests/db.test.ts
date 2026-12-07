import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/db/pool.js";
import { defaultDecks } from "../src/data/defaultDecks.js";
import { resetDb } from "./helpers.js";

describe("database setup", () => {
  before(resetDb);
  after(() => pool.end());

  it("seeds every default deck", async () => {
    const { rows } = await pool.query("SELECT count(*)::int AS n FROM decks WHERE is_default");
    assert.equal(rows[0].n, defaultDecks.length);
  });

  it("seeds each default deck's questions in order", async () => {
    const { rows } = await pool.query(
      `SELECT text FROM questions WHERE deck_id = $1 ORDER BY "order"`,
      [defaultDecks[0].id]
    );
    assert.deepEqual(rows.map((r) => r.text), defaultDecks[0].questions);
  });
});
