# Copycat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

## Context

`docs/proposal.md` is a full spec for **Copycat**, a party trivia game where the questions are about the players, built for the Multiplayer Trivia Platform assignment. Proposal steps 1–3 are done. Decks are served from an in-memory array, and the lobby uses a hard-coded `TEST` room. The server tests need a server that's already running. Classmate feedback found three problems: a `joinRoom` message with no nickname crashes the server, double-clicking **Join** adds the player twice, and the Home page has no way to join and doesn't explain the game. This plan takes the app from here to every Must Have and Should Have in the proposal (Part 5C).

**Goal:** All required features working: auth, deck CRUD and import, the live game loop, scoring, saved history, and rejoining.

**Architecture:** One Node process runs Express (REST) and Socket.IO. Game rules live in **pure, unit-tested modules**: `scoring.ts` and a `LiveGame` class with an injected clock. `socket.ts` is a thin layer that passes events in and sends out a **personalized `gameState` snapshot** to each player. This replaces the separate `playerJoined`, `phaseChanged`, etc. events from the proposal, and it makes rejoining trivial. Postgres stores accounts, decks and history through small repository modules that use plain SQL. The React app keeps TanStack Query for REST data and uses a `GameContext` for the socket.

**Tech stack:** React 19, TypeScript, Vite, Tailwind 4, React Router 8, TanStack Query 5, socket.io(-client) 4, Express 5, `pg`, `bcryptjs`, `jsonwebtoken`, `sonner` (toasts), `qrcode.react`, Vitest with React Testing Library. Server tests use `node:test` through `tsx`.

**Spec:** `docs/proposal.md`. Also `docs/classmate_feedback.md` and `my_todo.md`.

## Decisions (confirmed with the user)
- Database access with `pg` and plain SQL. Postgres runs locally in **Docker** (`docker-compose.yml`).
- The writing-phase timer is a fixed **60 s** (`WRITING_SECONDS = 60` in `server/src/game/constants.ts`).
- Claude writes the code. Each task ends with tests and a commit. Work happens on a branch `feature/full-game`, not on `main`.

## Global Constraints
- The server's local imports end in `.js` (NodeNext). Nothing is emitted, and everything runs through `tsx`.
- Ports: the API and socket on **3001**, Vite on **5173**. Postgres runs in Docker on **5432**. The database is `copycat`, and tests use `copycat_test`.
- `server/.env` (gitignored) holds `DATABASE_URL`, `JWT_SECRET` and `CLIENT_URL`. `server/.env.example` is committed. `server/.env.test` points to `copycat_test`.
- Players need at least **3** to start. Answers are at most **200** chars and nicknames at most **20**. Room codes are **4** letters from `ABCDEFGHJKLMNPQRSTUVWXYZ`, and the server uppercases every code it receives. Passwords need at least **8** chars.
- Questions use the `{player}` placeholder. Rounds are numbered 1..N in deck order, and turn order is a shuffle of the players, cycling with `turnOrder[(round-1) % n]`.
- Scoring gives +1 per vote received. Players with the same score share a place (competition ranking: 1, 1, 3).
- Status codes: 400 for validation (`{ message, errors? }`), 401 for no or bad token, 403 for not the owner or a default deck, 404 for not found.
- Socket requests reply with acks: `{ ok: true, ... } | { ok: false, error: string }`. The server sends only `gameState` to each player.

## Review Focus
1. **The turn player disconnects for good during writing.** The round waits on them, but the host's **End Game** must still finish the game and save it. Test in Task 11.
2. **Several tabs in one browser.** Each tab stays a separate player, so a refresh never takes over another tab's player. The session is stored in `sessionStorage`. Closing and reopening rejoins by entering the same room code and nickname, which takes back a *disconnected* player's spot. Tests in Tasks 12 and 17.
3. **Duplicate submits or votes** from double clicks or resends are rejected. A player's first answer and first vote are final. Tests in Task 11.
4. **Bad answer text** (whitespace only, more than 200 chars, HTML) is trimmed or rejected and always shown as plain text. Tests in Tasks 11 and 14.
5. **Deleting a deck that past games used.** History still shows the deck title and the question text: `games.deck_id` uses ON DELETE SET NULL, and the title and question text are stored as copies. Test in Task 15.

