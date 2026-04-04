import React, { useState, useEffect, useRef } from "react";
import ChatPanel from "../components/ChatPanel";
import {
  getSensorData,
  getUsers,
  getLotProducts,
  getGlobalSeuilByLot,
  createAlert,
  getAlertsByLot,
} from "../services/api.js";
import "../templates/Transporters.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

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

const TransporterDetails = ({ transporter, goBack }) => {
  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [globalSeuil, setGlobalSeuil] = useState({});
  const [alertsHistory, setAlertsHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);

  // ✅ IMPORTANT: Use lotId in the key to separate data per lot
  const getStorageKey = () => {
    return `lastCheckedTime_lot_${transporter?.lotId}`;
  };

  const getLastCheckedTimestamp = () => {
    if (!transporter?.lotId) return null;
    const stored = localStorage.getItem(getStorageKey());
    return stored ? parseInt(stored) : null;
  };

  const saveLastCheckedTimestamp = (timestamp) => {
    if (!transporter?.lotId) return;
    localStorage.setItem(getStorageKey(), timestamp.toString());
    console.log(
      `💾 Saved last checked timestamp for lot ${transporter.lotId}:`,
      new Date(timestamp).toLocaleString()
    );
  };

  const clearLastCheckedTimestamp = () => {
    if (!transporter?.lotId) return;
    localStorage.removeItem(getStorageKey());
    console.log(
      `🗑️ Cleared timestamp for lot ${transporter.lotId} (new lot detected)`
    );
  };

  // Cooldown to prevent spam
  const alertCooldownRef = useRef({});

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

  const currentUser = users.find((u) => u._id === transporter?.transporterId);

  // ============= LOAD PRODUCTS =============
  useEffect(() => {
    const fetchProducts = async () => {
      if (!transporter?.lotproducts) return;
      try {
        const list = await getLotProducts(transporter.lotproducts);
        setProductsList(list);
        console.log("📦 Products loaded:", list.length);
      } catch (err) {
        console.error("❌ Error loading products:", err);
      }
    };
    fetchProducts();
  }, [transporter?.lotproducts]);

  // ============= LOAD GLOBAL SEUIL =============
  useEffect(() => {
    const fetchSeuil = async () => {
      if (!transporter?.lotproducts) return;
      try {
        const data = await getGlobalSeuilByLot(transporter.lotproducts);
        setGlobalSeuil(data.global || {});
        console.log("📊 Global seuil loaded for new lot");
      } catch (err) {
        console.error("❌ Error loading seuil:", err);
      }
    };
    fetchSeuil();
  }, [transporter?.lotproducts]);

  // ============= WHEN LOT CHANGES: Reset tracking =============
  useEffect(() => {
    console.log("🔄 Lot changed to:", transporter?.lotId);
    // ✅ Clear the old lot's timestamp
    clearLastCheckedTimestamp();
    // Clear cooldowns
    alertCooldownRef.current = {};
    // Clear sensor data
    setSensorData([]);
  }, [transporter?.lotId]);

  // ============= ON MOUNT: Show what we have in localStorage =============
  useEffect(() => {
    if (transporter?.lotId) {
      const lastTime = getLastCheckedTimestamp();
      console.log(
        `🔄 Lot ${transporter.lotId} mounted. Last checked timestamp:`,
        lastTime ? new Date(lastTime).toLocaleString() : "None (fresh start)"
      );
    }
  }, [transporter?.lotId]);

  // ============= LOAD ALERTS FROM DB =============
  const loadAlertsFromDB = async () => {
    if (!transporter?.lotId) return;
    try {
      console.log(`📋 Refreshing alerts for lot ${transporter.lotId}...`);
      const res = await getAlertsByLot(transporter.lotId);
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
  }, [transporter?.lotId]);

  // ============= CREATE NEW ALERT =============
  const createNewAlert = async (type, value, threshold) => {
    if (!transporter.lotId) {
      console.error("❌ No lot ID");
      return;
    }

    // Cooldown check - use lot-specific key
    const alertTypeKey = `${transporter.lotId}-${type}`;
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
        lot: transporter.lotId,
        type: type,
        value: value,
        threshold: threshold,
      };

      console.log(
        `🚨 THRESHOLD EXCEEDED for lot ${transporter.lotId}! Creating alert:`,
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

    // ✅ Get the ACTUAL timestamp of this data point
    const dataTimestamp = new Date(latestData.createdAt).getTime();
    const lastCheckedTime = getLastCheckedTimestamp();

    console.log(
      `📊 Lot ${transporter.lotId} - Data timestamp: ${new Date(dataTimestamp).toLocaleString()}`
    );
    console.log(
      `📌 Lot ${transporter.lotId} - Last checked: ${
        lastCheckedTime ? new Date(lastCheckedTime).toLocaleString() : "NONE (first time)"
      }`
    );

    // ✅ If no last checked time, this is the first data for this lot
    if (!lastCheckedTime) {
      console.log(
        `✅ First data for this lot, will check thresholds from now on`
      );
      // Just save the timestamp and don't create alerts from old data
      saveLastCheckedTimestamp(dataTimestamp);
      return;
    }

    // ✅ Skip if we already checked this exact timestamp
    if (lastCheckedTime === dataTimestamp) {
      console.log("⏭️ Already checked this exact timestamp, skipping");
      return;
    }

    // ✅ Skip if the data is OLDER or SAME as what we already checked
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

    // ✅ Save this timestamp
    saveLastCheckedTimestamp(dataTimestamp);
    console.log("✅ Timestamp saved to localStorage");
  };

  // ============= FETCH SENSOR DATA =============
  const fetchSensorData = async () => {
    if (!transporter?.lotId) return;

    try {
      setLoading(true);
      const res = await getSensorData(transporter.lotId);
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
  }, [transporter?.lotId, globalSeuil]);

  // ============= PREPARE DATA FOR UI =============
  const positions = sensorData.map((d) => [
    parseFloat(d.value.gps.lat),
    parseFloat(d.value.gps.lng),
  ]);

  const currentPosition =
    positions.length > 0 ? positions[positions.length - 1] : [36.8065, 10.1815];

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
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } },
  };

  // ============= RENDER =============
  return (
    <div className="transporter-details-page">
      <div className="transporter-main">
        <div className="details-header">
          <button onClick={goBack} className="back-btn">
            ← Back
          </button>
          <h2>📦 {currentUser?.name || "Transporter"}</h2>
        </div>

        {successMessage && (
          <div className="success-banner">
            <span>{successMessage}</span>
            <button onClick={() => setSuccessMessage(null)} className="close-btn">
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

        <div className="info-section">
          <p className="info-item">
            <span className="info-label">📦 Orders:</span>
            <span className="info-value">{transporter.orders}</span>
          </p>
          <p className="info-item">
            <span className="info-label">📊 Lot ID:</span>
            <span className="info-value">{transporter.lotId}</span>
          </p>
          <p className="info-item">
            <span className="info-label">🏥 Pharmacy:</span>
            <span className="info-value">{transporter.pharmacy}</span>
          </p>
        </div>

        <div className="products-section">
          <h3>💊 Products ({productsList.length})</h3>
          {productsList.length === 0 ? (
            <p className="no-data">No products</p>
          ) : (
            <ul className="products-list">
              {productsList.map((p) => (
                <li key={p.productId} className="product-item">
                  <span>{p.name}</span>
                  <span className="product-qty">Qty: {p.quantity}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {Object.keys(globalSeuil).length > 0 && (
          <div className="global-seuils-section">
            <h3>📏 Global Seuil</h3>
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

        <div className="map-section">
          <h3>📍 Position</h3>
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
            <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
          </MapContainer>
        </div>

        <div className="monitoring-section">
          <h3>📊 Sensor Data</h3>
          {sensorData.length === 0 ? (
            <p className="no-data">Waiting for data...</p>
          ) : (
            <div className="charts-cards">
              <div className="sensor-card">
                <h5>🌡 Temperature</h5>
                <Line data={tempData} options={chartOptions} />
                <div className="live-value">
                  <strong>{temperature[temperature.length - 1] || 0}°C</strong>
                </div>
              </div>
              <div className="sensor-card">
                <h5>💧 Humidity</h5>
                <Line data={humidityData} options={chartOptions} />
                <div className="live-value">
                  <strong>{humidity[humidity.length - 1] || 0}%</strong>
                </div>
              </div>
              <div className="sensor-card">
                <h5>💡 Light</h5>
                <Line data={lightData} options={chartOptions} />
                <div className="live-value">
                  <strong>{light[light.length - 1] || 0} lux</strong>
                </div>
              </div>
            </div>
          )}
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

      <ChatPanel transporterId={transporter.transporterId} />
    </div>
  );
};

export default TransporterDetails;