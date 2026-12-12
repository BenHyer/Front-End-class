// =====================================================================
// reset.ts: recreate the schema and seed the demo admin and default decks
// =====================================================================

import { readFile } from "node:fs/promises";
import { pool } from "./pool.js";
import { defaultDecks } from "../data/defaultDecks.js";
import { demoAdmin } from "../data/demoAdmin.js";

const schemaUrl = new URL("../../db/schema.sql", import.meta.url);

export async function resetDatabase(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(await readFile(schemaUrl, "utf8"));
    await client.query(
      "INSERT INTO admins (username, email, password_hash) VALUES ($1, $2, $3)",
      [demoAdmin.username, demoAdmin.email, demoAdmin.passwordHash]
    );
    for (const deck of defaultDecks) {
      await client.query(
        "INSERT INTO decks (id, title, topic, description, is_default) VALUES ($1, $2, $3, $4, true)",
        [deck.id, deck.title, deck.topic, deck.description]
      );
      for (const [i, text] of deck.questions.entries()) {
        await client.query(
          `INSERT INTO questions (deck_id, text, "order") VALUES ($1, $2, $3)`,
          [deck.id, text, i + 1]
        );
      }
    }
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}
