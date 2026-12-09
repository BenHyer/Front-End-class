# Copycat Server

Express (API) + Socket.IO (live game) + PostgreSQL for Copycat.

## Run

Docker Desktop must be running.

```bash
npm install
cp .env.example .env   # first time: set JWT_SECRET to a long random string
npm run db:up          # PostgreSQL in Docker
npm run db:reset       # first time (or to wipe): tables + default decks + demo admin
npm run dev            # http://localhost:3001, restarts on save
```

The React app (`../Copycat`) runs separately with `npm run dev` in a second terminal.

## Test

```bash
npm run db:up
npm test               # starts the app in-process; no dev server needed
```

Tests use the `copycat_test` database (see `.env.test`) and reset it, so your dev data is never touched.

## Files

| File | Purpose |
| --- | --- |
| `src/index.ts` | Marks interrupted games as incomplete, then starts listening on port 3001 |
| `src/app.ts` | Builds the Express app (routes, JSON errors) and the Socket.IO server |
| `src/routes/auth.ts` | `POST /api/auth/signup`, `POST /api/auth/login`, `GET /api/auth/me` |
| `src/routes/decks.ts` | Deck list/details (public); create, edit, delete, import, duplicate (logged in, owner only) |
| `src/routes/games.ts` | Game History: `GET /api/games`, `GET /api/games/:id` (host only) |
| `src/auth/` | JWT tokens and the `requireAuth` middleware |
| `src/db/` | Connection pool, SQL for admins/decks/games, and the recorder that saves a live game |
| `src/game/LiveGame.ts` | All the game rules: lobby, writing timer, voting, scoring, host controls, rejoining |
| `src/game/scoring.ts` | Vote counting and tie-aware ranking |
| `src/socket.ts` | Socket.IO events → LiveGame; sends each player their own `gameState` |
| `db/schema.sql` | Every table |
| `tests/` | API, socket, game-rule, scoring and database tests |
