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

- **Decks** are lists of questions. Each deck has a **category** (Busted, Behind Closed Doors, What If, Friends & Dating, or Other) and an optional short description. The Decks page filters by category and has a search box that matches titles and descriptions. The app comes with 10 built-in decks of 11 questions each. Questions use a `{player}` placeholder, which is replaced with the nickname of the player the question is about.
- **Admins** log in to create and edit their own decks, host games, and view their game history. **Players** don't need an account. They join with a room code and a nickname.
- **The host** gets a room code (and a QR code) to share, waits in the lobby while players join, then starts the game. The host plays too, and can skip to the results, move to the next question, or end the game early.

## Project status

Every required feature from the proposal is working, plus all the "should have" and "nice to have" items below.

| Feature | Status |
| --- | --- |
| Admin sign up, login, logout, and protected pages | ✅ Done |
| Browse decks by category and search them; create, edit, delete, and duplicate decks | ✅ Done |
| Import questions from a plain-text file (one per line) | ✅ Done |
| Host a game with a generated room code; join with a code and nickname | ✅ Done |
| Writing phase with a 60-second timer, voting, automatic scoring, leaderboards | ✅ Done |
| Host controls: Start Game, Skip to Results, Next Question, End Game | ✅ Done |
| Results saved after each round; Game History and Game Results pages | ✅ Done |
| Rejoin after a refresh or a dropped connection | ✅ Done |
| Games cut off by a server restart are marked **Incomplete** | ✅ Done |
| Dark/light mode, QR code to join | ✅ Done |
| Accessibility: WCAG 2.2 AA basics (see below) | ✅ Done |
| Server tests (`node:test`) and frontend tests (Vitest + Testing Library) | ✅ Done |

## Accessibility

The app aims for **WCAG 2.2 level AA**.

- **Screen readers:**
  - Each page has its own tab title, e.g. `Decks · Copycat` or `Vote · Room ABCD · Copycat`.
  - When the page or game phase changes, focus moves to the new heading, and a status message says what happened ("Voting started for question 2").
  - The timer warns once when 10 seconds are left.
  - Errors are announced and linked to their fields.
  - The leaderboard reads as "Place 1, Ann, this round +2, total 5".
- **Keyboard:**
  - Everything works without a mouse, and every control shows a focus ring.
  - A "Skip to content" link comes first.
  - The confirm dialog keeps Tab inside it, closes with Escape, and returns focus to the button that opened it.
  - The menu closes with Escape.
- **Color:**
  - All text meets 4.5:1 contrast in both dark and light mode.
  - Nothing is shown by color alone: your picked answer also says "Your pick".
  - The "reduce motion" system setting turns off transitions.
- **Forms:** real labels, `autocomplete` hints for login, and hints that stay visible while you type.

**How it was checked:**
- [axe-core](https://github.com/dequelabs/axe-core) scans of every page and every game phase, in both themes, show no violations.
- A keyboard-only run through the app.
- Unit tests for the dialog, the timer warning, focus moves, the leaderboard labels and form errors.

The 60-second writing timer can't be turned off. It's part of a live multiplayer round, which WCAG's real-time exception (2.2.1) covers. The player the question is about has no timer.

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

=======================================================================================================================================

- What your application does.
    - Copycat is a live multiplayer party trivia game where the questions are about the players themselves. An admin logs in, picks a deck, and hosts a game. Other players join with a room code (or a QR code) and a nickname, and don't need an account. Each round asks a question about one player, like "What is Sam's favorite movie?". That player writes their real answer, and everyone else writes a guess or a joke. Then all the answers are shown without names, everyone votes for their favorite, and each vote is worth 1 point. When the game ends, the results are saved to the host's Game History. Admins can also create, edit, duplicate, delete, and import decks of questions.

- Which technologies you used.
    - Frontend: React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Socket.IO client, sonner (toasts), qrcode.react
    - Backend: Node.js, Express (REST API), Socket.IO (real-time game), run with tsx
    - Database: PostgreSQL 16 running in Docker, accessed with pg and plain SQL
    - Auth: bcrypt password hashing and JWT tokens
    - Testing: node:test for the server (real Socket.IO clients and a separate test database); Vitest and React Testing Library for the frontend

- How to install dependencies.
    - You need Node.js 22+ and Docker Desktop. The frontend and server are separate npm projects:
cd server
npm install
cd ../Copycat
npm install

- How to start the frontend.
cd Copycat
npm run dev
Then open http://localhost:5173. The frontend connects to the server at http://localhost:3001 by default. You can change that by setting VITE_SERVER_URL.

- How to start or connect to the backend.
    - First make sure you have docker desktop running.
cd server
npm run db:up     # start PostgreSQL if it isn't already running
npm run dev
The server runs at http://localhost:3001 and restarts when you save a file. To check it, open http://localhost:3001/api/health. It should return {"ok":true}.


- How to configure the database, if applicable.
    - Only needed the first time:
cd server
cp .env.example .env   # then set JWT_SECRET to a long random string
npm run db:up          # starts PostgreSQL in Docker (creates the copycat and copycat_test databases)
npm run db:reset       # creates the tables, the default decks, and the demo admin account
The defaults in .env already match the Docker container (postgres://copycat:copycat@localhost:5432/copycat). npm run db:reset wipes all data, so only run it again if you want a fresh start. The tests use the separate copycat_test database, so they never touch your dev data.

- How to test the main features.
Manually:
1. Open the menu (☰), choose Log in, and sign in as instructor (password is in my Canvas submission). You can also click Create an account.
2. Go to Decks to browse, create, edit, duplicate, or import a deck.
3. On Home, pick a deck and click Create Game. The lobby shows a room code and a QR code.
4. Open two more browser tabs at http://localhost:5173, enter the room code and a nickname, and click Join.
5. As host, click Start Game (it needs 3 players). Write answers, vote, and check the round leaderboard. Try the host controls: Skip to Results, Next Question, and End Game.
6. Refresh one player's tab in the middle of a game to check that they rejoin with their score.
7. When the game is over, open Game History in the menu and click a game to see each round's answers and the final standings.

Automated tests:
cd server
npm test     # needs the database running (npm run db:up)
cd ../Copycat
npm test


- Any known bugs or incomplete functionality.
Every feature in the proposal is done. These are the known limitations:
- Live games are only kept in the server's memory. If the server restarts during a game, the game can't continue. It shows up in Game History as Incomplete, with the rounds that were already played.
- Joining from a phone doesn't work without extra setup. The QR code and the server address both use localhost, so a phone scanning the QR code can't reach the game. To play on phones on the same Wi-Fi, you would need to run Vite with --host and set VITE_SERVER_URL and CLIENT_URL to your computer's local IP address.
- A game needs at least 3 players to start.
- It only runs locally. It isn't deployed anywhere, and it needs Docker for the database.

