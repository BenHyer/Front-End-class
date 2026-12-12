# Copycat

Copycat is a live multiplayer party trivia game where the questions are about the players themselves.

An admin logs in, picks a deck, and hosts a game. Other players join with a room code (or a QR code) and a nickname, and don't need an account. Each round asks a question about one player, like *"What is Sam's favorite movie?"*. That player writes their real answer, and everyone else writes a guess or a joke. Then all the answers are shown without names, everyone votes for their favorite, and each vote is worth 1 point. When the game ends, the results are saved to the host's Game History. Admins can also create, edit, duplicate, delete, and import decks of questions.


## Technologies

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Socket.IO client, sonner (toasts), qrcode.react
- **Backend:** Node.js, Express (REST API), Socket.IO (real-time game), run with tsx
- **Database:** PostgreSQL 16 running in Docker, accessed with `pg` and plain SQL
- **Auth:** bcrypt password hashing and JWT tokens
- **Testing:** `node:test` for the server (real Socket.IO clients and a separate test database), and Vitest with React Testing Library for the frontend

## Setup

You need Node.js 22+ and Docker Desktop

### 1. Install dependencies

The frontend (`Copycat/`) and the server (`server/`) are separate npm projects:

```bash
cd server
npm install
cd ../Copycat
npm install
```

### 2. Configure the database (first time only)

Make sure Docker Desktop is running, then:

```bash
cd server
cp .env.example .env   # then set JWT_SECRET to a long random string
npm run db:up          # starts PostgreSQL in Docker (creates the copycat and copycat_test databases)
npm run db:reset       # creates the tables, the default decks, and the demo admin account
```

The defaults in `.env` already match the Docker container (`postgres://copycat:copycat@localhost:5432/copycat`). `npm run db:reset` wipes all data, so only run it again if you want a fresh start. The tests use the separate `copycat_test` database, so they never touch your dev data.

### 3. Start the backend

```bash
cd server
npm run db:up     # start PostgreSQL if it isn't already running
npm run dev
```

The server runs at <http://localhost:3001> and restarts when you save a file. To check it, open <http://localhost:3001/api/health>. It should return `{"ok":true}`.

### 4. Start the frontend

In a second terminal:

```bash
cd Copycat
npm run dev
```

Then open <http://localhost:5173>. The frontend connects to the server at `http://localhost:3001` by default. You can change that by setting `VITE_SERVER_URL`.

## Test account

`npm run db:reset` creates an admin account with the username **`instructor`**. The password is in my Canvas submission. Only its bcrypt hash is in this repo. You can also make your own account with **Create an account**.

## Testing the main features

### Manually

1. Open the menu (☰), choose **Log in**, and sign in as `instructor`. You can also click **Create an account**.
2. Go to **Decks** to browse, create, edit, duplicate, or import a deck.
3. On **Home**, pick a deck and click **Create Game**. The lobby shows a room code and a QR code.
4. Open two more browser tabs at <http://localhost:5173>, enter the room code and a nickname, and click **Join**.
5. As host, click **Start Game** (it needs 3 players). Write answers, vote, and check the round leaderboard. Try the host controls: **Skip to Results**, **Next Question**, and **End Game**.
6. Refresh one player's tab in the middle of a game to check that they rejoin with their score.
7. When the game is over, open **Game History** in the menu and click a game to see each round's answers and the final standings.

### Automated tests

```bash
cd server
npm test     # needs the database running (npm run db:up)
cd ../Copycat
npm test
```

## Known bugs and limitations

Every feature in the proposal is done. These are the known limitations:

- **Live games only live in the server's memory.** If the server restarts during a game, the game can't continue. It shows up in Game History as **Incomplete**, with the rounds that were already played.
- **Joining from a phone needs extra setup.** The QR code and the server address both use `localhost`, so a phone scanning the QR code can't reach the game. To play on phones on the same Wi-Fi, run Vite with `--host` and set `VITE_SERVER_URL` and `CLIENT_URL` to your computer's local IP address.
- **A game needs at least 3 players to start.**
- **It only runs locally.** It isn't deployed anywhere, and it needs Docker for the database.