---

## File structure

```
server/
  docker-compose.yml          Postgres 16, creates copycat + copycat_test
  db/schema.sql               all tables (drop and recreate)
  db/init/01-test-db.sql      CREATE DATABASE copycat_test
  scripts/db-reset.ts         runs schema.sql and then seeds (npm run db:reset)
  src/app.ts                  createAppServer(): { httpServer, io }  (no listen)
  src/index.ts                loads env, runs markInProgressIncomplete(), listen(3001)
  src/types.ts                shared shapes (GameState, Deck, ...)
  src/db/pool.ts              pg Pool from DATABASE_URL
  src/db/decksRepo.ts  adminsRepo.ts  gamesRepo.ts
  src/data/defaultDecks.ts    seed data (renamed from data/decks.ts)
  src/auth/tokens.ts  requireAuth.ts
  src/routes/auth.ts  decks.ts  games.ts
  src/decks/validate.ts       validateDeckInput, parseQuestionText
  src/game/constants.ts  scoring.ts  LiveGame.ts  roomCodes.ts
  src/socket.ts               event wiring only
  tests/helpers.ts            startTestServer(), connect(), nextEvent(), resetDb()
  tests/*.test.ts
Copycat/src/
  api.ts                      apiFetch + typed endpoint functions
  types.ts                    mirror of server/src/types.ts
  context/AuthContext.tsx  GameContext.tsx  ThemeContext.tsx
  components/ ProtectedRoute, LoginForm, QuestionEditor, ConfirmDialog, JoinForm,
              Leaderboard, AnswerCard, GameTimer, HostControls, PlayerList, DeckCard, Layout (+menu)
  pages/      Home, Login, Decks, DeckDetails, DeckEditor, JoinGame, Game, GameHistory, GameResults, NotFound
  pages/game/ Lobby, WritingPhase, ChoosingPhase, RoundResults, FinalResults
  test/setup.ts               Vitest + jest-dom
```

## Core interfaces (`server/src/types.ts`, mirrored in `Copycat/src/types.ts`)

```ts
type Phase = "lobby" | "writing" | "choosing" | "roundResults" | "finished";
type DeckSummary = { id: string; title: string; topic: string; isDefault: boolean; ownerId: string | null; questionCount: number };
type Deck = Omit<DeckSummary, "questionCount"> & { questions: { id: string; text: string; order: number }[] };
type PublicPlayer = { playerId: string; nickname: string; score: number; isHost: boolean; isConnected: boolean; hasSubmitted: boolean; hasVoted: boolean };
type Standing = { playerId: string; nickname: string; score: number; roundPoints: number; place: number };
type RevealedAnswer = { answerId: string; text: string; authorId: string; authorNickname: string; votes: number; isTurnPlayerAnswer: boolean };
type GameState = {
  roomCode: string; phase: Phase; deckTitle: string; you: { playerId: string; isHost: boolean };
  players: PublicPlayer[];
  round: { number: number; total: number; questionText: string; turnPlayerId: string; timerEndsAt: number | null } | null;
  choices: { answerId: string; text: string; isYours: boolean }[];  // only in choosing; anonymous
  results: { answers: RevealedAnswer[]; standings: Standing[] } | null; // roundResults and finished
};
```

**Socket events.** Client to server, each with an ack: `createGame({ token, deckId })`, `joinRoom({ roomCode, nickname })`, `rejoinRoom({ roomCode, playerId })`, `leaveGame()`, `startGame()`, `submitAnswer({ text })`, `submitVote({ answerId })`, `skipVoting()`, `nextQuestion()`, `endGame()`. The join, create and rejoin acks return `{ ok: true, roomCode, playerId }`. Server to client: `gameState(GameState)`.

---

## Phase A: Foundation

