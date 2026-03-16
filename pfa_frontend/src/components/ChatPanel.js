import React, { useState } from "react";

function ChatPanel() {

  const [messages, setMessages] = useState([
    { sender: "admin", text: "Bonjour, nouvelle livraison." }
  ]);

  const [input, setInput] = useState("");

  const sendMessage = () => {

    const newMsg = {
      sender: "me",
      text: input
    };

    setMessages([...messages, newMsg]);

    setInput("");
  };

  return (

    <div className="chat-panel">

      <h3>Chat Distributeur</h3>

      <div className="chat-box">

        {messages.map((msg, i) => (

          <div key={i} className={`message ${msg.sender}`}>
            {msg.text}
          </div>

        ))}

      </div>

      <div className="chat-input">

        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="message..."
        />

        <button onClick={sendMessage}>
          Send
        </button>

      </div>

    </div>

  );
}

export default ChatPanel;