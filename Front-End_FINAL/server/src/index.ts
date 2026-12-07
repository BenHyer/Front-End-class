// =====================================================================
// index.ts: the server's entry point
// =====================================================================
// One Node process runs BOTH Express (HTTP API) and Socket.IO (live game)
// on one port. The app itself is built in app.ts so tests can reuse it.
//
// Run it with: npm run dev   (tsx watches the files and restarts on save)
// ---------------------------------------------------------------------

import { createAppServer } from "./app.js";
import { markInProgressIncomplete } from "./db/gamesRepo.js";

const PORT = Number(process.env.PORT ?? 3001);

// Games still "in progress" were cut off when the server last stopped.
const cutOff = await markInProgressIncomplete();
if (cutOff > 0) console.log(`Marked ${cutOff} interrupted game(s) as incomplete.`);

const { httpServer } = createAppServer();

// httpServer.listen, NOT app.listen: Socket.IO is attached to httpServer.
httpServer.listen(PORT, () => {
  console.log(`Server listening at http://localhost:${PORT}`);
});
