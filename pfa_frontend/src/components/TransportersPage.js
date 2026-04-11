// src/pages/TransportersPage.jsx
import React, { useState, useEffect, useRef } from "react";
import TransporterDetails from "./TransporterDetails";
import "../templates/TransporterPage.css";
import mockCommands from "../pages/FakeCommands.js";
import { getUsers, getSensorData, getAlertsByLot } from "../services/api.js";
import { useCommandStatus } from "../hooks/useCommandStatus";
import { StatusBadge, AnomalyWarning } from "../components/StatusBadge";

const TransportersPage = () => {
  const [selected, setSelected] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const {
    getCommandsWithStatus,
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
    commandStatuses, // ✅ use this to know current live statuses
  } = useCommandStatus(mockCommands);

  // ✅ Keep stable refs to avoid re-creating the interval
  const updateStatusRef = useRef(updateStatusFromSensorData);
  const updateAnomalyRef = useRef(updateAnomalyFromAlerts);
  const commandStatusesRef = useRef(commandStatuses);

  // ✅ Keep refs in sync with latest functions/state
  useEffect(() => {
    updateStatusRef.current = updateStatusFromSensorData;
  }, [updateStatusFromSensorData]);

  useEffect(() => {
    updateAnomalyRef.current = updateAnomalyFromAlerts;
  }, [updateAnomalyFromAlerts]);

  useEffect(() => {
    commandStatusesRef.current = commandStatuses;
  }, [commandStatuses]);

  // ✅ Poll sensor data + alerts for ALL commands
  useEffect(() => {
    const pollAll = async () => {
      console.log("🔄 Polling all commands...");

      for (const cmd of mockCommands) {
        // ✅ Use REF to get current live status (not stale)
        const currentStatus = commandStatusesRef.current[cmd._id];

        // Skip if already delivered
        if (currentStatus === "delivered") {
          console.log(
            `⏭️ [${cmd._id}] Skipping poll (delivered)`
          );
          continue;
        }

        // ── Poll sensor data ──────────────────────────────────────
        try {
          console.log(
            `📡 [${cmd._id}] Polling sensor data (lotId: ${cmd.lotId})...`
          );
          const res = await getSensorData(cmd.lotId);
          const data = Array.isArray(res.data) ? res.data : [];

          console.log(
            `📡 [${cmd._id}] Got ${data.length} sensor records`
          );

          const filtered = data.filter(
            (d) =>
              d.value?.gps &&
              !isNaN(parseFloat(d.value.gps.lat)) &&
              !isNaN(parseFloat(d.value.gps.lng))
          );

          console.log(
            `📡 [${cmd._id}] ${filtered.length} records with valid GPS`
          );

          if (filtered.length > 0) {
            // ✅ Call via ref so we always use latest function
            updateStatusRef.current(cmd._id, filtered);
          } else {
            console.log(
              `⚠️ [${cmd._id}] No GPS data found for lotId: ${cmd.lotId}`
            );
          }
        } catch (err) {
          console.error(
            `❌ [${cmd._id}] Sensor poll error:`,
            err.message
          );
        }

        // ── Poll alerts ───────────────────────────────────────────
        try {
          const alertRes = await getAlertsByLot(cmd.lotId);
          const alerts = alertRes.data || [];
          console.log(
            `🚨 [${cmd._id}] Got ${alerts.length} alerts`
          );
          updateAnomalyRef.current(cmd._id, alerts);
        } catch (err) {
          // Silently ignore 404 (lot not found = no alerts)
          if (err?.response?.status !== 404) {
            console.error(
              `❌ [${cmd._id}] Alert poll error:`,
              err.message
            );
          }
        }
      }
    };

    // ✅ Run immediately on mount
    pollAll();

    // ✅ Then poll every 8 seconds
    const interval = setInterval(pollAll, 8000);
    return () => clearInterval(interval);
  }, []); // ✅ Empty deps - uses refs internally, no infinite loop

  // ── Fetch users ─────────────────────────────────────────────────
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        const res = await getUsers();
        setUsers(res.data || []);
      } catch (err) {
        console.error("Error fetching users:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  // ✅ Get commands with live statuses
  const liveCommands = getCommandsWithStatus(mockCommands);

  // ✅ Pass selected command with live status to details
  const selectedWithStatus = selected
    ? liveCommands.find((c) => c._id === selected._id) || selected
    : null;

  if (selectedWithStatus) {
    return (
      <TransporterDetails
        transporter={selectedWithStatus}
        goBack={() => setSelected(null)}
      />
    );
  }

  // ── Status config ────────────────────────────────────────────────
  const statusConfig = {
    pending: { class: "status-pending", icon: "⏳" },
    "In progress": { class: "status-in-transit", icon: "🚚" },
    delivered: { class: "status-delivered", icon: "✅" },
    anomaly: { class: "status-anomaly", icon: "⚠️" },
  };

  return (
    <div className="transporters-page">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="page-header">
        <div className="header-content">
          <h1 className="page-title">🚚 Active Shipments</h1>
          <p className="page-subtitle">
            Track your carriers and monitor pharmaceutical shipments
            in real-time
          </p>
        </div>
        <div className="header-stats">
          <div className="stat-card">
            <div className="stat-icon">📦</div>
            <div className="stat-info">
              <span className="stat-value">{liveCommands.length}</span>
              <span className="stat-label">Total Shipments</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🚚</div>
            <div className="stat-info">
              <span className="stat-value">
                {
                  liveCommands.filter(
                    (c) => c.status === "In progress"
                  ).length
                }
              </span>
              <span className="stat-label">In Transit</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">✅</div>
            <div className="stat-info">
              <span className="stat-value">
                {
                  liveCommands.filter(
                    (c) => c.status === "delivered"
                  ).length
                }
              </span>
              <span className="stat-label">Delivered</span>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-icon">🚛</div>
            <div className="stat-info">
              <span className="stat-value">
                {
                  users.filter((u) =>
                    mockCommands.some((c) => c.transporterId === u._id)
                  ).length
                }
              </span>
              <span className="stat-label">Carriers</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Loading ─────────────────────────────────────────────────── */}
      {loading && (
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading shipments...</p>
        </div>
      )}

      {/* ── Empty ───────────────────────────────────────────────────── */}
      {!loading && liveCommands.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <h3>No active shipments</h3>
          <p>There are no shipments currently in transit</p>
        </div>
      )}

      {/* ── Grid ────────────────────────────────────────────────────── */}
      {!loading && liveCommands.length > 0 && (
        <div className="transporters-grid">
          {liveCommands.map((cmd) => {
            const currentUser = users.find(
              (u) => u._id === cmd.transporterId
            );
            const sCfg =
              statusConfig[cmd.status] || statusConfig["pending"];

            return (
              <div
                key={cmd._id}
                className={`transporter-card ${
                  cmd.hasAnomaly ? "card-has-anomaly" : ""
                }`}
              >
                {/* Card Header */}
                <div className="card-header">
                  <div className="driver-info">
                    <div className="driver-avatar">
                      {currentUser?.name?.charAt(0)?.toUpperCase() ||
                        "T"}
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

                  {/* ✅ Status + anomaly stacked */}
                  <div className="status-column">
                    <StatusBadge status={cmd.status} />
                    {cmd.hasAnomaly && <AnomalyWarning />}
                  </div>
                </div>

                {/* Card Body */}
                <div className="card-body">
                  <div className="info-row">
                    <div className="info-item">
                      <span className="info-icon">📍</span>
                      <div className="info-content">
                        <span className="info-label">Route</span>
                        <span className="info-value">
                          {cmd.route || "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="info-row">
                    <div className="info-item">
                      <span className="info-icon">📦</span>
                      <div className="info-content">
                        <span className="info-label">Orders</span>
                        <span className="info-value">
                          {cmd.orders}{" "}
                          {cmd.orders === 1 ? "order" : "orders"}
                        </span>
                      </div>
                    </div>
                    <div className="info-item">
                      <span className="info-icon">🏥</span>
                      <div className="info-content">
                        <span className="info-label">Destination</span>
                        <span className="info-value">
                          {cmd.pharmacy || "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* ✅ Show lot ID for debugging */}
                  <div className="info-row">
                    <div className="info-item">
                      <span className="info-icon">🔖</span>
                      <div className="info-content">
                        <span className="info-label">Lot ID</span>
                        <span className="info-value">
                          {cmd.lotId}
                        </span>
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