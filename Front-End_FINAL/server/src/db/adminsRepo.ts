// =====================================================================
// adminsRepo.ts: SQL for admin accounts
// =====================================================================

import { pool } from "./pool.js";

export type Admin = { id: string; username: string; email: string };
type AdminRow = Admin & { passwordHash: string };

const COLUMNS = `id, username, email, password_hash AS "passwordHash"`;

// Usernames and emails are unique regardless of capitals.
export async function findAdminByLogin(login: string): Promise<AdminRow | null> {
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM admins WHERE lower(username) = lower($1) OR lower(email) = lower($1)`,
    [login]
  );
  return rows[0] ?? null;
}

export async function findAdminById(id: string): Promise<Admin | null> {
  const { rows } = await pool.query(`SELECT id, username, email FROM admins WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

export async function usernameOrEmailTaken(username: string, email: string): Promise<boolean> {
  const { rows } = await pool.query(
    `SELECT 1 FROM admins WHERE lower(username) = lower($1) OR lower(email) = lower($2)`,
    [username, email]
  );
  return rows.length > 0;
}

export async function createAdmin(username: string, email: string, passwordHash: string): Promise<Admin> {
  const { rows } = await pool.query(
    `INSERT INTO admins (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, email`,
    [username, email, passwordHash]
  );
  return rows[0];
}
