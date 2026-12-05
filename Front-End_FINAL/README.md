# Copycat

A live multiplayer party trivia game. The app has two parts that run at the same time: the server (`server/`) and the React frontend (`Copycat/`).

## How to run it

### Requirements

- [Node.js](https://nodejs.org/) 22 or newer (includes npm)

### 1. Install dependencies

The frontend and the server are separate npm projects. Install each one:

```bash
cd server
npm install

cd ../Copycat
npm install
```

### 2. Start the server

In one terminal:

```bash
cd server
npm run dev
```

The server starts at <http://localhost:3001> and restarts when you save a file. To check that it's running, open <http://localhost:3001/api/health>. It should show `{"ok":true}`.

### 3. Start the frontend

In a second terminal:

```bash
cd Copycat
npm run dev
```

Open <http://localhost:5173> in your browser.

### 4. Try it out

- Open the **Decks** tab to browse the default decks.
- To test the lobby, go to the **Game** tab and join room **`TEST`** with a nickname. Join again from a second browser tab with a different nickname. Both names appear in each tab's player list right away.

### 5. Run the tests (optional)

With the server still running from step 2, open a third terminal:

```bash
cd server
npm test
```

## About the project

Copycat is a live multiplayer party trivia game. Everyone plays on their own phone. The twist: **the questions are about the players themselves.**

Each round, a question is asked about one player, for example *"What is Sam's favorite movie?"*

1. **Writing phase:** That player writes their real answer. Everyone else writes an answer too. They can try to copy what that player would really say, or write something funny. Everyone except the player the question is about has a timer.
2. **Choosing phase:** All the answers are shown anonymously, and each player votes for their favorite. You can't vote for your own answer.
3. **Scoring:** You earn 1 point for every vote your answer gets. A leaderboard shows that round's points and the overall standings.

The game ends when the deck runs out of questions, or when the host ends it early. The final leaderboard is shown and the results are saved.

This is the final project for Advanced Front-End (the *Multiplayer Trivia Platform* assignment). See [`docs/project_overview.md`](docs/project_overview.md) for the assignment and [`docs/proposal.md`](docs/proposal.md) for the full design.

## How it works

- **Decks** are lists of questions grouped by topic (Movies, TV Shows, and so on). Questions use a `{player}` placeholder, which is replaced with the nickname of the player the question is about.
- **Admins** log in to create and edit their own decks, host games, and view their game history. **Players** don't need an account. They join with a room code and a nickname.
- **The host** gets a room code to share, waits in the lobby while players join, then starts the game. During the game the host can skip to the results and move to the next question.

## Project status

The project is in progress.

| Feature | Status |
| --- | --- |
| Browse decks and view a deck's questions | ✅ Done (default decks are stored in memory) |
| Join a room with a code and nickname, with a live lobby player list | ✅ Done (one test room, code `TEST`) |
| Server tests for the lobby | ✅ Done |
| Admin sign up and login, protected pages | ⏳ Planned |
| Create, edit, and delete decks, and import questions from text | ⏳ Planned |
| Hosting games with generated room codes | ⏳ Planned |
| Writing and choosing phases, scoring, and leaderboards | ⏳ Planned |
| PostgreSQL storage and the Game History page | ⏳ Planned |

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend (`Copycat/`) | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Socket.IO client |
| Backend (`server/`) | Node.js, Express (REST API), Socket.IO (live game), run with `tsx` |
| Planned | PostgreSQL, bcrypt and JWT for admin authentication |

## Project structure

```
Front-End_FINAL/
├── Copycat/        React frontend (Vite dev server on port 5173)
│   └── src/
│       ├── pages/        Home, Decks, Deck Details, Join Game, Game, Not Found
│       ├── components/   Layout (bottom nav), DeckCard, PlayerList
│       ├── api.ts        HTTP calls to the server (used with TanStack Query)
│       └── socket.ts     The shared Socket.IO connection
├── server/         Express + Socket.IO backend (port 3001)
│   ├── src/
│   │   ├── index.ts          Starts Express and Socket.IO on one port
│   │   ├── routes/decks.ts   GET /api/decks, GET /api/decks/:id
│   │   ├── data/decks.ts     The default decks
│   │   └── socket.ts         Live game events (joining rooms, the lobby)
│   └── tests/        Socket.IO lobby tests
└── docs/           Assignment overview and project proposal
```

## Scripts

**Server (`server/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start` | Starts the server once, without watching for changes |
| `npm test` | Runs the Socket.IO tests. **The server must already be running** (`npm run dev` in another terminal) |
| `npm run typecheck` | Checks the TypeScript types |

**Frontend (`Copycat/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server |
| `npm run build` | Type-checks and builds the app for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint |
