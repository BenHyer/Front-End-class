// =====================================================================
// index.ts: the server's entry point
// =====================================================================
// One Node process runs BOTH:
//   - Express   -> normal HTTP API routes (decks now, auth/history later)
//   - Socket.IO -> the live game connection
// They share one HTTP server on one port, so the frontend only needs one URL.
//
// Run it with: npm run dev   (tsx watches the files and restarts on save)
// ---------------------------------------------------------------------

// 1. IMPORTS
//    - express (default export)
//    - cors (default export)
//    - createServer from "node:http"
//    - Server from "socket.io"
//    - your decks router from "./routes/decks.js"
//    - your socket setup function from "./socket.js"
//    NOTE: with "module": "NodeNext", local imports end in ".js" even though
//    the files are ".ts". TypeScript maps them for you.

import express from "express";
import cors from "cors";
import { createServer } from "node:http";
import { Server } from "socket.io";
import decksRouter from "./routes/decks.js";
import setupSocket from "./socket.js";

// 2. CONSTANTS
//    - PORT: the server's port (e.g. 3001; Vite already uses 5173)
//    - CLIENT_URL: where the React app runs ("http://localhost:5173").
//      Both CORS and Socket.IO need it so the browser allows the requests.
const PORT = 3001;
const CLIENT_URL = "http://localhost:5173";


// 3. EXPRESS APP
//    - Create the app with express().
//    - app.use(cors({ origin: CLIENT_URL })): lets the React app call the API.
//      Without it, the browser blocks requests from port 5173 to 3001.
//    - app.use(express.json()): parses JSON request bodies into req.body.
//      You don't need it for GET routes yet, but POST/PUT will.

const app = express();
app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());


// 4. ROUTES
//    - app.use("/api/decks", decksRouter): every route in routes/decks.ts
//      is now prefixed with /api/decks.
//    - Optional: a GET "/api/health" route that sends { ok: true }, so you
//      can quickly check the server is up in the browser.

app.use("/api/decks", decksRouter);
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
}); 

// 5. HTTP SERVER + SOCKET.IO
//    - Wrap the Express app: const httpServer = createServer(app)
//    - Create Socket.IO on that same server, with
//      cors: { origin: CLIENT_URL } in its options.
//    - Call your socket setup function and pass it the io object.

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: CLIENT_URL },
});

setupSocket(io);

// 6. START LISTENING
//    - Call httpServer.listen(PORT, ...), NOT app.listen.
//      app.listen would make a second server that Socket.IO isn't attached to.
//    - Log the URL so you know it started.

httpServer.listen(PORT, () => {
  console.log(`Server listening at http://localhost:${PORT}`);
});