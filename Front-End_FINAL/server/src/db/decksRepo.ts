// =====================================================================
// decksRepo.ts: every SQL query about decks and questions
// =====================================================================

import { pool } from "./pool.js";
import type { Deck, DeckSummary } from "../types.js";

const SUMMARY_SQL = `
  SELECT d.id, d.title, d.topic, d.is_default AS "isDefault", d.owner_id AS "ownerId",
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
    `SELECT id, title, topic, is_default AS "isDefault", owner_id AS "ownerId" FROM decks WHERE id = $1`,
    [id]
  );
  if (rows.length === 0) return null;
  const questions = await pool.query(
    `SELECT id, text, "order" FROM questions WHERE deck_id = $1 ORDER BY "order"`,
    [id]
  );
  return { ...rows[0], questions: questions.rows };
}