### Task 1: In-process test server
**Files:** Create `server/src/app.ts`, `server/tests/helpers.ts`. Modify `server/src/index.ts` and `server/tests/socket.test.ts`. Change the `test` script in `server/package.json` to `tsx --env-file=.env.test --test tests/*.test.ts`.
**Produces:** `createAppServer(): { httpServer: http.Server; io: Server }`. `startTestServer(): Promise<{ url: string; close(): Promise<void> }>`, which listens on port 0. `connect(url)` and `nextEvent<T>(socket, event, ms = 2000)` move into the helpers file.
- [x] Move the existing lobby tests onto `startTestServer()` (still using the `TEST` room for now). Run `npm test` **with no dev server running**. Expected: PASS.
- [x] Commit `test: run socket tests against an in-process server`.

### Task 2: Fix the classmate-feedback join bugs
**Files:** `server/src/socket.ts`, `server/tests/socket.test.ts`, `Copycat/src/pages/JoinGamePage.tsx`.
- [x] Failing tests: `joinRoom({})`, `joinRoom(null)` and `{ roomCode: "TEST", nickname: 5 }` each produce a `joinError`, and the server still answers a later valid join. One socket emitting `joinRoom` twice appears once in `playerList`.
- [x] Fix it: check `typeof` on the payload and both fields before using them. Ignore the join if `socket.data.roomCode` is already set.
- [x] Client: the **Join** button is `disabled={!roomCode.trim() || !nickname.trim() || pending}` and reads "Joining…" while pending. A `joinError` sets `pending` back to false.
- [x] Run `npm test` (expect PASS) and `npm run lint && npm run build` in Copycat. Commit `fix: validate joinRoom payload and prevent double join`.

### Task 3: Postgres in Docker, schema and seed
**Files:** Create `server/docker-compose.yml`, `server/db/schema.sql`, `server/db/init/01-test-db.sql`, `server/scripts/db-reset.ts`, `server/src/db/pool.ts`, `server/.env.example`, `server/.env.test`, and `server/tests/db.test.ts`. Rename `src/data/decks.ts` to `src/data/defaultDecks.ts`. Add `pg` and `@types/pg`, plus the scripts `db:up` (`docker compose up -d`) and `db:reset`.
**Schema** (snake_case, UUID primary keys via `gen_random_uuid()`, except default decks, which keep their text ids. So `decks.id` is TEXT):
`admins(id, username UNIQUE, email UNIQUE, password_hash, created_at)` · `decks(id TEXT, title, topic, is_default, owner_id → admins ON DELETE CASCADE NULL, created_at)` · `questions(id, deck_id → decks ON DELETE CASCADE, text, "order")` · `games(id, deck_id → decks ON DELETE SET NULL, deck_title, host_id → admins, played_at, status CHECK IN ('inProgress','completed','incomplete'), winner_nickname NULL)` · `game_players(id, game_id CASCADE, nickname, score, place NULL)` · `rounds(id, game_id CASCADE, round_number, question_text, turn_player_id → game_players)` · `round_answers(id, round_id CASCADE, player_id → game_players, text, votes, is_turn_player_answer)`.
**Produces:** `pool` (a pg Pool). `resetDb()` in the test helpers runs schema.sql and then the seed against `copycat_test`.
- [x] Failing test `db.test.ts`: after `resetDb()`, `SELECT count(*) FROM decks WHERE is_default` equals `defaultDecks.length`.
- [x] Implement it. Run `npm run db:up`, `npm run db:reset` and then `npm test`. Expected: PASS. Commit `feat: postgres schema, docker compose, seed`.

### Task 4: Serve decks from the database
**Files:** Create `server/src/db/decksRepo.ts` and `server/tests/decks.test.ts`. Modify `server/src/routes/decks.ts`, `Copycat/src/types.ts`, `Copycat/src/components/DeckCard.tsx` and `DecksPage.tsx`.
**Produces:** `listDecks(topic?: string): Promise<DeckSummary[]>` and `getDeck(id: string): Promise<Deck | null>`.
- [x] Failing tests: `GET /api/decks` returns every default deck, each with a `questionCount` and no `questions`. `?topic=Movies` returns only Movies decks. `GET /api/decks/nope` returns 404 `{ message: "Deck not found" }`.
- [x] Implement it. The routes become `async`, and Express 5 forwards rejected promises to its error handler. Add a JSON error handler in `app.ts` that returns 500 `{ message }`. DeckCard shows `deck.questionCount`.
- [x] Verify with tests passing, Copycat building, and the Decks page loading in a browser. Commit.

