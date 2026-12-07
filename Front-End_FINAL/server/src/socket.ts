
import { Server } from "socket.io";


type LivePlayer = {
  playerId: string;
  socketId: string;
  nickname: string;
};

const rooms = new Map<string, LivePlayer[]>();
rooms.set("TEST", []);

// 3. SETUP FUNCTION
export default function setupSocket(io: Server) {
  io.on("connection", (socket) => {

    // The payload comes from the network, so don't trust its shape.
    socket.on("joinRoom", (payload: unknown) => {
      const { roomCode, nickname } = (payload ?? {}) as { roomCode?: unknown; nickname?: unknown };
      if (typeof roomCode !== "string" || typeof nickname !== "string") {
        socket.emit("joinError", "Enter a room code and nickname");
        return;
      }
      // One socket = one player. Stops a double click from joining twice.
      if (socket.data.roomCode) {
        socket.emit("joinError", "Already in a game");
        return;
      }
      const players = rooms.get(roomCode);
      if (!players) {
        socket.emit("joinError", "Room not found");
        return;
      }
      const trimmedNickname = nickname.trim();
      if (!trimmedNickname) {
        socket.emit("joinError", "Enter a nickname");
        return;
      }
      const nicknameTaken = players.some(player => player.nickname.toLowerCase() === trimmedNickname.toLowerCase());
      if (nicknameTaken) {
        socket.emit("joinError", "Nickname already taken");
        return;
      }

      const playerId = crypto.randomUUID();
      const newPlayer: LivePlayer = { playerId, socketId: socket.id, nickname: trimmedNickname };
      players.push(newPlayer);
      socket.join(roomCode);
      socket.data.roomCode = roomCode;

      io.to(roomCode).emit("playerList", players);
    });

    socket.on("disconnect", () => {
      // your logic (step 3)
        const roomCode = socket.data.roomCode;
        if (!roomCode) {
          return;
        }
        const players = rooms.get(roomCode);
        if (players) {
          const updatedPlayers = players.filter(player => player.socketId !== socket.id);
          rooms.set(roomCode, updatedPlayers);
          io.to(roomCode).emit("playerList", updatedPlayers);
        }
    });

  });
}

