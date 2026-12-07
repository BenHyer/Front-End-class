// =====================================================================
// routes/auth.ts: /api/auth  (signup, login, me)
// =====================================================================

import { Router } from "express";
import bcrypt from "bcryptjs";
import { createAdmin, findAdminById, findAdminByLogin, usernameOrEmailTaken } from "../db/adminsRepo.js";
import { signToken } from "../auth/tokens.js";
import { requireAuth } from "../auth/requireAuth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

const str = (value: unknown) => (typeof value === "string" ? value.trim() : "");

// POST /api/auth/signup  { username, email, password } -> 201 { token, admin }
router.post("/signup", async (req, res) => {
  const username = str(req.body?.username);
  const email = str(req.body?.email);
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  const errors: Record<string, string> = {};
  if (!username) errors.username = "Username is required";
  else if (username.length > 30) errors.username = "Username must be 30 characters or less";
  if (!EMAIL_RE.test(email)) errors.email = "Enter a valid email";
  if (password.length < MIN_PASSWORD) errors.password = `Password must be at least ${MIN_PASSWORD} characters`;
  if (Object.keys(errors).length > 0) {
    res.status(400).json({ message: "Please fix the errors", errors });
    return;
  }

  if (await usernameOrEmailTaken(username, email)) {
    res.status(409).json({ message: "That username or email is already taken" });
    return;
  }

  const admin = await createAdmin(username, email, await bcrypt.hash(password, 10));
  res.status(201).json({ token: signToken(admin), admin });
});

// POST /api/auth/login  { login (username or email), password } -> { token, admin }
router.post("/login", async (req, res) => {
  const login = str(req.body?.login);
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const found = login ? await findAdminByLogin(login) : null;
  if (!found || !(await bcrypt.compare(password, found.passwordHash))) {
    res.status(401).json({ message: "Invalid login" });
    return;
  }
  const admin = { id: found.id, username: found.username, email: found.email };
  res.json({ token: signToken(admin), admin });
});

// GET /api/auth/me -> { admin }
router.get("/me", requireAuth, async (req, res) => {
  const admin = await findAdminById(req.admin!.id);
  if (!admin) {
    res.status(401).json({ message: "Please log in" });
    return;
  }
  res.json({ admin });
});

export default router;
