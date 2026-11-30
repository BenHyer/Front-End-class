// =====================================================================
// socket.ts: the live game over Socket.IO
// =====================================================================
// Check-in goal (Acceptance Test 2): two tabs join the same room with
// different nicknames, and both see both names in the lobby without
// refreshing.
//
// THE SERVER IS IN CHARGE. It keeps the real list of players, and clients
// only display what the server sends them.
// ---------------------------------------------------------------------

// 1. IMPORTS
//    - the Server and Socket types from "socket.io"

// 2. IN-MEMORY ROOM STATE
//    - A LivePlayer type: playerId, socketId, nickname (more later: score,
//      isHost, isConnected...).
//    - A Map from roomCode to that room's array of LivePlayer.
//    - For now, skip createGame and hard-code one open room, e.g. "TEST",
//      so players have something to join before auth exists.

// 3. EXPORT A SETUP FUNCTION that takes `io`
//    Inside it: io.on("connection", (socket) => { ... }) runs once per
//    connected browser tab. Register this socket's events inside it.

// 4. EVENT: "joinRoom"   payload: { roomCode, nickname }
//    Validate first. On failure, emit "error" with a message to THIS socket
//    only (socket.emit), and stop.
//      - room doesn't exist          -> "Room not found"
//      - nickname empty after trim   -> "Enter a nickname"
//      - nickname already in room    -> "Nickname already taken"
//        (compare case-insensitively: "Ben" and "ben" are the same person)
//    On success:
//      - Add the player to the room's array (crypto.randomUUID() for playerId).
//      - socket.join(roomCode): puts this socket in the Socket.IO room.
//      - Remember the roomCode on the socket (socket.data.roomCode) so the
//        disconnect handler knows which room to update.
//      - io.to(roomCode).emit("playerList", players): sends the new list to
//        EVERYONE in the room, including the player who just joined.
//        Sending the whole list (not just "X joined") keeps every screen in sync.

// 5. EVENT: "disconnect"   (built in; fires when a tab closes or refreshes)
//    - Remove this socket's player from its room.
//    - Send the updated "playerList" to the room again.
//    (Rejoining after a disconnect is a later step. For now, leaving
//    means you're gone.)

// LATER: startGame, submitAnswer, submitVote, skipVoting, nextQuestion,
// endGame, and phase/timer logic.
