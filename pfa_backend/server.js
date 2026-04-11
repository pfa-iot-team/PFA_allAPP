// server.js
import express from "express";
import http from "http";
import { Server } from "socket.io";
import dotenv from "dotenv";
import cors from "cors";
import connectDB from "./src/config/db.js";
import productRoutes from "./routes/product.routes.js";
import lotRoutes from "./routes/lot.routes.js";
import sensorsRoutes from "./routes/sensor.routes.js";
import alertRoutes from "./routes/alert.routes.js";
import sensorDataRoutes from "./routes/sensordata.routes.js";
import seuilRoutes from "./routes/seuil.routes.js";
import authRoutes from "./routes/auth.routes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import testRoutes from "./routes/test.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { saveMessage } from "./src/controllers/message.controller.js";
import jwt from "jsonwebtoken";
import User from "./src/models/User.js"; // ✅ Import User model

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true,
  },
  transports: ["websocket", "polling"],
});

// ── Socket.IO JWT Authentication ────────────────────────────────
io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) throw new Error("No token provided");

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ Fetch full user from DB to get real name
    const userId = decoded._id || decoded.id;
    const userFromDB = await User.findById(userId).select(
      "name email role"
    );

    if (userFromDB) {
      // ✅ Attach full user info from DB
      socket.user = {
        _id: userFromDB._id.toString(),
        id: userFromDB._id.toString(),
        name: userFromDB.name,
        email: userFromDB.email,
        role: userFromDB.role,
      };
    } else {
      // Fallback to token data
      socket.user = {
        _id: decoded._id || decoded.id,
        id: decoded._id || decoded.id,
        name: decoded.name || decoded.email || "Unknown",
        email: decoded.email || "",
        role: decoded.role || "user",
      };
    }

    console.log(
      `🔐 Socket auth OK: ${socket.user.name} (${socket.user.role})`
    );
    next();
  } catch (err) {
    console.error("Socket auth failed:", err.message);
    next(new Error("Authentication error"));
  }
});

// ── Socket.IO Connection ─────────────────────────────────────────
io.on("connection", (socket) => {
  console.log(
    `🟢 ${socket.user.name} connected (${socket.id})`
  );

  // ✅ Join room
  socket.on("joinRoom", (roomId) => {
    socket.join(roomId);
    console.log(`📌 ${socket.user.name} joined room: ${roomId}`);
  });

  // ✅ Handle chat message
  socket.on("chatMessage", async ({ roomId, message }) => {
    if (!roomId || !message?.trim()) return;

    try {
      // ✅ Save to MongoDB with real user name
      const savedMessage = await saveMessage({
        roomId,
        senderId: socket.user._id,
        senderName: socket.user.name,   // ✅ Real name from DB
        senderRole: socket.user.role,
        message: message.trim(),
      });

      const msgPayload = {
        _id: savedMessage._id.toString(),
        roomId,
        senderId: socket.user._id,
        senderName: socket.user.name,   // ✅ Real name
        senderRole: socket.user.role,
        message: savedMessage.message,
        createdAt: savedMessage.createdAt,
      };

      console.log(
        `💬 [${roomId}] ${socket.user.name} (${socket.user.role}): ${message}`
      );

      // ✅ Broadcast to everyone in the room
      io.to(roomId).emit("chatMessage", msgPayload);
    } catch (err) {
      console.error("❌ Error saving message:", err);
      // Fallback broadcast without saving
      io.to(roomId).emit("chatMessage", {
        _id: Date.now().toString(),
        roomId,
        senderId: socket.user._id,
        senderName: socket.user.name,
        senderRole: socket.user.role,
        message: message.trim(),
        createdAt: new Date().toISOString(),
      });
    }
  });

  socket.on("disconnect", () => {
    console.log(`🔴 ${socket.user.name} disconnected`);
  });
});

// ── Middleware ───────────────────────────────────────────────────
app.use(cors({ origin: "http://localhost:3000", credentials: true }));
app.use(express.json());

// ── Routes ──────────────────────────────────────────────────────
app.use("/api/products", productRoutes);
app.use("/api/lots", lotRoutes);
app.use("/api/sensors", sensorsRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/sensorDatas", sensorDataRoutes);
app.use("/api/seuils", seuilRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/dashboard", dashboardRoutes);
app.use(testRoutes);

app.get("/", (req, res) => res.send("Backend is Running"));

const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    console.log("✅ MongoDB connected");
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      import("./src/services/client.service.js")
        .then(() => console.log("✅ MQTT service started"))
        .catch((err) => console.error(err));
    });
  })
  .catch((err) =>
    console.error("❌ MongoDB connection failed:", err)
  );

export { io };