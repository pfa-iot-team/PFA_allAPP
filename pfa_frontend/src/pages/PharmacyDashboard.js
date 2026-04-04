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
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Line } from "react-chartjs-2";
import { io } from "socket.io-client";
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
import api from "../services/api.js";

import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Leaflet fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const PinIcon = new L.DivIcon({
  html: "📍",
  className: "custom-pin",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) {
      map.setView([lat, lng]);
    }
  }, [lat, lng, map]);
  return null;
}

export default function PharmacyDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);

  // ✅ Decode token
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

  // ✅ Filter commands
  const [commands] = useState(
    mockCommands.filter((cmd) => cmd.pharmacyId === pharmacyId)
  );

  const [selectedCommand, setSelectedCommand] = useState(
    commands.length > 0 ? commands[0] : null
  );

  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [globalSeuil, setGlobalSeuil] = useState({});
  const [alertsHistory, setAlertsHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const socketRef = useRef(null);
  const alertCooldownRef = useRef({});

  // ============= LOCAL STORAGE FOR TIMESTAMP =============
  const getStorageKey = () => {
    return `lastCheckedTime_lot_${selectedCommand?.lotId}`;
  };

  const getLastCheckedTimestamp = () => {
    if (!selectedCommand?.lotId) return null;
    const stored = localStorage.getItem(getStorageKey());
    return stored ? parseInt(stored) : null;
  };

  const saveLastCheckedTimestamp = (timestamp) => {
    if (!selectedCommand?.lotId) return;
    localStorage.setItem(getStorageKey(), timestamp.toString());
    console.log(
      `💾 Saved last checked timestamp for lot ${selectedCommand.lotId}:`,
      new Date(timestamp).toLocaleString()
    );
  };

  const clearLastCheckedTimestamp = () => {
    if (!selectedCommand?.lotId) return;
    localStorage.removeItem(getStorageKey());
    console.log(
      `🗑️ Cleared timestamp for lot ${selectedCommand.lotId} (new lot detected)`
    );
  };

  // ============= LOAD USERS =============
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data || []);
        console.log("✅ Users loaded");
      } catch (err) {
        console.error("❌ Error fetching users:", err);
      }
    };
    fetchUsers();
  }, []);

  const transporter = users.find(
    (u) => u._id === selectedCommand?.transporterId
  );

  // ============= LOAD PRODUCTS =============
  useEffect(() => {
    const fetchProducts = async () => {
      if (!selectedCommand?.lotproducts) return;
      try {
        const list = await getLotProducts(selectedCommand.lotproducts);
        setProductsList(list);
        console.log("📦 Products loaded:", list.length);
      } catch (err) {
        console.error("❌ Error loading products:", err);
      }
    };
    fetchProducts();
  }, [selectedCommand?.lotproducts]);

  // ============= LOAD GLOBAL SEUIL =============
  useEffect(() => {
    const fetchSeuil = async () => {
      if (!selectedCommand?.lotproducts) return;
      try {
        const data = await getGlobalSeuilByLot(selectedCommand.lotproducts);
        setGlobalSeuil(data.global || {});
        console.log("📊 Global seuil loaded for new lot");
      } catch (err) {
        console.error("❌ Error loading seuil:", err);
        setGlobalSeuil({});
      }
    };
    fetchSeuil();
  }, [selectedCommand?.lotproducts]);

  // ============= WHEN LOT CHANGES: Reset tracking =============
  useEffect(() => {
    console.log("🔄 Lot changed to:", selectedCommand?.lotId);
    clearLastCheckedTimestamp();
    alertCooldownRef.current = {};
    setSensorData([]);
  }, [selectedCommand?.lotId]);

  // ============= ON MOUNT: Show what we have in localStorage =============
  useEffect(() => {
    if (selectedCommand?.lotId) {
      const lastTime = getLastCheckedTimestamp();
      console.log(
        `🔄 Lot ${selectedCommand.lotId} mounted. Last checked timestamp:`,
        lastTime ? new Date(lastTime).toLocaleString() : "None (fresh start)"
      );
    }
  }, [selectedCommand?.lotId]);

  // ============= LOAD ALERTS FROM DB =============
  const loadAlertsFromDB = async () => {
    if (!selectedCommand?.lotId) return;
    try {
      console.log(`📋 Refreshing alerts for lot ${selectedCommand.lotId}...`);
      const res = await getAlertsByLot(selectedCommand.lotId);
      const alerts = res.data || [];
      alerts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      setAlertsHistory(alerts);
      console.log(`✅ Loaded ${alerts.length} alerts for this lot`);
    } catch (err) {
      console.error("❌ Error loading alerts:", err);
      setAlertsHistory([]);
    }
  };

  // Load alerts on mount and refresh every 15 seconds
  useEffect(() => {
    loadAlertsFromDB();
    const interval = setInterval(loadAlertsFromDB, 15000);
    return () => clearInterval(interval);
  }, [selectedCommand?.lotId]);

  // ============= CREATE NEW ALERT =============
  const createNewAlert = async (type, value, threshold) => {
    if (!selectedCommand.lotId) {
      console.error("❌ No lot ID");
      return;
    }

    const alertTypeKey = `${selectedCommand.lotId}-${type}`;
    const now = Date.now();

    if (alertCooldownRef.current[alertTypeKey]) {
      const timeSince = now - alertCooldownRef.current[alertTypeKey];
      if (timeSince < 30000) {
        console.log(
          `⏱️ Alert ${type} on cooldown (${Math.round(timeSince / 1000)}s ago)`
        );
        return;
      }
    }

    try {
      const payload = {
        lot: selectedCommand.lotId,
        type: type,
        value: value,
        threshold: threshold,
      };

      console.log(
        `🚨 THRESHOLD EXCEEDED for lot ${selectedCommand.lotId}! Creating alert:`,
        payload
      );

      await createAlert(payload);

      alertCooldownRef.current[alertTypeKey] = now;

      await loadAlertsFromDB();

      setSuccessMessage(`✅ Alert: ${type}`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err) {
      console.error("❌ Error creating alert:", err);
      setError(`Alert failed: ${err.message}`);
      setTimeout(() => setError(null), 5000);
    }
  };

  // ============= CHECK THRESHOLDS (Only for NEW data) =============
  const checkThresholds = async (latestData) => {
    if (!latestData || !globalSeuil || Object.keys(globalSeuil).length === 0) {
      console.log("⏭️ Missing data or seuils, skipping threshold check");
      return;
    }

    const dataTimestamp = new Date(latestData.createdAt).getTime();
    const lastCheckedTime = getLastCheckedTimestamp();

    console.log(
      `📊 Lot ${selectedCommand.lotId} - Data timestamp: ${new Date(dataTimestamp).toLocaleString()}`
    );
    console.log(
      `📌 Lot ${selectedCommand.lotId} - Last checked: ${
        lastCheckedTime ? new Date(lastCheckedTime).toLocaleString() : "NONE (first time)"
      }`
    );

    if (!lastCheckedTime) {
      console.log(
        `✅ First data for this lot, will check thresholds from now on`
      );
      saveLastCheckedTimestamp(dataTimestamp);
      return;
    }

    if (lastCheckedTime === dataTimestamp) {
      console.log("⏭️ Already checked this exact timestamp, skipping");
      return;
    }

    if (dataTimestamp <= lastCheckedTime) {
      console.log(
        `⏭️ Data is old (same or older than last checked), skipping`
      );
      return;
    }

    console.log("✅ This is NEW data for this lot, checking thresholds...");

    const temp = Number(latestData.value?.temperature);
    const hum = Number(latestData.value?.humidity);
    const light = Number(latestData.value?.light);

    console.log("📊 Sensor values:", { temp, hum, light });

    // Temperature checks
    if (globalSeuil.TempHigh && !isNaN(temp) && temp > globalSeuil.TempHigh) {
      console.warn(`🌡️ TEMP_HIGH: ${temp} > ${globalSeuil.TempHigh}`);
      await createNewAlert("TEMP_HIGH", temp, globalSeuil.TempHigh);
    }

    if (globalSeuil.TempLow && !isNaN(temp) && temp < globalSeuil.TempLow) {
      console.warn(`🌡️ TEMP_LOW: ${temp} < ${globalSeuil.TempLow}`);
      await createNewAlert("TEMP_LOW", temp, globalSeuil.TempLow);
    }

    // Humidity checks
    if (globalSeuil.HumHigh && !isNaN(hum) && hum > globalSeuil.HumHigh) {
      console.warn(`💧 HUM_HIGH: ${hum} > ${globalSeuil.HumHigh}`);
      await createNewAlert("HUM_HIGH", hum, globalSeuil.HumHigh);
    }

    if (globalSeuil.HumLow && !isNaN(hum) && hum < globalSeuil.HumLow) {
      console.warn(`💧 HUM_LOW: ${hum} < ${globalSeuil.HumLow}`);
      await createNewAlert("HUM_LOW", hum, globalSeuil.HumLow);
    }

    // Light checks
    if (globalSeuil.LightHigh && !isNaN(light) && light > globalSeuil.LightHigh) {
      console.warn(`💡 LIGHT_HIGH: ${light} > ${globalSeuil.LightHigh}`);
      await createNewAlert("LIGHT_HIGH", light, globalSeuil.LightHigh);
    }

    if (globalSeuil.LightLow && !isNaN(light) && light < globalSeuil.LightLow) {
      console.warn(`💡 LIGHT_LOW: ${light} < ${globalSeuil.LightLow}`);
      await createNewAlert("LIGHT_LOW", light, globalSeuil.LightLow);
    }

    saveLastCheckedTimestamp(dataTimestamp);
    console.log("✅ Timestamp saved to localStorage");
  };

  // ============= FETCH SENSOR DATA =============
  const fetchSensorData = async () => {
    if (!selectedCommand?.lotId) return;

    try {
      setLoading(true);
      const res = await getSensorData(selectedCommand.lotId);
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
        const latestData = filtered[filtered.length - 1];
        await checkThresholds(latestData);
      }
    } catch (err) {
      console.error("❌ Error fetching sensor data:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch every 5 seconds
  useEffect(() => {
    fetchSensorData();
    const interval = setInterval(fetchSensorData, 5000);
    return () => clearInterval(interval);
  }, [selectedCommand?.lotId, globalSeuil]);

  // ============= PREPARE DATA FOR UI =============
  const positions = sensorData.map((d) => [
    parseFloat(d.value.gps.lat),
    parseFloat(d.value.gps.lng),
  ]);

  const currentPosition =
    positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  const labels = sensorData.map((d) =>
    new Date(d.createdAt).toLocaleTimeString()
  );
  const temperature = sensorData.map((d) => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map((d) => Number(d.value?.humidity) || 0);
  const light = sensorData.map((d) => Number(d.value?.light) || 0);

  const tempData = {
    labels,
    datasets: [
      {
        label: "Temperature °C",
        data: temperature,
        borderColor: "#ef4444",
        borderWidth: 2,
        tension: 0.1,
        pointRadius: 0,
        pointHoverRadius: 5,
        fill: false,
      },
    ],
  };

  const humidityData = {
    labels,
    datasets: [
      {
        label: "Humidity %",
        data: humidity,
        borderColor: "#3b82f6",
        borderWidth: 2,
        tension: 0.1,
        pointRadius: 0,
        pointHoverRadius: 5,
        fill: false,
      },
    ],
  };

  const lightData = {
    labels,
    datasets: [
      {
        label: "Light lux",
        data: light,
        borderColor: "#10b981",
        borderWidth: 2,
        tension: 0.1,
        pointRadius: 0,
        pointHoverRadius: 5,
        fill: false,
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        padding: 10,
        titleFont: { size: 13, weight: "bold" },
        bodyFont: { size: 12 },
        cornerRadius: 4,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
          drawBorder: false,
        },
        ticks: {
          font: { size: 11 },
          color: "#666",
        },
      },
      x: {
        grid: {
          display: false,
          drawBorder: false,
        },
        ticks: {
          font: { size: 10 },
          color: "#666",
          maxRotation: 45,
          minRotation: 0,
        },
      },
    },
  };

  // ============= RENDER =============
  return (
    <div className="pharmacy-dashboard">
      <div className="pharmacy-main">
        {/* LEFT PANEL - ORDER LIST */}
        <div className="order-sidebar">
          <h3>📦 Orders</h3>
          {commands.length === 0 ? (
            <p className="no-data">No command assigned</p>
          ) : (
            <div className="order-list">
              {commands.map((cmd) => {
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
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* MAIN CONTENT */}
        <div className="order-content">
          {!selectedCommand ? (
            <p className="no-data">Select an order to view details</p>
          ) : (
            <>
              <div className="details-header">
                <h2>📦 Order #{selectedCommand._id}</h2>
              </div>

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

              {/* INFO SECTION */}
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
                  <span className="info-value">
                    {transporter?.name || "Unknown"}
                  </span>
                </p>
                <p className="info-item">
                  <span className="info-label">🚗 Vehicle:</span>
                  <span className="info-value">{selectedCommand.vehicle}</span>
                </p>
                <p className="info-item">
                  <span className="info-label">📊 Status:</span>
                  <span className="info-value">{selectedCommand.status}</span>
                </p>
              </div>

              {/* PRODUCTS SECTION */}
              <div className="products-section">
                <h3>💊 Products ({productsList.length})</h3>
                {productsList.length === 0 ? (
                  <p className="no-data">No products</p>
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

              {/* GLOBAL SEUIL SECTION */}
              {Object.keys(globalSeuil).length > 0 && (
                <div className="global-seuils-section">
                  <h3>📏 Global Thresholds</h3>
                  <div className="thresholds-grid">
                    <div className="threshold-card">
                      <h4>🌡 Temperature</h4>
                      <p>
                        Min: <strong>{globalSeuil.TempLow}°C</strong>
                      </p>
                      <p>
                        Max: <strong>{globalSeuil.TempHigh}°C</strong>
                      </p>
                    </div>
                    <div className="threshold-card">
                      <h4>💧 Humidity</h4>
                      <p>
                        Min: <strong>{globalSeuil.HumLow}%</strong>
                      </p>
                      <p>
                        Max: <strong>{globalSeuil.HumHigh}%</strong>
                      </p>
                    </div>
                    <div className="threshold-card">
                      <h4>💡 Light</h4>
                      <p>
                        Min: <strong>{globalSeuil.LightLow}</strong>
                      </p>
                      <p>
                        Max: <strong>{globalSeuil.LightHigh}</strong>
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* MAP SECTION */}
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

              {/* SENSOR DATA SECTION */}
              <div className="monitoring-section">
                <h3>📊 Sensor Data</h3>
                {sensorData.length === 0 ? (
                  <p className="no-data">Waiting for sensor data...</p>
                ) : (
                  <div className="charts-cards">
                    <div className="sensor-card">
                      <h5>🌡 Temperature</h5>
                      <Line data={tempData} options={chartOptions} />
                      <div className="live-value">
                        Current
                        <strong>
                          {temperature[temperature.length - 1] || 0}°C
                        </strong>
                      </div>
                    </div>
                    <div className="sensor-card">
                      <h5>💧 Humidity</h5>
                      <Line data={humidityData} options={chartOptions} />
                      <div className="live-value">
                        Current
                        <strong>
                          {humidity[humidity.length - 1] || 0}%
                        </strong>
                      </div>
                    </div>
                    <div className="sensor-card">
                      <h5>💡 Light</h5>
                      <Line data={lightData} options={chartOptions} />
                      <div className="live-value">
                        Current
                        <strong>{light[light.length - 1] || 0} lux</strong>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ALERTS SECTION */}
              <div className="alerts-section">
                <div className="alerts-header">
                  <h3>🚨 Alerts ({alertsHistory.length})</h3>
                </div>

                {alertsHistory.length === 0 ? (
                  <p className="no-data">✅ No alerts</p>
                ) : (
                  <div className="alerts-container">
                    {alertsHistory.map((alert) => (
                      <div
                        key={alert._id}
                        className={`alert-card ${
                          alert.type.includes("HIGH")
                            ? "alert-high"
                            : "alert-low"
                        }`}
                      >
                        <div className="alert-header">
                          <span className="alert-type">🚨 {alert.type}</span>
                          <span
                            className={`alert-status ${alert.status.toLowerCase()}`}
                          >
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