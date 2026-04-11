// src/services/socket.js
import { io } from "socket.io-client";

let socket = null;

export const getSocket = () => {
  if (socket?.connected) return socket;

  const token = localStorage.getItem("token");
  if (!token) return null;

  // ✅ Reuse existing socket if it exists but isn't connected yet
  if (socket) {
    socket.connect();
    return socket;
  }

  socket = io("http://localhost:5000", {
    auth: { token },
    transports: ["websocket"],
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    autoConnect: true,
  });

  socket.on("connect", () =>
    console.log("✅ Global socket connected:", socket.id)
  );
  socket.on("disconnect", (reason) =>
    console.warn("🔴 Global socket disconnected:", reason)
  );
  socket.on("connect_error", (err) =>
    console.error("❌ Socket error:", err.message)
  );

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
    console.log("🧹 Global socket destroyed");
  }
};

export default getSocket;