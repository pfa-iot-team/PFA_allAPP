// src/pages/AdminDashboard.js
import React, { useState, useEffect, useRef, useMemo } from "react";
import LogoutButton from "../components/LogoutButton";
import TransportersPage from "../components/TransportersPage";
import ProductsPage from "../components/ProductsPage";
import AlertPanel from "../components/AlertPanel.js";
import "../templates/AdminDashboard.css";

import {
  getAllSensorData,
  getUsers,
  getSensorData,
  getAlertsByLot,
} from "../services/api.js";
import { getSocket } from "../services/socket.js";
import mockCommands from "../pages/FakeCommands.js";
import { useCommandStatus } from "../hooks/useCommandStatus";

const AdminDashboard = () => {
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState([]);
  const [loadingSensor, setLoadingSensor] = useState(true);
  const [users, setUsers] = useState([]);
  const [isOnline, setIsOnline] = useState(false);
  const [errorSensor, setErrorSensor] = useState(null);

  // ─── Same live status logic as TransportersPage ───────────────────
  const {
    getCommandsWithStatus,
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
    commandStatuses,
  } = useCommandStatus(mockCommands);

  // ─── Stable refs ──────────────────────────────────────────────────
  const updateStatusRef    = useRef(updateStatusFromSensorData);
  const updateAnomalyRef   = useRef(updateAnomalyFromAlerts);
  const commandStatusesRef = useRef(commandStatuses);

  useEffect(() => {
    updateStatusRef.current = updateStatusFromSensorData;
  }, [updateStatusFromSensorData]);

  useEffect(() => {
    updateAnomalyRef.current = updateAnomalyFromAlerts;
  }, [updateAnomalyFromAlerts]);

  useEffect(() => {
    commandStatusesRef.current = commandStatuses;
  }, [commandStatuses]);

  // ─── Poll sensor + alerts for ALL commands ────────────────────────
  useEffect(() => {
    const pollAll = async () => {
      for (const cmd of mockCommands) {
        const currentStatus = commandStatusesRef.current[cmd._id];
        if (currentStatus === "delivered") continue;

        try {
          const res = await getSensorData(cmd.lotId);
          const raw = Array.isArray(res.data) ? res.data : [];
          const filtered = raw.filter(
            (d) =>
              d.value?.gps &&
              !isNaN(parseFloat(d.value.gps.lat)) &&
              !isNaN(parseFloat(d.value.gps.lng))
          );
          if (filtered.length > 0) {
            updateStatusRef.current(cmd._id, filtered);
          }
        } catch (err) {
          console.error(`❌ [${cmd._id}] Sensor poll:`, err.message);
        }

        try {
          const alertRes = await getAlertsByLot(cmd.lotId);
          const alerts = alertRes.data || [];
          updateAnomalyRef.current(cmd._id, alerts);
        } catch (err) {
          if (err?.response?.status !== 404) {
            console.error(`❌ [${cmd._id}] Alert poll:`, err.message);
          }
        }
      }
    };

    pollAll();
    const interval = setInterval(pollAll, 8000);
    return () => clearInterval(interval);
  }, []);

  // ─── Live commands with real statuses ─────────────────────────────
  // ✅ This is the source of truth for ALL statuses
  const liveCommands = getCommandsWithStatus(mockCommands);

  // ─── Shipment stats ───────────────────────────────────────────────
  const shipmentStats = useMemo(
    () => ({
      total:     liveCommands.length,
      inTransit: liveCommands.filter((c) => c.status === "In progress").length,
      delivered: liveCommands.filter((c) => c.status === "delivered").length,
      carriers:  users.filter((u) =>
        mockCommands.some((c) => c.transporterId === u._id)
      ).length,
      anomalies: liveCommands.filter((c) => c.hasAnomaly).length,
    }),
    [liveCommands, users]
  );

  // ─── Fetch users ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data || []);
      } catch (err) {
        console.error("Failed to fetch users:", err);
      }
    };
    fetchUsers();
  }, []);

  // ─── Fetch all sensor records ─────────────────────────────────────
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoadingSensor(true);
        setErrorSensor(null);
        const res = await getAllSensorData();
        setData(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Failed to fetch sensor data:", err);
        setErrorSensor("Failed to load sensor data.");
        setData([]);
      } finally {
        setLoadingSensor(false);
      }
    };
    fetchData();
  }, []);

  // ─── Socket ───────────────────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    if (socket.connected) setIsOnline(true);

    const onConnect    = () => setIsOnline(true);
    const onDisconnect = () => setIsOnline(false);

    const handleSensorUpdate = (newData) => {
      setData((prev) => {
        if (
          newData._id &&
          prev.some((d) => d._id?.toString() === newData._id?.toString())
        )
          return prev;
        return [newData, ...prev];
      });
    };

    socket.on("connect",    onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("sensorData", handleSensorUpdate);

    return () => {
      socket.off("connect",    onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("sensorData", handleSensorUpdate);
    };
  }, []);

  // ─── Stat cards ───────────────────────────────────────────────────
  const statCards = [
    {
      icon:   "📦",
      label:  "Total Shipments",
      value:  shipmentStats.total,
      detail: "All commands tracked",
      cls:    "",
    },
    {
      icon:   "🚚",
      label:  "In Transit",
      value:  shipmentStats.inTransit,
      detail: "Currently on the road",
      cls:    "",
    },
    {
      icon:   "✅",
      label:  "Delivered",
      value:  shipmentStats.delivered,
      detail: "Successfully completed",
      cls:    "delivered",
    },
    {
      icon:   "🚛",
      label:  "Carriers",
      value:  shipmentStats.carriers,
      detail: "Active transporters",
      cls:    "",
    },
    {
      icon:   "🚨",
      label:  "Anomalies",
      value:  shipmentStats.anomalies,
      detail: "Commands with open alerts",
      cls:    "alerts",
    },
  ];

  const navItems = [
    { key: "dashboard",    icon: "📊", label: "Dashboard"    },
    { key: "transporters", icon: "🚚", label: "Transporters" },
    { key: "products",     icon: "📦", label: "Products"     },
  ];

  return (
    <div className="dashboard-container">

      {/* ══════════════ SIDEBAR ══════════════════════════════════════ */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>💊 PharmaTrack</h2>
          <p className="subtitle">Pharmaceutical Tracking System</p>
        </div>

        <nav className="sidebar-menu">
          {navItems.map(({ key, icon, label }) => (
            <div
              key={key}
              className={`menu-item ${page === key ? "active" : ""}`}
              onClick={() => setPage(key)}
            >
              <span className="menu-icon">{icon}</span>
              <span className="menu-text">{label}</span>
            </div>
          ))}
        </nav>

        {/* ✅ Logout button above footer */}
        <div className="sidebar-bottom">
          <LogoutButton />

          <div className="sidebar-footer">
            <p>
              Status:{" "}
              <span className={isOnline ? "online" : "offline"}>
                {isOnline ? "● Online" : "○ Offline"}
              </span>
            </p>
          </div>
        </div>
      </aside>

      {/* ══════════════ MAIN CONTENT ═════════════════════════════════ */}
      <main className="content">

        {page === "dashboard" && (
          <>
            <div className="welcome">
              <h1>Welcome to PharmaTrack 👋</h1>
              <p>
                Real-time pharmaceutical tracking — monitor shipments,
                sensors and alerts from one place.
              </p>
            </div>

            {errorSensor && (
              <div className="error-banner">
                <span>❌ {errorSensor}</span>
                <button onClick={() => setErrorSensor(null)}>✕</button>
              </div>
            )}

            <div className="stats-grid">
              {statCards.map((card) => (
                <div key={card.label} className={`stat-card ${card.cls}`}>
                  <div className="stat-icon">{card.icon}</div>
                  <h3>{card.label}</h3>
                  <h2>{card.value}</h2>
                  <p className="stat-detail">{card.detail}</p>
                </div>
              ))}
            </div>

            <div className="alerts-overview">
              <h2>🚨 Active Alerts</h2>
              <AlertPanel />
            </div>

            <div className="records">
              <h2>📡 Sensor Records</h2>

              {loadingSensor && (
                <div className="loading-state">
                  <p>⏳ Loading sensor data...</p>
                </div>
              )}

              {!loadingSensor && data.length === 0 && (
                <div className="no-data">
                  📭 No sensor data available yet.
                </div>
              )}

              {!loadingSensor && data.length > 0 && (
                <div className="sensor-cards">
                  {data.map((item, i) => (
                    <div
                      key={item._id?.toString() || `record-${i}`}
                      className="sensor-card"
                    >
                      <div className="sensor-header">
                        <span className="sensor-id">
                          📟 {item.sensor || "Unknown Sensor"}
                        </span>
                        <span className="sensor-time">
                          {item.createdAt
                            ? new Date(item.createdAt).toLocaleString()
                            : "N/A"}
                        </span>
                      </div>
                      <div className="sensor-values">
                        <div className="value-item">
                          <span className="value-label">🌡️ Temp</span>
                          <span className="value-data">
                            {item.value?.temperature ?? "N/A"}°C
                          </span>
                        </div>
                        <div className="value-item">
                          <span className="value-label">💧 Humidity</span>
                          <span className="value-data">
                            {item.value?.humidity ?? "N/A"}%
                          </span>
                        </div>
                        <div className="value-item">
                          <span className="value-label">💡 Light</span>
                          <span className="value-data">
                            {item.value?.light ?? "N/A"}
                          </span>
                        </div>
                      </div>
                      {item.value?.gps?.lat && item.value?.gps?.lng && (
                        <div className="sensor-location">
                          📍 {parseFloat(item.value.gps.lat).toFixed(4)},{" "}
                          {parseFloat(item.value.gps.lng).toFixed(4)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {page === "transporters" && <TransportersPage />}

        {/* ✅ Pass liveCommands so ProductsPage knows real statuses */}
        {page === "products" && (
          <ProductsPage liveCommands={liveCommands} />
        )}

      </main>
    </div>
  );
};

export default AdminDashboard;