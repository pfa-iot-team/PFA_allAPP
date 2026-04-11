// src/pages/TransporterDashboard.jsx
import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../templates/DashboardTransporter.css";
import mockCommands from "./FakeCommands.js";
import {
  getSensorData,
  getUsers,
  getGlobalSeuilByLot,
  createAlert,
  getAlertsByLot,
} from "../services/api.js";
import { jwtDecode } from "jwt-decode";
import api from "../services/api.js";
import { useCommandStatus } from "../hooks/useCommandStatus";
import { StatusBadge, AnomalyWarning } from "../components/StatusBadge";
import ChatPanel from "../components/ChatPanel";
import LogoutButton from "../components/LogoutButton";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl:       require("leaflet/dist/images/marker-icon.png"),
  shadowUrl:     require("leaflet/dist/images/marker-shadow.png"),
});

const PinIcon = new L.DivIcon({
  html:       "📍",
  className:  "custom-pin",
  iconSize:   [30, 30],
  iconAnchor: [15, 30],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

// ─── Fetch lot products helper ────────────────────────────────────
const getLotProducts = async (lotId) => {
  if (!lotId) return [];
  try {
    const res = await api.get(`/lots/${lotId}`);
    const productsList = await Promise.all(
      (res.data.products || []).map(async (p) => {
        try {
          if (p.productId?.name) {
            return {
              productId: p.productId._id,
              name:      p.productId.name,
              quantity:  p.quantity,
            };
          } else {
            const prodRes = await api.get(`/products/${p.productId}`);
            return {
              productId: p.productId,
              name:      prodRes.data.name,
              quantity:  p.quantity,
            };
          }
        } catch {
          return { productId: p.productId, name: "Unknown", quantity: p.quantity };
        }
      })
    );
    return productsList;
  } catch (err) {
    console.error("Error fetching lot products:", err);
    return [];
  }
};

// ═══════════════════════════════════════════════════════════════════
function TransporterDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);

  const [allCommands]      = useState(mockCommands);
  const [userCommands,     setUserCommands]     = useState([]);
  const [selectedCommand,  setSelectedCommand]  = useState(null);
  const [sensorData,       setSensorData]       = useState([]);
  const [users,            setUsers]            = useState([]);
  const [userId,           setUserId]           = useState(null);
  const [productsList,     setProductsList]     = useState([]);
  const [alertsHistory,    setAlertsHistory]    = useState([]);
  const [globalSeuil,      setGlobalSeuil]      = useState({});
  const [loading,          setLoading]          = useState(false);
  const [error,            setError]            = useState(null);
  const [successMessage,   setSuccessMessage]   = useState(null);

  // ✅ Cooldown + in-flight refs to prevent duplicate alerts
  const alertCooldownRef  = useRef({});
  const inFlightAlertsRef = useRef(new Set());

  const {
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
    getStatus,
    getHasAnomaly,
    getCommandsWithStatus,
  } = useCommandStatus(allCommands);

  const currentLiveStatus = selectedCommand
    ? getStatus(selectedCommand._id)
    : null;
  const hasAnomaly = selectedCommand
    ? getHasAnomaly(selectedCommand._id)
    : false;

  // ─── Command Quality Score ────────────────────────────────────────
  const getCommandQuality = () => {
    if (!alertsHistory || alertsHistory.length === 0)
      return { label: "Good", color: "#10b981", icon: "🟢", percent: 100 };

    const unresolvedCount = alertsHistory.filter(
      (a) =>
        a.status?.toLowerCase() === "pending"    ||
        a.status?.toLowerCase() === "unresolved" ||
        a.status?.toLowerCase() === "open"
    ).length;

    if (unresolvedCount === 0)
      return { label: "Good",   color: "#10b981", icon: "🟢", percent: 100 };
    if (unresolvedCount <= 3)
      return { label: "Medium", color: "#f59e0b", icon: "🟡", percent: 55  };
    return   { label: "Bad",    color: "#ef4444", icon: "🔴", percent: 15  };
  };

  const quality = getCommandQuality();

  const unresolvedAlerts = alertsHistory.filter(
    (a) =>
      a.status?.toLowerCase() === "pending"    ||
      a.status?.toLowerCase() === "unresolved" ||
      a.status?.toLowerCase() === "open"
  ).length;

  // ─── Storage helpers ──────────────────────────────────────────────
  const getStorageKey = () =>
    `lastCheckedTime_lot_${selectedCommand?.lotId}`;

  const getLastCheckedTimestamp = () => {
    if (!selectedCommand?.lotId) return null;
    const stored = localStorage.getItem(getStorageKey());
    return stored ? parseInt(stored) : null;
  };

  const saveLastCheckedTimestamp = (timestamp) => {
    if (!selectedCommand?.lotId) return;
    localStorage.setItem(getStorageKey(), timestamp.toString());
  };

  const clearLastCheckedTimestamp = () => {
    if (!selectedCommand?.lotId) return;
    localStorage.removeItem(getStorageKey());
  };

  // ─── Decode token → userId ────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded._id || decoded.id);
    }
  }, []);

  // ─── Filter commands for this transporter ─────────────────────────
  useEffect(() => {
    if (userId) {
      const filtered = allCommands.filter(
        (cmd) => cmd.transporterId === userId
      );
      setUserCommands(filtered);
      setSelectedCommand(filtered[0] || null);
    }
  }, [userId, allCommands]);

  // ─── Reset on command/lot change ──────────────────────────────────
  useEffect(() => {
    clearLastCheckedTimestamp();
    alertCooldownRef.current  = {};
    inFlightAlertsRef.current = new Set(); // ✅ reset in-flight set
    setSensorData([]);
  }, [selectedCommand?.lotId]);

  // ─── Fetch global seuil ───────────────────────────────────────────
  useEffect(() => {
    const fetchSeuil = async () => {
      if (!selectedCommand?.lotproducts) return;
      try {
        const data = await getGlobalSeuilByLot(selectedCommand.lotproducts);
        setGlobalSeuil(data.global || {});
      } catch {
        setGlobalSeuil({});
      }
    };
    fetchSeuil();
  }, [selectedCommand?.lotproducts]);

  // ─── Load alerts ──────────────────────────────────────────────────
  const loadAlertsFromDB = async () => {
    if (!selectedCommand?.lotId) return;
    try {
      const res    = await getAlertsByLot(selectedCommand.lotId);
      const alerts = res.data || [];
      alerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAlertsHistory(alerts);
      updateAnomalyFromAlerts(selectedCommand._id, alerts);
    } catch (err) {
      console.error("❌ Error loading alerts:", err);
      setAlertsHistory([]);
    }
  };

  useEffect(() => {
    loadAlertsFromDB();
    const interval = setInterval(loadAlertsFromDB, 15000);
    return () => clearInterval(interval);
  }, [selectedCommand?.lotId]);

  // ─── Create alert — RACE CONDITION FIXED ─────────────────────────
  const createNewAlert = async (type, value, threshold) => {
    if (!selectedCommand?.lotId) return;

    const alertTypeKey = `${selectedCommand.lotId}-${type}`;
    const now          = Date.now();

    // ✅ Guard 1: already in-flight
    if (inFlightAlertsRef.current.has(alertTypeKey)) {
      console.log(`⏳ [${type}] Already in-flight, skipping...`);
      return;
    }

    // ✅ Guard 2: within 30s cooldown
    if (
      alertCooldownRef.current[alertTypeKey] &&
      now - alertCooldownRef.current[alertTypeKey] < 30000
    ) {
      console.log(`⏱️ [${type}] Cooldown active, skipping...`);
      return;
    }

    // ✅ Lock BEFORE the async call
    inFlightAlertsRef.current.add(alertTypeKey);
    alertCooldownRef.current[alertTypeKey] = now;

    try {
      console.log(`🚨 Creating alert: ${type} value=${value} threshold=${threshold}`);
      await createAlert({
        lot:       selectedCommand.lotId,
        type,
        value,
        threshold,
      });

      await loadAlertsFromDB();
      setSuccessMessage(`✅ Alert: ${type}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error("❌ Error creating alert:", err);
      // ✅ Reset cooldown on failure so next cycle can retry
      alertCooldownRef.current[alertTypeKey] = null;
      setError(`Alert failed: ${err.message}`);
      setTimeout(() => setError(null), 5000);
    } finally {
      // ✅ Always release in-flight lock
      inFlightAlertsRef.current.delete(alertTypeKey);
    }
  };

  // ─── Check thresholds — FIXED ─────────────────────────────────────
  const checkThresholds = async (latestData) => {
    if (getStatus(selectedCommand?._id) === "delivered") return;
    if (
      !latestData ||
      !globalSeuil ||
      Object.keys(globalSeuil).length === 0
    ) return;

    const dataTimestamp   = new Date(latestData.createdAt).getTime();
    const lastCheckedTime = getLastCheckedTimestamp();

    if (!lastCheckedTime) {
      saveLastCheckedTimestamp(dataTimestamp);
      return;
    }

    // ✅ Skip same or older data
    if (dataTimestamp <= lastCheckedTime) return;

    const temp  = Number(latestData.value?.temperature);
    const hum   = Number(latestData.value?.humidity);
    const light = Number(latestData.value?.light);

    console.log(`🔍 Thresholds — temp:${temp} hum:${hum} light:${light}`);

    // ✅ Sequential awaits — no parallel race conditions
    // ✅ else if — cannot be both HIGH and LOW at same time

    // Temperature
    if (globalSeuil.TempHigh && !isNaN(temp) && temp > globalSeuil.TempHigh) {
      await createNewAlert("TEMP_HIGH", temp, globalSeuil.TempHigh);
    } else if (globalSeuil.TempLow && !isNaN(temp) && temp < globalSeuil.TempLow) {
      await createNewAlert("TEMP_LOW", temp, globalSeuil.TempLow);
    }

    // Humidity
    if (globalSeuil.HumHigh && !isNaN(hum) && hum > globalSeuil.HumHigh) {
      await createNewAlert("HUM_HIGH", hum, globalSeuil.HumHigh);
    } else if (globalSeuil.HumLow && !isNaN(hum) && hum < globalSeuil.HumLow) {
      await createNewAlert("HUM_LOW", hum, globalSeuil.HumLow);
    }

    // Light
    if (globalSeuil.LightHigh && !isNaN(light) && light > globalSeuil.LightHigh) {
      await createNewAlert("LIGHT_HIGH", light, globalSeuil.LightHigh);
    } else if (globalSeuil.LightLow && !isNaN(light) && light < globalSeuil.LightLow) {
      await createNewAlert("LIGHT_LOW", light, globalSeuil.LightLow);
    }

    // ✅ Save AFTER all checks complete
    saveLastCheckedTimestamp(dataTimestamp);
  };

  // ─── Sensor data polling ──────────────────────────────────────────
  useEffect(() => {
    if (!selectedCommand) return;

    const fetchSensorData = async () => {
      try {
        setLoading(true);
        const res  = await getSensorData(selectedCommand.lotId);
        const data = Array.isArray(res.data) ? res.data : [];
        const filtered = data.filter(
          (d) =>
            d.value?.gps &&
            !isNaN(parseFloat(d.value.gps.lat)) &&
            !isNaN(parseFloat(d.value.gps.lng))
        );
        setSensorData(filtered);
        if (filtered.length > 0) {
          updateStatusFromSensorData(selectedCommand._id, filtered);
          await checkThresholds(filtered[filtered.length - 1]);
        }
      } catch {
        setSensorData([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSensorData();
    const interval = setInterval(fetchSensorData, 5000);
    return () => clearInterval(interval);
  }, [selectedCommand?.lotId, globalSeuil]); // ✅ re-run when seuil loads

  // ─── Fetch users ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data || []);
      } catch {}
    };
    fetchUsers();
  }, []);

  // ─── Fetch products ───────────────────────────────────────────────
  useEffect(() => {
    if (!selectedCommand?.lotproducts) return;
    const fetchProducts = async () => {
      const list = await getLotProducts(selectedCommand.lotproducts);
      setProductsList(list);
    };
    fetchProducts();
  }, [selectedCommand?.lotproducts]);

  // ─── Derived UI data ──────────────────────────────────────────────
  const currentUser = users.find(
    (u) => u._id === selectedCommand?.transporterId
  );
  const commandsWithStatus = getCommandsWithStatus(userCommands);

  const positions = sensorData.map((d) => [
    Number(d.value.gps.lat),
    Number(d.value.gps.lng),
  ]);
  const currentPosition =
    positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  const labels      = sensorData.map((d) => new Date(d.createdAt).toLocaleTimeString());
  const temperature = sensorData.map((d) => Number(d.value?.temperature) || 0);
  const humidity    = sensorData.map((d) => Number(d.value?.humidity)    || 0);
  const light       = sensorData.map((d) => Number(d.value?.light)       || 0);

  const makeDataset = (data, color) => ({
    labels,
    datasets: [{
      data,
      borderColor:      color,
      borderWidth:      2,
      tension:          0.1,
      pointRadius:      0,
      pointHoverRadius: 5,
      fill:             false,
    }],
  });

  const chartOptions = {
    responsive:          true,
    maintainAspectRatio: true,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true },
      x: { grid: { display: false } },
    },
  };

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="dashboard">

      {/* ══════════ LEFT PANEL — command list ═══════════════════════ */}
      <div className="command-list">
        <h2>My Orders</h2>

        {userCommands.length === 0 && (
          <p className="no-data">No orders assigned to you.</p>
        )}

        {commandsWithStatus.map((cmd) => (
          <div
            key={cmd._id}
            className={`command-item ${
              selectedCommand?._id === cmd._id ? "active" : ""
            }`}
            onClick={() => {
              setSelectedCommand(cmd);
              setSensorData([]);
            }}
          >
            <h3>Order {cmd.lotId}</h3>
            <p>Pharmacy: {cmd.pharmacy}</p>
            <StatusBadge status={cmd.status} />
            {cmd.hasAnomaly && <AnomalyWarning />}
          </div>
        ))}

        {/* ✅ Logout at bottom of left panel */}
        <div className="sidebar-bottom">
          <LogoutButton />
        </div>
      </div>

      {/* ══════════ CENTER — details + map + sensors + alerts ═══════ */}
      <div className="command-details">

        {/* Map */}
        <MapContainer
          center={currentPosition}
          zoom={12}
          style={{ height: "400px" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {positions.length > 0 && (
            <Marker position={currentPosition} icon={PinIcon}>
              <Popup>Current Position</Popup>
            </Marker>
          )}
          {positions.length > 1 && (
            <Polyline positions={positions} color="blue" />
          )}
          <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
        </MapContainer>

        {/* Details */}
        {selectedCommand ? (
          <div className="lots-container">

            {/* Banners */}
            {successMessage && (
              <div className="success-banner">
                <span>{successMessage}</span>
                <button
                  onClick={() => setSuccessMessage(null)}
                  className="close-btn"
                >
                  ✕
                </button>
              </div>
            )}
            {error && (
              <div className="error-banner">
                <span>{error}</span>
                <button onClick={() => setError(null)} className="close-btn">
                  ✕
                </button>
              </div>
            )}

            {/* Order header */}
            <div style={{
              display:      "flex",
              alignItems:   "flex-start",
              gap:          "12px",
              marginBottom: "12px",
              flexWrap:     "wrap",
            }}>
              <h3 style={{ margin: 0 }}>Order {selectedCommand.lotId}</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <StatusBadge status={currentLiveStatus} />
                {hasAnomaly && <AnomalyWarning />}
              </div>
            </div>

            <p><strong>Pharmacy:</strong>    {selectedCommand.pharmacy}</p>
            <p><strong>Transporter:</strong> {currentUser?.name || "—"}</p>
            <p><strong>Vehicle:</strong>     {selectedCommand.vehicle}</p>
            <p><strong>Route:</strong>       {selectedCommand.route}</p>
            <p><strong>Orders:</strong>      {selectedCommand.orders}</p>

            {/* ── Command Quality ── ADDED HERE ─────────────────── */}
            <div className="quality-section">
              <h3>📊 Command Quality</h3>
              <div className="quality-card">

                {/* Circle */}
                <div className="quality-circle-wrapper">
                  <svg viewBox="0 0 100 100" className="quality-svg">
                    <circle
                      cx="50" cy="50" r="40"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="10"
                    />
                    <circle
                      cx="50" cy="50" r="40"
                      fill="none"
                      stroke={quality.color}
                      strokeWidth="10"
                      strokeDasharray={`${(quality.percent / 100) * 251.2} 251.2`}
                      strokeLinecap="round"
                      transform="rotate(-90 50 50)"
                      style={{ transition: "stroke-dasharray 0.6s ease" }}
                    />
                  </svg>
                  <div className="quality-circle-label">
                    <span className="quality-icon">{quality.icon}</span>
                    <span
                      className="quality-percent"
                      style={{ color: quality.color }}
                    >
                      {quality.percent}%
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div className="quality-details">
                  <p
                    className="quality-status"
                    style={{ color: quality.color }}
                  >
                    {quality.label} Quality
                  </p>
                  <p className="quality-sub">
                    {unresolvedAlerts} unresolved alert(s) out of{" "}
                    {alertsHistory.length} total
                  </p>

                  {/* Progress bar */}
                  <div className="quality-bar-track">
                    <div
                      className="quality-bar-fill"
                      style={{
                        width:      `${quality.percent}%`,
                        background: quality.color,
                        transition: "width 0.6s ease",
                      }}
                    />
                  </div>

                  {/* Legend */}
                  <div className="quality-legend">
                    <span className="legend-item">🟢 Good (0 alerts)</span>
                    <span className="legend-item">🟡 Medium (1–3)</span>
                    <span className="legend-item">🔴 Bad (4+)</span>
                  </div>
                </div>

              </div>
            </div>
            {/* ── End Command Quality ───────────────────────────── */}

            {/* Products */}
            <div>
              <strong>Products:</strong>
              {productsList.length === 0 ? (
                <p className="no-data">No products found.</p>
              ) : (
                <ul>
                  {productsList.map((p) => (
                    <li key={p.productId}>
                      {p.name} (Qty: {p.quantity})
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Sensor charts */}
            <h4>Environmental Monitoring</h4>
            {loading && sensorData.length === 0 ? (
              <p className="no-data">⏳ Loading sensor data...</p>
            ) : sensorData.length === 0 ? (
              <p className="no-data">⏳ Waiting for sensor data...</p>
            ) : (
              <div className="charts-cards">
                <div className="sensor-card">
                  <h5>🌡 Temperature</h5>
                  <Line data={makeDataset(temperature, "#ef4444")} options={chartOptions} />
                  <div className="live-value">
                    <strong>{temperature[temperature.length - 1] || 0}°C</strong>
                  </div>
                </div>
                <div className="sensor-card">
                  <h5>💧 Humidity</h5>
                  <Line data={makeDataset(humidity, "#3b82f6")} options={chartOptions} />
                  <div className="live-value">
                    <strong>{humidity[humidity.length - 1] || 0}%</strong>
                  </div>
                </div>
                <div className="sensor-card">
                  <h5>💡 Light</h5>
                  <Line data={makeDataset(light, "#10b981")} options={chartOptions} />
                  <div className="live-value">
                    <strong>{light[light.length - 1] || 0} lux</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Alerts */}
            <div className="alerts-section">
              <div
                className="alerts-header"
                style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}
              >
                <h3 style={{ margin: 0 }}>
                  🚨 Alerts ({alertsHistory.length})
                </h3>
                {hasAnomaly && <AnomalyWarning />}
              </div>

              {alertsHistory.length === 0 ? (
                <p className="no-data">✅ No alerts</p>
              ) : (
                <div className="alerts-container">
                  {alertsHistory.map((alert) => (
                    <div
                      key={alert._id}
                      className={`alert-card ${
                        alert.type.includes("HIGH") ? "alert-high" : "alert-low"
                      }`}
                    >
                      <div className="alert-header">
                        <span className="alert-type">🚨 {alert.type}</span>
                        <span className={`alert-status ${alert.status.toLowerCase()}`}>
                          {alert.status}
                        </span>
                      </div>
                      <div className="alert-body">
                        <div className="alert-row">
                          <span>Value:</span>
                          <strong>{alert.value}</strong>
                        </div>
                        <div className="alert-row">
                          <span>Threshold:</span>
                          <strong>{alert.threshold}</strong>
                        </div>
                        <p className="alert-date">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="lots-container">
            <p className="no-data">
              📭 No orders found for your account.
            </p>
          </div>
        )}
      </div>

      {/* ══════════ RIGHT — Chat ══════════════════════════════════════ */}
      <ChatPanel transporterId={selectedCommand?.transporterId} />
    </div>
  );
}

export default TransporterDashboard;