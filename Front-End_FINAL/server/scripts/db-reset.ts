// npm run db:reset — wipes the dev database and re-seeds the default decks.
import { resetDatabase } from "../src/db/reset.js";
import { pool } from "../src/db/pool.js";

await resetDatabase();
await pool.end();
console.log("Database reset and seeded.");