## Phase B: Authentication

### Task 5: Auth API
**Files:** Create `server/src/db/adminsRepo.ts`, `src/auth/tokens.ts`, `src/auth/requireAuth.ts`, `src/routes/auth.ts` and `tests/auth.test.ts`. Add `bcryptjs`, `jsonwebtoken` and `@types/jsonwebtoken`.
**Produces:** `signToken(admin: { id; username }): string` (expires in 7 days) and `verifyToken(token): { id; username } | null`. `requireAuth` sets `req.admin` (declared through Express module augmentation). Routes: `POST /api/auth/signup { username, email, password }` returns 201 `{ token, admin }`. `POST /api/auth/login { login, password }` takes a username or an email and returns `{ token, admin }`. `GET /api/auth/me` returns `{ admin }`. The `admin` shape is `{ id, username, email }`.
- [x] Failing tests: signup works, and the stored hash is not the password. A duplicate username or email gets 409. Missing fields, a bad email, or a password under 8 chars get 400 with `errors`. Login by username and by email both work. A wrong password gets 401 "Invalid login". `/me` with no token gets 401, and with a token returns the admin.
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 6: Client auth
**Files:** Create `Copycat/src/context/AuthContext.tsx`, `components/ProtectedRoute.tsx`, `components/LoginForm.tsx`, `pages/LoginPage.tsx`, `vitest.config.ts` (or a `test` block in vite.config) and `src/test/setup.ts`. Modify `api.ts`, `App.tsx`, `main.tsx` and `components/Layout.tsx`. Add `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom` and `@testing-library/user-event`, plus the script `"test": "vitest run"`.
**Produces:** `apiFetch<T>(path, init?)`, which adds `Authorization: Bearer <token>` from localStorage key `copycat.token` and throws `ApiError { status, message, errors? }`. `useAuth(): { admin | null, token | null, isLoading, login(login, password), signup(...), logout() }`. On startup the app calls `/me` to check the saved token. `<ProtectedRoute>` sends logged-out users to `/login?next=<path>`. The Layout gets a hamburger menu with Game History (admins only) and Login or Logout.
- [x] Failing Vitest tests: `ProtectedRoute` sends a logged-out user to `/login` (Acceptance Test 6). `LoginForm` shows field errors for an empty username or password and for a password under 8 chars in signup mode, and shows the server's message on a 401.
- [x] Implement it. Run `npm test`, `npm run lint` and `npm run build` (expect PASS). Manual check: sign up, refresh, and you're still logged in. Commit.

## Phase C: Deck management

