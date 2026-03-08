import { io } from "socket.io-client";

export function createSocket(accessToken) {
  return io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000", {
    transports: ["websocket"],
    withCredentials: true,
    auth: {
      token: accessToken,
    },
  });
}
