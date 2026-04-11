// src/controllers/message.controller.js
import Message from "../models/Message.js";

// ✅ Get all messages for a room
export const getMessagesByRoom = async (req, res) => {
  try {
    const { roomId } = req.params;

    if (!roomId) {
      return res.status(400).json({ error: "roomId is required" });
    }

    const messages = await Message.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(100);

    console.log(
      `✅ Fetched ${messages.length} messages for room: ${roomId}`
    );
    res.status(200).json(messages);
  } catch (err) {
    console.error("❌ Error fetching messages:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ Save a message to DB
export const saveMessage = async (messageData) => {
  try {
    const message = new Message(messageData);
    await message.save();
    return message;
  } catch (err) {
    console.error("❌ Error saving message:", err);
    throw err;
  }
};

// ✅ Delete all messages for a room (optional)
export const deleteMessagesByRoom = async (req, res) => {
  try {
    const { roomId } = req.params;
    await Message.deleteMany({ roomId });
    res.status(200).json({ message: "Messages deleted" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};