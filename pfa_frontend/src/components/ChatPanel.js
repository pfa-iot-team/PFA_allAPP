import React, { useState, useEffect } from "react";
import { io } from "socket.io-client";

function ChatPanel() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const sock = io("http://localhost:5000");
    setSocket(sock);

    sock.on("chatMessage", (msg) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => sock.disconnect();
  }, []);

  const sendMessage = () => {
    if (!input.trim()) return;
    const msg = { sender: "admin", message: input };
    setMessages(prev => [...prev, msg]);
    socket.emit("chatMessage", msg);
    setInput("");
  };

  return (
    <div className="chat-panel">
      <h3>Chat Distributeur</h3>
      <div className="chat-box">
        {messages.map((msg, i) => (
          <div key={i} className={`message ${msg.sender}`}>
            {msg.message}
          </div>
        ))}
      </div>
      <div className="chat-input">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="message..."
        />
        <button onClick={sendMessage}>Send</button>
      </div>
    </div>
  );
}

export default ChatPanel;