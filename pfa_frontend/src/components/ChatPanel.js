// src/components/ChatPanel.jsx
import React, { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import { jwtDecode } from "jwt-decode";
import { getMessagesByRoom } from "../services/api.js";
import "../templates/ChatPanel.css";

function ChatPanel({ transporterId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  // ✅ Use refs instead of state for socket (no re-render needed)
  const socketRef = useRef(null);
  const currentUserRef = useRef(null); // ✅ Avoid stale closure in isMyMessage
  const messagesEndRef = useRef(null);
  const loadedRoomRef = useRef(null); // ✅ Track which room history was loaded

  // ─── Decode Token ────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;

    try {
      const decoded = jwtDecode(token);
      const user = {
        id: decoded._id || decoded.id,
        name: decoded.name || decoded.email || "Me",
        role: decoded.role || "user",
      };
      setCurrentUser(user);
      currentUserRef.current = user; // ✅ Keep ref in sync
      console.log("👤 Current user:", user);
    } catch (err) {
      console.error("Token decode error:", err);
    }
  }, []);

  // ─── Load Historical Messages ─────────────────────────────────────
  useEffect(() => {
    if (!transporterId) return;
    if (loadedRoomRef.current === transporterId) return; // ✅ Prevent reload

    const loadHistory = async () => {
      try {
        const res = await getMessagesByRoom(transporterId);
        const history = res.data || [];

        // ✅ Deduplicate by _id from the start
        setMessages(deduplicateMessages(history));
        loadedRoomRef.current = transporterId;

        console.log(
          `📜 Loaded ${history.length} messages for room: ${transporterId}`
        );
      } catch (err) {
        if (err?.response?.status === 404) {
          setMessages([]); // No history yet
          loadedRoomRef.current = transporterId;
        } else {
          console.error("❌ Failed to load message history:", err);
        }
      }
    };

    loadHistory();
  }, [transporterId]);

  // ─── Socket Setup ─────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token || !transporterId) return;

    // ✅ Disconnect previous socket if room changes
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }

    const sock = io("http://localhost:5000", {
      transports: ["websocket"],
      auth: { token },
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socketRef.current = sock;

    sock.on("connect", () => {
      console.log("✅ Chat socket connected:", sock.id);
      setConnected(true);
      sock.emit("joinRoom", transporterId);
    });

    sock.on("chatMessage", (msg) => {
      console.log("📨 Received message:", msg);
      setMessages((prev) => {
        // ✅ Deduplicate against existing messages
        if (
          msg._id &&
          prev.some((m) => m._id?.toString() === msg._id?.toString())
        ) {
          return prev;
        }
        return [...prev, msg];
      });
    });

    sock.on("disconnect", (reason) => {
      console.warn("🔴 Chat disconnected:", reason);
      setConnected(false);
    });

    sock.on("connect_error", (err) => {
      console.error("❌ Socket error:", err.message);
      setConnected(false);
    });

    // ✅ Full cleanup - leave room AND disconnect
    return () => {
      console.log("🧹 Cleaning up socket for room:", transporterId);
      sock.emit("leaveRoom", transporterId); // ✅ Tell server to clean up
      sock.off("connect");
      sock.off("chatMessage");
      sock.off("disconnect");
      sock.off("connect_error");
      sock.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [transporterId]);

  // ─── Auto Scroll ──────────────────────────────────────────────────
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Helpers ──────────────────────────────────────────────────────

  // ✅ Deduplicate utility
  const deduplicateMessages = (msgs) => {
    const seen = new Set();
    return msgs.filter((msg) => {
      const id = msg._id?.toString();
      if (!id || seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  };

  // ✅ Use ref to avoid stale closure bug
  const isMyMessage = useCallback(
    (msg) => {
      const user = currentUserRef.current || currentUser;
      if (!user) return false;

      if (
        msg.senderId &&
        user.id &&
        msg.senderId.toString() === user.id.toString()
      ) {
        return true;
      }
      return false;
    },
    [currentUser]
  );

  const formatTime = (dateStr) => {
    if (!dateStr) return "";
    try {
      return new Date(dateStr).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "";
    }
  };

  // ─── Send Message ─────────────────────────────────────────────────
  const sendMessage = (e) => {
    e.preventDefault();
    const sock = socketRef.current; // ✅ Read from ref, not state

    if (!input.trim() || !sock || !connected) return;

    sock.emit("chatMessage", {
      roomId: transporterId,
      message: input.trim(),
    });

    setInput("");
  };

  // ─── Keyboard Shortcut ────────────────────────────────────────────
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      sendMessage(e);
    }
  };

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <div className="chat-header-left">
          <h3>💬 Chat</h3>
          {currentUser && (
            <span className="chat-user-name">
              You: <strong>{currentUser.name}</strong>
            </span>
          )}
        </div>
        <span className={`connection-status ${connected ? "online" : "offline"}`}>
          {connected ? "● Online" : "○ Offline"}
        </span>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="no-messages">
            <p>No messages yet.</p>
            <p>Start the conversation!</p>
          </div>
        ) : (
          messages.map((msg, i) => {
            const mine = isMyMessage(msg);
            return (
              <div
                key={msg._id?.toString() || `msg-${i}`}
                className={`chat-bubble ${mine ? "mine" : "theirs"}`}
              >
                {!mine && (
                  <span className="bubble-sender">
                    {msg.senderName || "Unknown"}
                    {msg.senderRole && (
                      <span className="bubble-role"> ({msg.senderRole})</span>
                    )}
                  </span>
                )}

                {mine && (
                  <span className="bubble-sender-mine">You</span>
                )}

                <div className="bubble-content">
                  <p className="bubble-text">{msg.message}</p>
                  <span className="bubble-time">
                    {formatTime(msg.createdAt)}
                  </span>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form onSubmit={sendMessage} className="chat-input-form">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={connected ? "Type a message..." : "Connecting..."}
          disabled={!connected}
          className="chat-input"
          maxLength={1000}
        />
        <button
          type="submit"
          disabled={!connected || !input.trim()}
          className="chat-send-btn"
        >
          ➤
        </button>
      </form>
    </div>
  );
}

export default ChatPanel;