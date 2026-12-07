import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { pool } from "../src/db/pool.js";
import { api, resetDb, startTestServer, type TestServer } from "./helpers.js";

let server: TestServer;
const post = (path: string, body: unknown) => api(server.url, path, { method: "POST", body });

before(async () => {
  await resetDb();
  server = await startTestServer();
});
after(async () => {
  await server.close();
  await pool.end();
});

describe("POST /api/auth/signup", () => {
  it("creates an admin, returns a token, and stores a hash (not the password)", async () => {
    const res = await post("/api/auth/signup", { username: "sam", email: "sam@example.com", password: "password123" });
    assert.equal(res.status, 201);
    assert.equal(typeof res.body.token, "string");
    assert.deepEqual(Object.keys(res.body.admin).sort(), ["email", "id", "username"]);
    const { rows } = await pool.query("SELECT password_hash FROM admins WHERE username = 'sam'");
    assert.notEqual(rows[0].password_hash, "password123");
  });

  it("rejects a duplicate username or email with 409", async () => {
    const dupName = await post("/api/auth/signup", { username: "SAM", email: "other@example.com", password: "password123" });
    assert.equal(dupName.status, 409);
    const dupEmail = await post("/api/auth/signup", { username: "other", email: "sam@example.com", password: "password123" });
    assert.equal(dupEmail.status, 409);
  });

  it("rejects missing fields, a bad email, and a short password with 400 + errors", async () => {
    const res = await post("/api/auth/signup", { username: "", email: "nope", password: "short" });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.username);
    assert.ok(res.body.errors.email);
    assert.ok(res.body.errors.password);
  });
});

describe("POST /api/auth/login", () => {
  it("logs in by username", async () => {
    const res = await post("/api/auth/login", { login: "sam", password: "password123" });
    assert.equal(res.status, 200);
    assert.equal(res.body.admin.username, "sam");
  });

  it("logs in by email", async () => {
    const res = await post("/api/auth/login", { login: "SAM@example.com", password: "password123" });
    assert.equal(res.status, 200);
  });

  it("rejects a wrong password with 401 Invalid login", async () => {
    const res = await post("/api/auth/login", { login: "sam", password: "wrongpass1" });
    assert.equal(res.status, 401);
    assert.equal(res.body.message, "Invalid login");
  });
});

describe("GET /api/auth/me", () => {
  it("returns 401 without a token", async () => {
    assert.equal((await api(server.url, "/api/auth/me")).status, 401);
  });

  it("returns 401 with a bad token", async () => {
    assert.equal((await api(server.url, "/api/auth/me", { token: "garbage" })).status, 401);
  });

  it("returns the admin with a valid token", async () => {
    const { body } = await post("/api/auth/login", { login: "sam", password: "password123" });
    const me = await api(server.url, "/api/auth/me", { token: body.token });
    assert.equal(me.status, 200);
    assert.equal(me.body.admin.username, "sam");
  });
});
