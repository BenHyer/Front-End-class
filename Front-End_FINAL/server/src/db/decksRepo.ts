// =====================================================================
// decksRepo.ts: every SQL query about decks and questions
// =====================================================================

import type { PoolClient } from "pg";
import { pool } from "./pool.js";
import type { DeckInput } from "../decks/validate.js";
import type { Deck, DeckSummary } from "../types.js";

const SUMMARY_SQL = `
  SELECT d.id, d.title, d.topic, d.description, d.is_default AS "isDefault", d.owner_id AS "ownerId",
         count(q.id)::int AS "questionCount"
  FROM decks d LEFT JOIN questions q ON q.deck_id = d.id`;

export async function listDecks(topic?: string): Promise<DeckSummary[]> {
  const { rows } = topic
    ? await pool.query(`${SUMMARY_SQL} WHERE d.topic = $1 GROUP BY d.id ORDER BY d.is_default DESC, d.title`, [topic])
    : await pool.query(`${SUMMARY_SQL} GROUP BY d.id ORDER BY d.is_default DESC, d.title`);
  return rows;
}

export async function getDeck(id: string): Promise<Deck | null> {
  const { rows } = await pool.query(
    `SELECT id, title, topic, description, is_default AS "isDefault", owner_id AS "ownerId" FROM decks WHERE id = $1`,
    [id]
  );
  if (rows.length === 0) return null;
  const questions = await pool.query(
    `SELECT id, text, "order" FROM questions WHERE deck_id = $1 ORDER BY "order"`,
    [id]
  );
  return { ...rows[0], questions: questions.rows };
}

// ---- writes ----

async function inTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function insertQuestions(client: PoolClient, deckId: string, texts: string[], startOrder: number) {
  for (const [i, text] of texts.entries()) {
    await client.query(`INSERT INTO questions (deck_id, text, "order") VALUES ($1, $2, $3)`, [deckId, text, startOrder + i]);
  }
}

export async function createDeck(ownerId: string, input: DeckInput): Promise<Deck> {
  const id = await inTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO decks (title, topic, description, owner_id) VALUES ($1, $2, $3, $4) RETURNING id`,
      [input.title, input.topic, input.description, ownerId]
    );
    await insertQuestions(client, rows[0].id, input.questions, 1);
    return rows[0].id as string;
  });
  return (await getDeck(id))!;
}

// Replaces the deck's title, topic, description and ALL of its questions.
export async function updateDeck(id: string, input: DeckInput): Promise<void> {
  await inTransaction(async (client) => {
    await client.query(`UPDATE decks SET title = $1, topic = $2, description = $3 WHERE id = $4`, [
      input.title,
      input.topic,
      input.description,
      id,
    ]);
    await client.query(`DELETE FROM questions WHERE deck_id = $1`, [id]);
    await insertQuestions(client, id, input.questions, 1);
  });
}

export async function deleteDeck(id: string): Promise<void> {
  await pool.query(`DELETE FROM decks WHERE id = $1`, [id]);
}

// Adds questions after the deck's existing ones.
export async function appendQuestions(id: string, texts: string[]): Promise<Deck> {
  await inTransaction(async (client) => {
    const { rows } = await client.query(`SELECT coalesce(max("order"), 0)::int AS last FROM questions WHERE deck_id = $1`, [id]);
    await insertQuestions(client, id, texts, rows[0].last + 1);
  });
  return (await getDeck(id))!;
}
