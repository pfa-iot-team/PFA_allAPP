// routes/message.routes.js
import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import {
  getMessagesByRoom,
  deleteMessagesByRoom,
} from "../src/controllers/message.controller.js";

const router = express.Router();

// GET /api/messages/:roomId - Get messages for a room
router.get("/:roomId", authMiddleware, getMessagesByRoom);

// DELETE /api/messages/:roomId - Clear messages for a room
router.delete("/:roomId", authMiddleware, deleteMessagesByRoom);

export default router;