### Task 7: Deck write API and import
**Files:** Create `server/src/decks/validate.ts` and `tests/deckValidate.test.ts`. Modify `decksRepo.ts`, `routes/decks.ts` and `tests/decks.test.ts`.
**Produces:** `validateDeckInput(body): { ok: true; value: { title; topic; questions: string[] } } | { ok: false; errors: Record<string,string> }`, which requires a title (up to 60 chars), a topic (up to 30) and at least one non-empty question (up to 200). `parseQuestionText(text: string): string[]`, which splits on newlines, trims, drops blank lines, and strips a leading `^\d+[.)]\s*`. Repo functions `createDeck(ownerId, input)`, `updateDeck(id, input)` (replaces all questions in a transaction), `deleteDeck(id)` and `appendQuestions(id, texts)`. A helper `loadOwnedDeck(req, res)` returns 404, 403 for a default deck or someone else's, or the deck.
**Routes:** `POST /` returns 201 `Deck`. `PUT /:id` and `DELETE /:id` return 204. `POST /:id/import { text }` returns the updated `Deck`, or 400 "No questions found". All of them are behind `requireAuth`.
- [x] Failing tests: unit tests for both validators. HTTP tests: create works. Edit or delete with no token gets 401. Edit or delete of a default deck, or of another admin's deck, gets 403. An invalid body gets 400. Importing `"1. What is {player}'s pet?\n\n  Fav food of {player}?  "` adds 2 questions.
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 8: Deck editor UI
**Files:** Create `pages/DeckEditorPage.tsx`, `components/QuestionEditor.tsx` and `components/ConfirmDialog.tsx`. Modify `App.tsx` (add `/decks/new` and `/decks/:deckId/edit` inside `ProtectedRoute`), `DeckDetailsPage.tsx`, `DecksPage.tsx`, `api.ts` and `main.tsx` (`<Toaster />` from `sonner`).
**Behavior:** The editor has title and topic inputs, a list of `QuestionEditor` rows (edit and remove), **Add question**, a `{player}` hint, and **Import .txt**. Import reads the file with `file.text()`, rejects anything that isn't `text/plain` or `.txt`, and adds the questions from `parseQuestionText` (a client copy in `src/lib/parseQuestionText.ts`) into the form before saving. It doesn't call the import route, which is kept for the API. Save runs a `useMutation` and then `invalidateQueries({ queryKey: ["decks"] })`, shows the toast "Deck saved", and navigates to the details page. Deck Details shows **Edit** and **Delete** to the owner (Delete goes through `ConfirmDialog` and shows the toast "Deck deleted"), and **Host Game** to any admin (wired in Task 13). The Decks page shows **Create Deck** to admins.
- [x] Failing Vitest tests: the editor shows errors for an empty title and for no questions. Importing a file with 2 lines adds 2 rows. The Delete button is hidden when `ownerId !== admin.id`.
- [x] Implement it, run the tests, lint and build. Manual check: create, edit and delete a deck. Commit.

## Phase D: Live game

