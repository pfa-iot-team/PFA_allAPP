import React, { useState, useEffect, useMemo, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../templates/DashboardTransporter.css";
import mockCommands from "./FakeCommands.js";
import { io } from "socket.io-client";
import {
  getSensorData,
  getUsers,
  getGlobalSeuilByLot,
  createAlert,
  getAlertsByLot,
} from "../services/api.js";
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

// Leaflet default icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Custom pin
const PinIcon = new L.DivIcon({
  html: "📍",
  className: "custom-pin",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Recenter map
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

// --- Fetch lot products ---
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
              name: p.productId.name,
              quantity: p.quantity,
            };
          } else {
            const prodRes = await api.get(`/products/${p.productId}`);
            return {
              productId: p.productId,
              name: prodRes.data.name,
              quantity: p.quantity,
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

function TransporterDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);
  const [allCommands] = useState(mockCommands);
  const [userCommands, setUserCommands] = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [socket, setSocket] = useState(null);
  const [userId, setUserId] = useState(null);
  const [productsList, setProductsList] = useState([]);
  const [alertsHistory, setAlertsHistory] = useState([]);
  const [globalSeuil, setGlobalSeuil] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  const alertCooldownRef = useRef({});

  // ============= STORAGE HELPERS =============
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

  // Get userId from token
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded._id || decoded.id);
    }
  }, []);

  // Filter commands for this user
  useEffect(() => {
    if (userId) {
      const filtered = allCommands.filter((cmd) => cmd.transporterId === userId);
      setUserCommands(filtered);
      setSelectedCommand(filtered[0] || null);
    }
  }, [userId, allCommands]);

  // ============= WHEN LOT CHANGES: Reset tracking =============
  useEffect(() => {
    console.log("🔄 Lot changed to:", selectedCommand?.lotId);
    clearLastCheckedTimestamp();
    alertCooldownRef.current = {};
    setSensorData([]);
  }, [selectedCommand?.lotId]);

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

  // ============= LOAD ALERTS FROM DB =============
  const loadAlertsFromDB = async () => {
    if (!selectedCommand?.lotId) return;
    try {
      console.log(
        `📋 Refreshing alerts for lot ${selectedCommand.lotId}...`
      );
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
          `⏱️ Alert ${type} on cooldown (${Math.round(
            timeSince / 1000
          )}s ago)`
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
      `📊 Lot ${selectedCommand.lotId} - Data timestamp: ${new Date(
        dataTimestamp
      ).toLocaleString()}`
    );
    console.log(
      `📌 Lot ${selectedCommand.lotId} - Last checked: ${
        lastCheckedTime
          ? new Date(lastCheckedTime).toLocaleString()
          : "NONE (first time)"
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
    if (
      globalSeuil.TempHigh &&
      !isNaN(temp) &&
      temp > globalSeuil.TempHigh
    ) {
      console.warn(
        `🌡️ TEMP_HIGH: ${temp} > ${globalSeuil.TempHigh}`
      );
      await createNewAlert("TEMP_HIGH", temp, globalSeuil.TempHigh);
    }

    if (
      globalSeuil.TempLow &&
      !isNaN(temp) &&
      temp < globalSeuil.TempLow
    ) {
      console.warn(
        `🌡️ TEMP_LOW: ${temp} < ${globalSeuil.TempLow}`
      );
      await createNewAlert("TEMP_LOW", temp, globalSeuil.TempLow);
    }

    // Humidity checks
    if (
      globalSeuil.HumHigh &&
      !isNaN(hum) &&
      hum > globalSeuil.HumHigh
    ) {
      console.warn(`💧 HUM_HIGH: ${hum} > ${globalSeuil.HumHigh}`);
      await createNewAlert("HUM_HIGH", hum, globalSeuil.HumHigh);
    }

    if (globalSeuil.HumLow && !isNaN(hum) && hum < globalSeuil.HumLow) {
      console.warn(`💧 HUM_LOW: ${hum} < ${globalSeuil.HumLow}`);
      await createNewAlert("HUM_LOW", hum, globalSeuil.HumLow);
    }

    // Light checks
    if (
      globalSeuil.LightHigh &&
      !isNaN(light) &&
      light > globalSeuil.LightHigh
    ) {
      console.warn(
        `💡 LIGHT_HIGH: ${light} > ${globalSeuil.LightHigh}`
      );
      await createNewAlert("LIGHT_HIGH", light, globalSeuil.LightHigh);
    }

    if (
      globalSeuil.LightLow &&
      !isNaN(light) &&
      light < globalSeuil.LightLow
    ) {
      console.warn(`💡 LIGHT_LOW: ${light} < ${globalSeuil.LightLow}`);
      await createNewAlert("LIGHT_LOW", light, globalSeuil.LightLow);
    }

    saveLastCheckedTimestamp(dataTimestamp);
    console.log("✅ Timestamp saved to localStorage");
  };

  // Fetch sensor data + setup socket
  useEffect(() => {
    if (!selectedCommand) return;

    const token = localStorage.getItem("token");

    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const res = await getSensorData(selectedCommand.lotId, token);
        const data = Array.isArray(res.data) ? res.data : [];
        const filtered = data.filter(
          (d) =>
            d.value?.gps &&
            !isNaN(d.value.gps.lat) &&
            !isNaN(d.value.gps.lng)
        );
        setSensorData(filtered);

        if (filtered.length > 0) {
          const latestData = filtered[filtered.length - 1];
          await checkThresholds(latestData);
        }
      } catch {
        setSensorData([]);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();

    const sock = io("http://localhost:5000", {
      auth: { token },
      transports: ["websocket"],
    });
    setSocket(sock);
    sock.emit("joinRoom", selectedCommand.transporterId);

    sock.on("sensorUpdate", async (newData) => {
      if (newData.lotId === selectedCommand?.lotId && newData.value?.gps) {
        setSensorData((prev) => [...prev, newData]);
        await checkThresholds(newData);
      }
    });

    sock.on("chatMessage", (msg) => {
      setChatMessages((prev) => [...prev, msg]);
    });

    return () => sock.disconnect();
  }, [selectedCommand]);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data);
      } catch {}
    };
    fetchUsers();
  }, []);

  // Fetch lot products for selected command
  useEffect(() => {
    if (!selectedCommand?.lotproducts) return;
    const fetchProducts = async () => {
      const list = await getLotProducts(selectedCommand.lotproducts);
      setProductsList(list);
    };
    fetchProducts();
  }, [selectedCommand]);

  const currentUser = users.find((u) => u._id === selectedCommand?.transporterId);

  // Map positions
  const positions = sensorData.map((d) => [
    Number(d.value.gps.lat),
    Number(d.value.gps.lng),
  ]);
  const currentPosition =
    positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  // Charts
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
      legend: { display: false },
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

  // Send chat
  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;
    if (input.value.trim() && socket) {
      socket.emit("chatMessage", {
        roomId: selectedCommand.transporterId,
        message: input.value,
      });
      input.value = "";
    }
  };

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="command-list">
        <h2>My Orders</h2>
        {userCommands.map((cmd) => (
          <div
            key={cmd._id}
            className={`command-item ${
              selectedCommand?._id === cmd._id ? "active" : ""
            }`}
            onClick={() => {
              setSelectedCommand(cmd);
              setSensorData([]);
              setChatMessages([]);
            }}
          >
            <h3>Order {cmd.lotId}</h3>
            <p>Pharmacy: {cmd.pharmacy}</p>
            <span className={`status ${cmd.status}`}>{cmd.status}</span>
          </div>
        ))}
      </div>

      {/* CENTER */}
      <div className="command-details">
        <MapContainer
          center={currentPosition}
          zoom={12}
          style={{ height: "400px" }}
        >
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {positions.length > 0 && (
            <Marker position={currentPosition} icon={PinIcon}>
              <Popup>Position actuelle</Popup>
            </Marker>
          )}
          {positions.length > 1 && <Polyline positions={positions} color="blue" />}
          <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
        </MapContainer>

        {selectedCommand && (
          <div className="lots-container">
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

            <h3>Order {selectedCommand.lotId}</h3>
            <p>
              <strong>Pharmacy:</strong> {selectedCommand.pharmacy}
            </p>
            <p>
              <strong>Transporter:</strong> {currentUser?.name}
            </p>
            <p>
              <strong>Vehicle:</strong> {selectedCommand.vehicle}
            </p>
            <p>
              <strong>Number of orders:</strong> {selectedCommand.orders}
            </p>

            <div>
              <strong>Products:</strong>
              <ul>
                {productsList.map((p) => (
                  <li key={p.productId}>
                    {p.name} (Qty: {p.quantity})
                  </li>
                ))}
              </ul>
            </div>

            <h4>Environmental Monitoring</h4>
            <div className="charts-cards">
              <div className="sensor-card">
                <h5>🌡 Temperature</h5>
                <Line data={tempData} options={chartOptions} />
                <div className="live-value">
                  <strong>{temperature.slice(-1)[0] || 0}°C</strong>
                </div>
              </div>
              <div className="sensor-card">
                <h5>💧 Humidity</h5>
                <Line data={humidityData} options={chartOptions} />
                <div className="live-value">
                  <strong>{humidity.slice(-1)[0] || 0}%</strong>
                </div>
              </div>
              <div className="sensor-card">
                <h5>💡 Light</h5>
                <Line data={lightData} options={chartOptions} />
                <div className="live-value">
                  <strong>{light.slice(-1)[0] || 0} lux</strong>
                </div>
              </div>
            </div>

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
          </div>
        )}
      </div>

      {/* RIGHT CHAT */}
      <div className="chat-panel">
        <h2>Chat Admin</h2>
        <div className="chat-messages">
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.sender}`}>
              {msg.sender}: {msg.message}
            </div>
          ))}
        </div>
        <form onSubmit={handleSendMessage}>
          <input name="message" placeholder="Écrire..." />
          <button type="submit">Envoyer</button>
        </form>
      </div>
    </div>
  );
}

export default TransporterDashboard;