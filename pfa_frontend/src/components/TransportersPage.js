import React, { useState, useEffect } from "react";
import TransporterDetails from "./TransporterDetails";
import "../templates/TransporterPage.css";
import mockCommands from "../pages/FakeCommands.js";
import { getUsers } from "../services/api.js";

const TransportersPage = () => {
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const res = await getUsers();
        setUsers(res.data);
      } catch (err) {
        console.error("Error fetching users:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  // Show transporter details if selected
  if (selected) {
    return (
      <TransporterDetails
        transporter={selected}
        goBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div className="transporters-page">
      {/* Header Section */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">🚚 Active Shipments</h1>
          <p className="page-subtitle">
            Track your carriers and monitor pharmaceutical shipments in real-time
          </p>
        </div>
        <div className="header-stats">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-info">
              <span className="stat-value">{mockCommands.length}</span>
              <span className="stat-label">Active Shipments</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🚛</div>
            <div className="stat-info">
              <span className="stat-value">{users.filter(u => mockCommands.some(c => c.transporterId === u._id)).length}</span>
              <span className="stat-label">Carriers</span>
            </div>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading shipments...</p>
        </div>
      )}

      {/* Transporters Grid */}
      {!loading && mockCommands.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No active shipments</h3>
          <p>There are no shipments currently in transit</p>
        </div>
      )}

      {!loading && mockCommands.length > 0 && (
        <div className="transporters-grid">
          {mockCommands.map((cmd) => {
            const currentUser = users.find((u) => u._id === cmd.transporterId);

            // Determine status styling
            const statusClass =
              cmd.status === "En cours"
                ? "status-in-transit"
                : cmd.status === "livré"
                ? "status-delivered"
                : "status-anomaly";

            const statusIcon =
              cmd.status === "En cours"
                ? "🚚"
                : cmd.status === "livré"
                ? "✅"
                : "⚠️";

            return (
              <div key={cmd._id} className="transporter-card">
                {/* Card Header */}
                <div className="card-header">
                  <div className="driver-info">
                    <div className="driver-avatar">
                      {currentUser?.name?.charAt(0) || "T"}
                    </div>
                    <div className="driver-details">
                      <h3 className="driver-name">
                        {currentUser?.name || "Unknown Driver"}
                      </h3>
                      <p className="vehicle-info">
                        🚗 {cmd.vehicle || "Vehicle N/A"}
                      </p>
                    </div>
                  </div>
                  <div className={`status-badge ${statusClass}`}>
                    <span className="status-icon">{statusIcon}</span>
                    <span className="status-text">{cmd.status}</span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="card-body">
                  <div className="info-row">
                    <div className="info-item">
                      <span className="info-icon">📍</span>
                      <div className="info-content">
                        <span className="info-label">Route</span>
                        <span className="info-value">{cmd.route || "N/A"}</span>
                      </div>
                    </div>
                  </div>

                  <div className="info-row">
                    <div className="info-item">
                      <span className="info-icon">📦</span>
                      <div className="info-content">
                        <span className="info-label">Orders</span>
                        <span className="info-value">
                          {cmd.orders} {cmd.orders === 1 ? "order" : "orders"}
                        </span>
                      </div>
                    </div>

                    <div className="info-item">
                      <span className="info-icon">🏥</span>
                      <div className="info-content">
                        <span className="info-label">Destination</span>
                        <span className="info-value">{cmd.pharmacy || "N/A"}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="card-footer">
                  <button
                    className="details-btn"
                    onClick={() => setSelected(cmd)}
                  >
                    <span className="btn-icon">📊</span>
                    View Details
                    <span className="btn-arrow">→</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default TransportersPage;