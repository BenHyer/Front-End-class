// =====================================================================
// requireAuth.ts: Express middleware for protected routes
// =====================================================================
// Reads "Authorization: Bearer <token>". A missing or bad token -> 401.
// A good one -> req.admin is set for the route handler.
// ---------------------------------------------------------------------

import type { RequestHandler } from "express";
import { verifyToken, type TokenPayload } from "./tokens.js";

declare global {
  namespace Express {
    interface Request {
      admin?: TokenPayload;
    }
  }
}

export const requireAuth: RequestHandler = (req, res, next) => {
  const header = req.headers.authorization ?? "";
  const admin = verifyToken(header.startsWith("Bearer ") ? header.slice(7) : null);
  if (!admin) {
    res.status(401).json({ message: "Please log in" });
    return;
  }
  req.admin = admin;
  next();
};
