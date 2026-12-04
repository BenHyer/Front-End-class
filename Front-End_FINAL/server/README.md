# Copycat Server

Express (API) + Socket.IO (live game) for Copycat.

## Run

```bash
npm install
npm run dev     # starts on http://localhost:3001 and restarts on save
```

The React app (`../Copycat`) runs separately with `npm run dev` in a second terminal.

## Test

The tests connect fake players to the running server, so start it first:

```bash
npm run dev     # terminal 1
npm test        # terminal 2
```

## Files

| File | Purpose |
| --- | --- |
| `src/index.ts` | Creates the Express app and Socket.IO server, then starts listening |
| `src/routes/decks.ts` | `GET /api/decks`, `GET /api/decks/:id` |
| `src/data/decks.ts` | Default decks (in memory until PostgreSQL is added) |
| `src/socket.ts` | Live game events: joining rooms, the lobby player list |
| `tests/socket.test.ts` | Lobby tests: joining, live updates, nickname and room validation, disconnects |
