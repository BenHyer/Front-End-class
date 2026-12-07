import { io } from "socket.io-client";
import { SERVER_URL } from "./api";

// One shared connection for the whole app. GameProvider connects it the
// first time it's needed.
export const socket = io(SERVER_URL, { autoConnect: false });
