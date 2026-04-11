// src/components/LogoutButton.js
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { disconnectSocket } from "../services/socket.js";
import "../templates/LogoutButton.css";

const LogoutButton = () => {
  const [showConfirm, setShowConfirm] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    // ✅ Clear token
    localStorage.removeItem("token");

    // ✅ Disconnect socket cleanly
    disconnectSocket();

    // ✅ Redirect to login
    navigate("/login");
  };

  return (
    <>
      {/* Trigger button */}
      <button
        className="logout-btn"
        onClick={() => setShowConfirm(true)}
        title="Logout"
      >
        <span className="logout-icon">🚪</span>
        <span className="logout-label">Logout</span>
      </button>

      {/* Confirm modal */}
      {showConfirm && (
        <div className="logout-overlay" onClick={() => setShowConfirm(false)}>
          <div
            className="logout-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="logout-modal-icon">🚪</div>
            <h3 className="logout-modal-title">Sign Out</h3>
            <p className="logout-modal-text">
              Are you sure you want to logout from PharmaTrack?
            </p>
            <div className="logout-modal-actions">
              <button
                className="logout-cancel-btn"
                onClick={() => setShowConfirm(false)}
              >
                Cancel
              </button>
              <button
                className="logout-confirm-btn"
                onClick={handleLogout}
              >
                Yes, Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LogoutButton;