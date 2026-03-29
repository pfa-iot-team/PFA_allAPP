// src/components/ChatPanel.js
import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";
import "../templates/Transporters.css"; 
function ChatPanel({ transporterId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || !transporterId) return;

    const sock = io("http://localhost:5000", {
      transports: ["websocket"],
      auth: { token },
    });

    setSocket(sock);

    sock.on("connect", () => {
      console.log("✅ Connected:", sock.id);
      sock.emit("joinRoom", transporterId); // 🔥 IMPORTANT
    });

    sock.on("chatMessage", (msg) => {
      setMessages((prev) => [...prev, msg]); // ✅ ONLY here
    });

    sock.on("connect_error", (err) => {
      console.error("Socket error:", err.message);
    });

    return () => sock.disconnect();
  }, [transporterId]);

  const sendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    socket.emit("chatMessage", {
      roomId: transporterId,
      message: input,
    });

    setInput(""); // ❌ DO NOT add message manually
  };

  return (
    <div className="chat-panel">
      <h3>Chat</h3>

      <div className="chat-messages">
        {messages.map((msg, i) => (
          <div key={i} className={`chat-messages ${msg.sender}`}>
            <strong>{msg.sender}:</strong> {msg.message}
          </div>
        ))}
      </div>

      <form onSubmit={sendMessage}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Message..."
        />
        <button type="submit">Send</button>
      </form>
    </div>
  );
}

export default ChatPanel;