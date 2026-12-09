# Copycat

A live multiplayer party trivia game. The app has two parts that run at the same time: the server (`server/`) and the React frontend (`Copycat/`).

## How to run it

### Requirements

- [Node.js](https://nodejs.org/) 22 or newer (includes npm)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (runs the PostgreSQL database)

### 1. Install dependencies

The frontend and the server are separate npm projects. Install each one:

```bash
cd server
npm install

cd ../Copycat
npm install
```

### 2. Set up the database (first time only)

Make sure Docker Desktop is running, then:

```bash
cd server
cp .env.example .env      # then put a long random string in JWT_SECRET
npm run db:up             # starts PostgreSQL in Docker (creates copycat + copycat_test)
npm run db:reset          # creates the tables, the default decks, and the demo admin
```

`npm run db:reset` wipes the database, so only run it again if you want a fresh start.

**Demo admin account:** `npm run db:reset` also creates an admin account with the username `instructor`. Its password is not in this repo (only its bcrypt hash is, in `server/src/data/demoAdmin.ts`). The password is in my Canvas submission. You can also make your own account with **Create an account**.

### 3. Start the server

In one terminal (Docker must be running):

```bash
cd server
npm run db:up             # if the database isn't already running
npm run dev
```

The server starts at <http://localhost:3001> and restarts when you save a file. To check that it's running, open <http://localhost:3001/api/health>. It should show `{"ok":true}`.

### 4. Start the frontend

In a second terminal:

```bash
cd Copycat
npm run dev
```

Open <http://localhost:5173> in your browser.

### 5. Try it out

1. Open the menu (☰), choose **Log in**, and sign in as `instructor` (password in my Canvas submission), or click **Create an account**.
2. On **Home**, pick a deck under **Host a game** and click **Create Game** (or click **Host Game** on any deck).
3. Open two more browser tabs at <http://localhost:5173>, enter the room code and a name, and click **Join**. You can also scan the QR code in the lobby.
4. Click **Start Game** (it needs 3 players), and play: write answers, vote, and see the leaderboard.
5. After the game, open **Game History** in the menu.

### 6. Run the tests (optional)

```bash
cd server
npm test        # needs the database running (npm run db:up); no dev server needed

cd ../Copycat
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
- **The host** gets a room code (and a QR code) to share, waits in the lobby while players join, then starts the game. The host plays too, and can skip to the results, move to the next question, or end the game early.

## Project status

Every required feature from the proposal is working, plus all the "should have" and "nice to have" items below.

| Feature | Status |
| --- | --- |
| Admin sign up, login, logout, and protected pages | ✅ Done |
| Browse decks by topic; create, edit, delete, and duplicate decks | ✅ Done |
| Import questions from a plain-text file (one per line) | ✅ Done |
| Host a game with a generated room code; join with a code and nickname | ✅ Done |
| Writing phase with a 60-second timer, voting, automatic scoring, leaderboards | ✅ Done |
| Host controls: Start Game, Skip to Results, Next Question, End Game | ✅ Done |
| Results saved after each round; Game History and Game Results pages | ✅ Done |
| Rejoin after a refresh or a dropped connection | ✅ Done |
| Games cut off by a server restart are marked **Incomplete** | ✅ Done |
| Dark/light mode, QR code to join | ✅ Done |
| Server tests (`node:test`) and frontend tests (Vitest + Testing Library) | ✅ Done |

## Tech stack

| Part | Tools |
| --- | --- |
| Frontend (`Copycat/`) | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Socket.IO client, sonner (toasts), qrcode.react |
| Backend (`server/`) | Node.js, Express (REST API), Socket.IO (live game), PostgreSQL (`pg`, plain SQL), bcrypt + JWT for admin login, run with `tsx` |
| Tests | `node:test` for the server (real Socket.IO clients and a test database); Vitest + React Testing Library for the frontend |

## Project structure

```
Front-End_FINAL/
├── Copycat/                 React frontend (Vite dev server on port 5173)
│   └── src/
│       ├── pages/           Home, Decks, Deck Details, Deck Editor, Login, Join Game,
│       │                    Game, Game History, Game Results, Not Found
│       ├── pages/game/      The live game's views: Lobby, Writing, Choosing,
│       │                    Round Results, Final Results
│       ├── components/      Layout (nav + menu), DeckCard, PlayerList, Leaderboard,
│       │                    AnswerCard, GameTimer, HostControls, ProtectedRoute, ...
│       ├── context/         Auth (who's logged in), Game (the live connection), Theme
│       ├── api.ts           HTTP calls to the server (used with TanStack Query)
│       └── socket.ts        The shared Socket.IO connection
├── server/                  Express + Socket.IO backend (port 3001)
│   ├── db/schema.sql        Every table
│   ├── docker-compose.yml   Local PostgreSQL
│   ├── src/
│   │   ├── app.ts           Builds Express + Socket.IO (index.ts starts it)
│   │   ├── routes/          /api/auth, /api/decks, /api/games
│   │   ├── db/              SQL for admins, decks and saved games
│   │   ├── game/            LiveGame (all the game rules), scoring, room codes
│   │   └── socket.ts        Socket.IO events → LiveGame
│   └── tests/               API, socket, game-rule and database tests
└── docs/                    Assignment overview and project proposal
```

## Scripts

**Server (`server/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the server and restarts it when files change |
| `npm start` | Starts the server once, without watching for changes |
| `npm test` | Runs every server test. Needs the database running (`npm run db:up`) |
| `npm run typecheck` | Checks the TypeScript types |
| `npm run db:up` | Starts PostgreSQL in Docker |
| `npm run db:reset` | Wipes the database and re-creates the tables, default decks, and demo admin |

**Frontend (`Copycat/`)**

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server |
| `npm run build` | Type-checks and builds the app for production into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run lint` | Runs ESLint |
| `npm test` | Runs the frontend tests (Vitest) |
