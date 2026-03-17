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
dotenv.config();

const app = express();
const server=http.createServer(app);
const io=new Server(server,{
  cors:{
    origin: "http://localhost:3000",
    methods:["GET","POST"]
  }
});
io.on("connection",(socket)=>{
  console.log("🟢 Frontend connected:", socket.id);
   // --- Listen for chat messages from any client ---
  socket.on("chatMessage", (msg) => {
    // Broadcast the message to all connected clients
    io.emit("chatMessage", msg);
  });
  socket.on("disconnect", () => {
    console.log("🔴 Frontend disconnected:", socket.id);
  });
});
app.use(cors({
  origin: "http://localhost:3000", // React frontend
  credentials: true
}));
// ✅ Middleware AVANT routes
app.use(express.json());

// ✅ Routes
app.use("/api/products", productRoutes);
app.use("/api/lots", lotRoutes);
app.use("/api/sensors", sensorsRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/sensorDatas", sensorDataRoutes);
app.use("/api/seuils", seuilRoutes);
app.use("/api/auth",authRoutes);
app.use("/dashboard",dashboardRoutes);
app.use(testRoutes);
app.get("/", (req, res) => {
  res.send("Backend is Running");
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  console.log("✅ MongoDB Atlas connected successfully");

  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT} 🚀`);

    // ✅ Start MQTT service AFTER DB connection
    import("./src/services/client.service.js")
      .then(() => console.log("✅ MQTT service started"))
      .catch(err => console.error(err));
  });
});
export { io };