### Task 9: Scoring
**Files:** `server/src/game/scoring.ts`, `tests/scoring.test.ts`.
**Produces:** `tallyVotes(votes: Map<voterId, answerId>, answers: { answerId; authorId }[]): Map<authorId, number>` and `rankPlayers(players: { playerId; nickname; score; roundPoints }[]): Standing[]`.
- [x] Failing tests: an answer with 3 votes gives its author 3 points (Acceptance Test 4). Scores `[5,5,3]` get places `[1,1,3]`, sorted by score and then by nickname.
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 10: LiveGame, lobby part
**Files:** `server/src/game/LiveGame.ts`, `constants.ts`, `roomCodes.ts`, `tests/liveGame.lobby.test.ts`.
**Produces:** `generateRoomCode(taken: Set<string>): string`. `new LiveGame({ roomCode, hostAdminId, deck: Deck, clock?: { now(): number; setTimeout(fn, ms): () => void }, onChange(): void, onRoundEnd?(r), onGameEnd?(r) })`. Methods: `addPlayer(nickname, socketId, isHost=false): { ok, playerId } | { ok:false, error }`, `removePlayer(playerId)`, `setConnected(playerId, socketId | null)`, `reclaim(nickname, socketId)` (only a disconnected player's spot, and only once the game has started), `start(byPlayerId)` and `stateFor(playerId): GameState`. Errors use the exact strings "Nickname already taken", "Enter a nickname", "Game already in progress", "Only the host can do that" and "Need at least 3 players".
- [x] Failing tests: nickname rules (trimmed, 20 chars max, duplicates caught regardless of capitals). A join after start gets "Game already in progress". Starting with 2 players fails. On start, disconnected lobby players are dropped. `stateFor` hides other players' answers.
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 11: LiveGame, round loop
**Files:** `LiveGame.ts`, `tests/liveGame.rounds.test.ts` (uses a fake clock).
**Produces:** `submitAnswer(playerId, text)`, `submitVote(playerId, answerId)`, `skipVoting(byPlayerId)`, `nextQuestion(byPlayerId)`, `endGame(byPlayerId)`.
**Rules:**
- Writing starts with `timerEndsAt = now + 60s`. The turn player has no deadline. It ends when the turn player has submitted and either every *connected* non-turn player has submitted or the timer has run out. After the timer runs out, non-turn players can't submit ("Time's up").
- Choosing shows the submitted answers shuffled. A voter can't pick their own answer ("You can't vote for your own answer"). Players who didn't submit can still vote. A voter with no valid choice counts as done. It ends when every connected eligible voter has voted, or on `skipVoting`.
- `roundResults` comes next. Then `nextQuestion` goes to the next round, or to `finished` after the last question. `endGame` works in any phase and goes to `finished`.
- A second submit gets "Already submitted", and a second vote gets "Already voted". Answer text is trimmed and must be 1–200 chars.
- [x] Failing tests, one per rule above. Also Acceptance Test 3 (your own answer is marked `isYours` and the vote is rejected), plus Review Focus 1 (the turn player disconnects, the host calls `endGame`, and the phase becomes `finished` with `onGameEnd` called).
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 12: Socket layer
**Files:** Rewrite `server/src/socket.ts`. Replace `tests/socket.test.ts`.
**Behavior:** A `games: Map<roomCode, LiveGame>` registry. `createGame` checks the token (`verifyToken`) and loads the deck (`getDeck`), then makes a room and adds the host. `joinRoom` uppercases the code. An unknown code gets "Room not found". If the game has started and the nickname matches a disconnected player, it calls `reclaim`. Each socket remembers `{ roomCode, playerId }` in `socket.data`, and a socket already in a game gets "Already in a game". `onChange` sends `stateFor(p)` to every connected player's socket. On disconnect it calls `setConnected(id, null)`. `leaveGame` removes the player while in the lobby. A finished game is deleted from the registry 10 minutes later. Remove the `TEST` room.
- [x] Failing integration tests: Acceptance Test 1 ("Room not found"). Acceptance Test 2 (two joins, and the host's `gameState` lists both). `createGame` with no or a bad token fails. A full 3-player round runs from start to roundResults with the right points. A lowercase room code works. Review Focus 2 (a refreshed socket can't take a connected player's nickname).
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 13: Client game connection, Home, and lobby
**Files:** Create `context/GameContext.tsx`, `components/JoinForm.tsx` and `pages/game/Lobby.tsx`. Modify `HomePage.tsx`, `JoinGamePage.tsx`, `GamePage.tsx`, `DeckDetailsPage.tsx`, `socket.ts` and `main.tsx`.
**Produces:** `useGame(): { state: GameState | null; createGame(deckId); join(roomCode, nickname); leave(); act(event, payload?): Promise<Ack> }`. The session `{ roomCode, playerId }` is stored in `sessionStorage["copycat.session"]`. Every emit uses `socket.emitWithAck` with a timeout.
**Behavior:** Home shows a short "how to play" (3 steps), a `JoinForm` (room code, nickname, the disabled and pending states from Task 2), and, for admins, **Create Game**, which opens a deck picker. Deck Details **Host Game** calls `createGame` and goes to `/game/:code`. GamePage shows the view for `state.phase`, and goes to `/game` if there's no state and no session. The Lobby shows a large room code, the `PlayerList` (disconnected players faded), the host's **Start Game** (with the "Need at least 3 players" error), and **Leave**.
- [x] Failing Vitest test: `JoinForm` disables its button when the room code or nickname is empty, and while the request is pending.
- [x] Implement it. Run the tests, lint and build. Manual check in 3 tabs: the host creates a game, and 2 players join and show up live. Commit.

### Task 14: Round views
**Files:** Create `pages/game/WritingPhase.tsx`, `ChoosingPhase.tsx`, `RoundResults.tsx` and `FinalResults.tsx`, and `components/GameTimer.tsx`, `AnswerCard.tsx`, `Leaderboard.tsx` and `HostControls.tsx`.
**Props:** `Leaderboard({ standings, showRoundPoints, highlightId })`. `AnswerCard({ text, disabled?, selected?, onSelect?, author?, votes?, isTurnPlayerAnswer? })`. `GameTimer({ endsAt })`, which turns red under 10 s and counts down from a `Date.now()` interval. `HostControls({ phase })` shows Start, Skip to Results (choosing), Next Question (roundResults) and End Game (always, behind `ConfirmDialog`). After the player submits or votes, the button reads "Submitted ✓" and "Waiting for other players…" appears. While waiting on the turn player, show "Waiting for {nickname}…". The final screen has **Play Again** (the host makes a new game with the same deck), **Back to Decks** and **Leave**.
- [x] Failing Vitest tests: the `AnswerCard` for your own answer is disabled while the others can be clicked (Acceptance Test 3, UI side). `Leaderboard` shows places 1, 1, 3 for a tie and hides round points when `showRoundPoints` is false. `GameTimer` gets a red class under 10 s. Answer text with `<b>` is shown as plain text.
- [x] Implement it, run the tests, lint and build. Manual check: a full game in 3–4 tabs, and every tab changes phase together. Commit.

## Phase E: Results and history

### Task 15: Save games, and the history API
**Files:** Create `server/src/db/gamesRepo.ts`, `src/routes/games.ts` and `tests/games.test.ts`. Modify `socket.ts` (connect `onRoundEnd` and `onGameEnd`, and create the DB game when the game starts) and `index.ts`.
**Produces:** `createGameRecord(hostId, deck, players): Promise<{ gameId; playerIds: Map<livePlayerId, dbPlayerId> }>`, `saveRound(gameId, round)`, `finishGame(gameId, standings, winnerNickname)`, `markInProgressIncomplete()`, `listGames(hostId)` (id, playedAt, deckTitle, winnerNickname, status) and `getGame(id)` (rounds with answers, plus the final standings). DB errors are logged and never crash a live game. Routes: `GET /api/games` and `GET /api/games/:id`, which need auth and return 403 if you didn't host that game.
- [x] Failing tests: a full game through the repo makes 1 game, N rounds, and answers with vote counts, and its status is `completed`. `markInProgressIncomplete` changes the status. Another admin gets 403 on `/api/games/:id`. After the deck is deleted, `getGame` still returns `deckTitle` and the question text (Review Focus 5).
- [x] Implement it, run the tests (expect PASS), and commit.

### Task 16: Game History and Game Results pages
**Files:** Create `pages/GameHistoryPage.tsx` and `pages/GameResultsPage.tsx`. Modify `App.tsx` (protected `/history` and `/history/:gameId`) and `api.ts`.
**Behavior:** The history page lists date, deck, winner, and a status badge (Incomplete). The results page shows each round's question and its `AnswerCard`s (author, votes, a "real answer" badge), then the final `Leaderboard`. Both have loading and error states.
- [x] Failing Vitest test: GameHistory shows the "Incomplete" badge for an incomplete game (mocked fetch).
- [x] Implement it. Run the tests and build. Manual check: Acceptance Test 5. Commit.

## Phase F: Reliability

### Task 17: Rejoining
**Files:** `server/src/socket.ts`, `context/GameContext.tsx`, `tests/socket.test.ts`.
**Behavior:** `rejoinRoom({ roomCode, playerId })` ties the new socket to the player, marks them connected, and sends the state. An unknown room or player gets an `{ ok:false }` ack, and the client clears the session. The client sends `rejoinRoom` from the session on every `connect` event (which covers both refresh and auto-reconnect). Disconnected players are already skipped by the Task 11 rules. A disconnected host keeps the game open.
- [x] Failing tests: a player who disconnects and rejoins during each phase gets that phase back with their score unchanged. A disconnected non-turn player doesn't block writing or choosing. An unknown playerId fails the rejoin.
- [x] Implement it and run the tests. Manual check: refresh a tab during each phase. Commit.

## Phase G: Nice-to-haves (only after A–F are green)
- [x] **Task 18, theme:** `ThemeContext` adds or removes the `dark` class on `<html>` and saves the choice in localStorage. Use Tailwind 4's `@custom-variant dark` in `index.css`. Put the toggle in the hamburger menu. Test: toggling flips the class.
- [x] **Task 19, Duplicate deck:** `POST /api/decks/:id/duplicate` (auth) copies any deck to the caller, titled "Copy of …". Add a button on Deck Details. Tests: 201, and the copy belongs to the caller.
- [x] **Task 20, QR code:** use `qrcode.react` in the Lobby to encode `${location.origin}/game?code=XXXX`. `JoinForm` fills in the code from `?code`.
- [x] **Task 21, docs:** update the README status table and the run steps (`npm run db:up`, `db:reset`, `.env`), and replace `tasks/todo.md` with this plan's checklist.

---

## Verification (end-to-end)
1. `cd server && npm run db:up && npm run db:reset && npm test`, with every server test passing and no separate dev server.
2. `cd Copycat && npm test && npm run lint && npm run build`, all clean.
3. Run both dev servers. Use the Playwright MCP browser with 4 tabs to go through Acceptance Tests 1–6 from the proposal: bad room code, live lobby, can't vote for your own answer, 3 votes = 3 points, game shows up in History, protected redirects. Also refresh a tab during each phase (Task 17).
4. Use curl to check the 401 and 403 cases on `PUT` and `DELETE /api/decks/:id`, with no token and with a default deck.

## Execution
Native in this session, one task at a time with a commit after each, and one fresh review of the whole branch at the end. I recommend this because the tasks share interfaces closely (types → LiveGame → socket → client). One implementer keeps the names consistent, and the tests at each step catch problems early.

---

## Review (2026-12-07)

All 21 tasks done on branch `feature/full-game`, one commit (or more) per task.

- Server: 97 tests (`npm test` in `server/`). Frontend: 38 tests (`npm test` in `Copycat/`). Lint, typecheck and build are clean.
- Checked in the browser with Playwright: Acceptance Tests 1, 2, 3, 4, 5, 6; a full 4-player, 3-round game; refreshing in every phase; Play Again; light mode.
- Decisions made along the way ("rulings") and anything deferred are recorded in the final summary.

---

# Deck categories, descriptions, search, and the 10 new decks (2026-12-11)

Plan: `~/.claude/plans/graceful-toasting-pearl.md`. Branch: `feature/deck-categories`.
Categories: Busted, Behind Closed Doors, What If, Friends & Dating, Other. `topic` stays the stored field name; the UI calls it "Category".

- [x] Server: schema `description` column, `CATEGORIES` + description validation, repo reads/writes description, duplicate copies it
- [x] Server: replace default decks with the 10 from `BensNotes/new-decks.md`; reset.ts seeds description
- [x] Frontend: types + api, `lib/categories.ts`, Deck Editor category select + description, DecksPage search + category buttons, DeckCard + DeckDetailsPage show description
- [x] Tests: update server deck/game/socket tests; add category + description tests; DecksPage.test; editor category test
- [x] Verify: server typecheck + tests, frontend tests + lint + build, db:reset, browser check
- [x] Docs: README, study guide

Result: server 114/114 tests, frontend 50/50, typecheck, lint and build clean. Browser check (Playwright) passed: category buttons, description search, "No decks match.", category required in the editor, Other appears once used, duplicate keeps category + description, a full round on The Future deck. The 5 "Saving game results failed" log lines in the server test output also appear on `main` (socket tests end while a save is queued); they are not from this change.

# Accessibility basics, WCAG 2.2 AA (2026-12-11)

Plan: `~/.claude/plans/graceful-toasting-pearl.md`. Branch: `feature/accessibility`.

- [x] Restart the stale Vite dev server
- [x] Colors: light-mode remaps (red, emerald, sky, amber), "Real answer" badge, question numbers, red button, reduced motion, scroll padding
- [x] Page titles (`usePageTitle`) and focus on route / phase change (`useFocusHeading`)
- [x] Live game: `<main>`, phase announcements, lobby `h1`, player count, 10-second timer warning, status lines, leaderboard labels, "Your pick", player initials hidden
- [x] Confirm dialog keyboard support; menu Escape / close on page change; named navs; skip link; bigger nav targets
- [x] Forms: errors tied to fields, focus first error, `role="alert"`, autocomplete, join hint, focus after adding/removing questions
- [x] Tests: ConfirmDialog, GameTimer, Leaderboard, LoginForm, GamePage, useFocusHeading
- [x] Verify: 60/60 tests, lint, build; axe clean on all pages and game phases in both themes; keyboard pass
- [x] Docs: README Accessibility section

Result: axe-core finds no violations (WCAG 2.2 A/AA + best practice) on every page, the open dialog and menu, and every game phase, in dark and light mode. The only exception was the Vite DevTools badge, which is dev-only. Not done: a setting to turn the timer off (covered by the real-time exception), required-field markers, an answer character counter.

