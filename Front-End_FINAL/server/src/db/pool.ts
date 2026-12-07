// =====================================================================
// pool.ts: the shared PostgreSQL connection pool
// =====================================================================
// DATABASE_URL comes from server/.env (dev) or server/.env.test (tests).
// ---------------------------------------------------------------------

import pg from "pg";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy server/.env.example to server/.env.");
}

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
