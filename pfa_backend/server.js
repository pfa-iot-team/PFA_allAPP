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
import jwt from "jsonwebtoken";

dotenv.config();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ["GET", "POST"],
    credentials: true
  },
  transports: ["websocket", "polling"]
});

// ---------------- Socket.IO JWT Authentication ----------------
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;
    if (!token) throw new Error("No token provided");
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    socket.user = decoded; // attach user info to socket
    next();
  } catch (err) {
    console.error("Socket auth failed:", err.message);
    next(new Error("Authentication error"));
  }
});

// ---------------- Socket.IO Connection ----------------
io.on("connection", (socket) => {
  const userName = socket.user?.name || socket.user?.id || "Unknown";
  console.log(`🟢 ${userName} connected (${socket.id})`);

  // Join private room
  socket.on("joinRoom", (transporterId) => {
    socket.join(transporterId);
    console.log(`${userName} joined room ${transporterId}`);
  });

  // Chat messages
  socket.on("chatMessage", ({ roomId, message }) => {
    if (!roomId) return;
    io.to(roomId).emit("chatMessage", {
      sender: socket.user.role,
      message,
      timestamp: new Date().toISOString(),
    });
  });

  // Disconnect
  socket.on("disconnect", () => {
    console.log(`🔴 ${userName} disconnected`);
  });
});

// ---------------- Middleware ----------------
app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));
app.use(express.json()); // must come BEFORE routes

// ---------------- Routes ----------------
app.use("/api/products", productRoutes);
app.use("/api/lots", lotRoutes);
app.use("/api/sensors", sensorsRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/sensorDatas", sensorDataRoutes);
app.use("/api/seuils", seuilRoutes);
app.use("/api/auth", authRoutes);
app.use("/dashboard", dashboardRoutes);
app.use(testRoutes);

app.get("/", (req, res) => {
  res.send("Backend is Running");
});

// ---------------- Start Server ----------------
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    console.log("✅ MongoDB connected successfully");

    server.listen(PORT, () => {
      console.log(`Server running on port ${PORT} 🚀`);

      // Start MQTT service AFTER DB connection
      import("./src/services/client.service.js")
        .then(() => console.log("✅ MQTT service started"))
        .catch(err => console.error(err));
    });
  })
  .catch(err => console.error("❌ MongoDB connection failed:", err));

export { io };