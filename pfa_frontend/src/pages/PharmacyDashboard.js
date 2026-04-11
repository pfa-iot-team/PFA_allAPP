import React, { useEffect, useState, useMemo, useRef } from "react";
import "../templates/DashboardPharmacy.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import LogoutButton from "../components/LogoutButton";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Line } from "react-chartjs-2";
import {
  getSensorData,
  getUsers,
  getLotProducts,
  getGlobalSeuilByLot,
  createAlert,
  getAlertsByLot,
} from "../services/api.js";
import mockCommands from "./FakeCommands.js";
import { jwtDecode } from "jwt-decode";
import { useCommandStatus } from "../hooks/useCommandStatus";
import { StatusBadge, AnomalyWarning } from "../components/StatusBadge";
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

export default function PharmacyDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);

  // ─── Decode pharmacy ID from token ───────────────────────────────
  const token = localStorage.getItem("token");
  let pharmacyId = null;
  if (token) {
    try {
      const decoded = jwtDecode(token);
      pharmacyId = decoded.id || decoded._id;
    } catch {
      console.error("Invalid token");
    }
  }

  const [commands] = useState(
    mockCommands.filter((cmd) => cmd.pharmacyId === pharmacyId)
  );

  const [selectedCommand,  setSelectedCommand]  = useState(
    commands.length > 0 ? commands[0] : null
  );
  const [sensorData,       setSensorData]       = useState([]);
  const [users,            setUsers]            = useState([]);
  const [productsList,     setProductsList]     = useState([]);
  const [globalSeuil,      setGlobalSeuil]      = useState({});
  const [alertsHistory,    setAlertsHistory]    = useState([]);
  const [loading,          setLoading]          = useState(false);
  const [error,            setError]            = useState(null);
  const [successMessage,   setSuccessMessage]   = useState(null);

  const alertCooldownRef  = useRef({});
  const inFlightAlertsRef = useRef(new Set());

  const {
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
    getStatus,
    getHasAnomaly,
    getCommandsWithStatus,
  } = useCommandStatus(commands);

  const liveCommands      = getCommandsWithStatus(commands);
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
        a.status?.toLowerCase() === "pending" ||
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
      a.status?.toLowerCase() === "pending" ||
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

  // ─── Fetch users ──────────────────────────────────────────────────
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data || []);
      } catch (err) {
        console.error("❌ Error fetching users:", err);
      }
    };
    fetchUsers();
  }, []);

  const transporter = users.find(
    (u) => u._id === selectedCommand?.transporterId
  );

  // ─── Fetch products ───────────────────────────────────────────────
  useEffect(() => {
    const fetchProducts = async () => {
      if (!selectedCommand?.lotproducts) return;
      try {
        const list = await getLotProducts(selectedCommand.lotproducts);
        setProductsList(list);
      } catch (err) {
        console.error("❌ Error loading products:", err);
      }
    };
    fetchProducts();
  }, [selectedCommand?.lotproducts]);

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

  // ─── Reset on lot change ──────────────────────────────────────────
  useEffect(() => {
    clearLastCheckedTimestamp();
    alertCooldownRef.current  = {};
    inFlightAlertsRef.current = new Set();
    setSensorData([]);
  }, [selectedCommand?.lotId]);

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

  // ─── Create alert ─────────────────────────────────────────────────
  const createNewAlert = async (type, value, threshold) => {
    if (!selectedCommand?.lotId) return;

    const alertTypeKey = `${selectedCommand.lotId}-${type}`;
    const now          = Date.now();

    if (inFlightAlertsRef.current.has(alertTypeKey)) {
      console.log(`⏳ [${type}] Already in-flight, skipping...`);
      return;
    }

    if (
      alertCooldownRef.current[alertTypeKey] &&
      now - alertCooldownRef.current[alertTypeKey] < 30000
    ) {
      console.log(`⏱️ [${type}] Cooldown active, skipping...`);
      return;
    }

    inFlightAlertsRef.current.add(alertTypeKey);
    alertCooldownRef.current[alertTypeKey] = now;

    try {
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
      alertCooldownRef.current[alertTypeKey] = null;
      setError(`Alert failed: ${err.message}`);
      setTimeout(() => setError(null), 5000);
    } finally {
      inFlightAlertsRef.current.delete(alertTypeKey);
    }
  };

  // ─── Check thresholds ─────────────────────────────────────────────
  const checkThresholds = async (latestData) => {
    if (currentLiveStatus === "delivered") return;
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

    if (dataTimestamp <= lastCheckedTime) return;

    const temp  = Number(latestData.value?.temperature);
    const hum   = Number(latestData.value?.humidity);
    const light = Number(latestData.value?.light);

    if (globalSeuil.TempHigh && !isNaN(temp) && temp > globalSeuil.TempHigh) {
      await createNewAlert("TEMP_HIGH", temp, globalSeuil.TempHigh);
    } else if (globalSeuil.TempLow && !isNaN(temp) && temp < globalSeuil.TempLow) {
      await createNewAlert("TEMP_LOW", temp, globalSeuil.TempLow);
    }

    if (globalSeuil.HumHigh && !isNaN(hum) && hum > globalSeuil.HumHigh) {
      await createNewAlert("HUM_HIGH", hum, globalSeuil.HumHigh);
    } else if (globalSeuil.HumLow && !isNaN(hum) && hum < globalSeuil.HumLow) {
      await createNewAlert("HUM_LOW", hum, globalSeuil.HumLow);
    }

    if (globalSeuil.LightHigh && !isNaN(light) && light > globalSeuil.LightHigh) {
      await createNewAlert("LIGHT_HIGH", light, globalSeuil.LightHigh);
    } else if (globalSeuil.LightLow && !isNaN(light) && light < globalSeuil.LightLow) {
      await createNewAlert("LIGHT_LOW", light, globalSeuil.LightLow);
    }

    saveLastCheckedTimestamp(dataTimestamp);
  };

  // ─── Fetch sensor data ────────────────────────────────────────────
  useEffect(() => {
    const fetchSensorData = async () => {
      if (!selectedCommand?.lotId) return;
      if (getStatus(selectedCommand._id) === "delivered") return;
      try {
        setLoading(true);
        const res  = await getSensorData(selectedCommand.lotId);
        const data = Array.isArray(res.data) ? res.data : [];
        const filtered = data.filter((d) => {
          const gps = d.value?.gps;
          return (
            gps &&
            !isNaN(parseFloat(gps.lat)) &&
            !isNaN(parseFloat(gps.lng))
          );
        });
        setSensorData(filtered);
        if (filtered.length > 0) {
          updateStatusFromSensorData(selectedCommand._id, filtered);
          await checkThresholds(filtered[filtered.length - 1]);
        }
      } catch (err) {
        console.error("❌ Error fetching sensor data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSensorData();
    const interval = setInterval(fetchSensorData, 5000);
    return () => clearInterval(interval);
  }, [selectedCommand?.lotId, globalSeuil]);

  // ─── Derived UI data ──────────────────────────────────────────────
  const positions = sensorData.map((d) => [
    parseFloat(d.value.gps.lat),
    parseFloat(d.value.gps.lng),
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
    <div className="pharmacy-dashboard">
      <div className="pharmacy-main">

        {/* ══════════ LEFT SIDEBAR ════════════════════════════════════ */}
        <div className="order-sidebar">
          <h3>📦 Orders</h3>

          {liveCommands.length === 0 ? (
            <p className="no-data">No commands assigned</p>
          ) : (
            <div className="order-list">
              {liveCommands.map((cmd) => {
                const transporterItem = users.find(
                  (u) => u._id === cmd.transporterId
                );
                return (
                  <div
                    key={cmd._id}
                    className={`order-item ${
                      selectedCommand?._id === cmd._id ? "active" : ""
                    }`}
                    onClick={() => {
                      setSelectedCommand(cmd);
                      setSensorData([]);
                    }}
                  >
                    <div className="order-id">Order {cmd.lotId}</div>
                    <div className="order-pharmacy">{cmd.pharmacy}</div>
                    <div className="order-transporter">
                      {transporterItem?.name || "Transporter"}
                    </div>
                    <StatusBadge status={cmd.status} />
                    {cmd.hasAnomaly && <AnomalyWarning />}
                  </div>
                );
              })}
            </div>
          )}

          <div className="sidebar-footer">
            <LogoutButton />
          </div>
        </div>

        {/* ══════════ MAIN CONTENT ════════════════════════════════════ */}
        <div className="order-content">
          {!selectedCommand ? (
            <p className="no-data">Select an order to view details</p>
          ) : (
            <>
              {/* ── Header ── */}
              <div className="details-header">
                <h2>📦 Order #{selectedCommand._id}</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                  <StatusBadge status={currentLiveStatus} />
                  {hasAnomaly && <AnomalyWarning />}
                </div>
              </div>

              {/* ── Banners ── */}
              {successMessage && (
                <div className="success-banner">
                  <span>{successMessage}</span>
                  <button onClick={() => setSuccessMessage(null)} className="close-btn">✕</button>
                </div>
              )}
              {error && (
                <div className="error-banner">
                  <span>{error}</span>
                  <button onClick={() => setError(null)} className="close-btn">✕</button>
                </div>
              )}

              {/* ── Info ── */}
              <div className="info-section">
                <p className="info-item">
                  <span className="info-label">📦 Lot ID:</span>
                  <span className="info-value">{selectedCommand.lotId}</span>
                </p>
                <p className="info-item">
                  <span className="info-label">🏥 Pharmacy:</span>
                  <span className="info-value">{selectedCommand.pharmacy}</span>
                </p>
                <p className="info-item">
                  <span className="info-label">👤 Transporter:</span>
                  <span className="info-value">{transporter?.name || "Unknown"}</span>
                </p>
                <p className="info-item">
                  <span className="info-label">🚗 Vehicle:</span>
                  <span className="info-value">{selectedCommand.vehicle}</span>
                </p>
                <p className="info-item">
                  <span className="info-label">📊 Status:</span>
                  <span className="info-value" style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <StatusBadge status={currentLiveStatus} />
                    {hasAnomaly && <AnomalyWarning />}
                  </span>
                </p>
              </div>

              {/* ── Command Quality ── */}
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

              {/* ── Products ── */}
              <div className="products-section">
                <h3>💊 Products ({productsList.length})</h3>
                {productsList.length === 0 ? (
                  <p className="no-data">No products found.</p>
                ) : (
                  <ul className="products-list">
                    {productsList.map((p) => (
                      <li key={p.productId} className="product-item">
                        <span className="product-name">{p.name}</span>
                        <span className="product-qty">Qty: {p.quantity}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* ── Global Seuil ── */}
              {Object.keys(globalSeuil).length > 0 && (
                <div className="global-seuils-section">
                  <h3>📏 Global Thresholds</h3>
                  <div className="thresholds-grid">
                    <div className="threshold-card">
                      <h4>🌡 Temperature</h4>
                      <p>Min: <strong>{globalSeuil.TempLow}°C</strong></p>
                      <p>Max: <strong>{globalSeuil.TempHigh}°C</strong></p>
                    </div>
                    <div className="threshold-card">
                      <h4>💧 Humidity</h4>
                      <p>Min: <strong>{globalSeuil.HumLow}%</strong></p>
                      <p>Max: <strong>{globalSeuil.HumHigh}%</strong></p>
                    </div>
                    <div className="threshold-card">
                      <h4>💡 Light</h4>
                      <p>Min: <strong>{globalSeuil.LightLow}</strong></p>
                      <p>Max: <strong>{globalSeuil.LightHigh}</strong></p>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Map ── */}
              <div className="map-section">
                <h3>📍 Position Tracking</h3>
                <MapContainer
                  center={currentPosition}
                  zoom={10}
                  style={{ height: "350px", width: "100%" }}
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
                  <RecenterMap
                    lat={currentPosition[0]}
                    lng={currentPosition[1]}
                  />
                </MapContainer>
              </div>

              {/* ── Sensor Data ── */}
              <div className="monitoring-section">
                <h3>📊 Sensor Data</h3>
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
                        Current <strong>{temperature[temperature.length - 1] || 0}°C</strong>
                      </div>
                    </div>
                    <div className="sensor-card">
                      <h5>💧 Humidity</h5>
                      <Line data={makeDataset(humidity, "#3b82f6")} options={chartOptions} />
                      <div className="live-value">
                        Current <strong>{humidity[humidity.length - 1] || 0}%</strong>
                      </div>
                    </div>
                    <div className="sensor-card">
                      <h5>💡 Light</h5>
                      <Line data={makeDataset(light, "#10b981")} options={chartOptions} />
                      <div className="live-value">
                        Current <strong>{light[light.length - 1] || 0} lux</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ── Alerts ── */}
              <div className="alerts-section">
                <div className="alerts-header">
                  <h3>🚨 Alerts ({alertsHistory.length})</h3>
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
            </>
          )}
        </div>
      </div>
    </div>
  );
}