// =====================================================================
// tokens.ts: create and check login tokens (JWT)
// =====================================================================

import jwt from "jsonwebtoken";

export type TokenPayload = { id: string; username: string };

function secret(): string {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error("JWT_SECRET is not set. Copy server/.env.example to server/.env.");
  return value;
}

export function signToken(admin: TokenPayload): string {
  return jwt.sign({ id: admin.id, username: admin.username }, secret(), { expiresIn: "7d" });
}

// Returns the admin inside a valid token, or null for a missing/bad/expired one.
export function verifyToken(token: unknown): TokenPayload | null {
  if (typeof token !== "string" || !token) return null;
  try {
    const payload = jwt.verify(token, secret());
    if (typeof payload === "object" && typeof payload.id === "string" && typeof payload.username === "string") {
      return { id: payload.id, username: payload.username };
    }
    return null;
  } catch {
    return null;
  }
}
