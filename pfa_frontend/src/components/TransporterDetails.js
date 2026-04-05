// pfa_frontend/src/pages/TransporterDetails.jsx
import React, { useState, useEffect, useRef } from "react";
import ChatPanel from "../components/ChatPanel";
import {
  getSensorData,
  getUsers,
  getLotProducts,
  getGlobalSeuilByLot,
  createAlert,
  getAlertsByLot,
  resolveAlertOnBlockchain,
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
import { ethers } from "ethers";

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

// ✅ GET ENVIRONMENT VARIABLES AT MODULE LEVEL
const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS;
const RPC_URL = process.env.REACT_APP_RPC_URL;

console.log("=== ENVIRONMENT VARIABLES ===");
console.log("CONTRACT_ADDRESS:", CONTRACT_ADDRESS);
console.log("RPC_URL:", RPC_URL);
console.log(
  "All env vars:",
  Object.keys(process.env).filter((k) => k.startsWith("REACT_APP"))
);
console.log("==============================");

const TransporterDetails = ({ transporter, goBack }) => {
  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [globalSeuil, setGlobalSeuil] = useState({});
  const [alertsHistory, setAlertsHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState(null);
  const [resolvingAlertId, setResolvingAlertId] = useState(null);
  const [contractReady, setContractReady] = useState(false);

  // ============= CHECK CONTRACT ON MOUNT =============
  useEffect(() => {
    console.log("🔍 Checking contract configuration...");

    if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === "undefined") {
      console.error("❌ CONTRACT_ADDRESS is missing or undefined");
      setError("❌ Contract address not found. Restart the server.");
      setContractReady(false);
      return;
    }

    if (!RPC_URL || RPC_URL === "undefined") {
      console.error("❌ RPC_URL is missing or undefined");
      setError("❌ RPC URL not found. Restart the server.");
      setContractReady(false);
      return;
    }

    try {
      if (!ethers.isAddress(CONTRACT_ADDRESS)) {
        throw new Error(`Invalid address format: ${CONTRACT_ADDRESS}`);
      }

      console.log("✅ Contract address is valid:", CONTRACT_ADDRESS);
      console.log("✅ RPC URL is set:", RPC_URL);
      setContractReady(true);
    } catch (err) {
      console.error("❌ Contract validation error:", err.message);
      setError(`❌ Invalid contract address: ${err.message}`);
      setContractReady(false);
    }
  }, []);

  // ✅ Use lotId in the key to separate data per lot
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
  };

  const clearLastCheckedTimestamp = () => {
    if (!transporter?.lotId) return;
    localStorage.removeItem(getStorageKey());
  };

  const alertCooldownRef = useRef({});

  // ============= LOAD USERS =============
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

  const currentUser = users.find((u) => u._id === transporter?.transporterId);

  // ============= LOAD PRODUCTS =============
  useEffect(() => {
    const fetchProducts = async () => {
      if (!transporter?.lotproducts) return;
      try {
        const list = await getLotProducts(transporter.lotproducts);
        setProductsList(list);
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
      } catch (err) {
        console.error("❌ Error loading seuil:", err);
      }
    };
    fetchSeuil();
  }, [transporter?.lotproducts]);

  // ============= WHEN LOT CHANGES: Reset tracking =============
  useEffect(() => {
    clearLastCheckedTimestamp();
    alertCooldownRef.current = {};
    setSensorData([]);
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

  // ============= CHECK THRESHOLDS =============
  const checkThresholds = async (latestData) => {
    if (
      !latestData ||
      !globalSeuil ||
      Object.keys(globalSeuil).length === 0
    ) {
      return;
    }

    const dataTimestamp = new Date(latestData.createdAt).getTime();
    const lastCheckedTime = getLastCheckedTimestamp();

    if (!lastCheckedTime) {
      saveLastCheckedTimestamp(dataTimestamp);
      return;
    }

    if (lastCheckedTime === dataTimestamp || dataTimestamp <= lastCheckedTime) {
      return;
    }

    const temp = Number(latestData.value?.temperature);
    const hum = Number(latestData.value?.humidity);
    const light = Number(latestData.value?.light);

    if (
      globalSeuil.TempHigh &&
      !isNaN(temp) &&
      temp > globalSeuil.TempHigh
    ) {
      await createNewAlert("TEMP_HIGH", temp, globalSeuil.TempHigh);
    }
    if (globalSeuil.TempLow && !isNaN(temp) && temp < globalSeuil.TempLow) {
      await createNewAlert("TEMP_LOW", temp, globalSeuil.TempLow);
    }
    if (
      globalSeuil.HumHigh &&
      !isNaN(hum) &&
      hum > globalSeuil.HumHigh
    ) {
      await createNewAlert("HUM_HIGH", hum, globalSeuil.HumHigh);
    }
    if (globalSeuil.HumLow && !isNaN(hum) && hum < globalSeuil.HumLow) {
      await createNewAlert("HUM_LOW", hum, globalSeuil.HumLow);
    }
    if (
      globalSeuil.LightHigh &&
      !isNaN(light) &&
      light > globalSeuil.LightHigh
    ) {
      await createNewAlert("LIGHT_HIGH", light, globalSeuil.LightHigh);
    }
    if (
      globalSeuil.LightLow &&
      !isNaN(light) &&
      light < globalSeuil.LightLow
    ) {
      await createNewAlert("LIGHT_LOW", light, globalSeuil.LightLow);
    }

    saveLastCheckedTimestamp(dataTimestamp);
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

  useEffect(() => {
    fetchSensorData();
    const interval = setInterval(fetchSensorData, 5000);
    return () => clearInterval(interval);
  }, [transporter?.lotId, globalSeuil]);

  // ============= ✅ RESOLVE ALERT WITH METAMASK =============
  const handleResolveAlert = async (alert) => {
    console.log("🔴 Button clicked for alert:", alert._id);
    console.log("🔴 BUTTON CLICKED - handleResolveAlert called");
    console.log("Alert object:", alert);

    if (!contractReady) {
      setError("❌ Contract is not ready. Please restart the app.");
      return;
    }

    console.log("📋 Contract Address:", CONTRACT_ADDRESS);

    if (!window.ethereum) {
      setError("❌ MetaMask is not installed!");
      return;
    }

    console.log("✅ MetaMask detected");

    setResolvingAlertId(alert._id);

    try {
      console.log("🔐 Step 1: Requesting MetaMask connection...");

      // Request accounts
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      console.log("✅ Step 2: Connected account:", accounts[0]);

      // Create provider and signer
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      console.log("✅ Step 3: Signer obtained");

      // Get chain info
      const network = await provider.getNetwork();
      console.log("📡 Network:", network.name, "Chain ID:", network.chainId);

      // Contract ABI
      const contractAbi = [
        {
          inputs: [{ internalType: "uint", name: "alertId", type: "uint" }],
          name: "resolveAlert",
          outputs: [],
          stateMutability: "nonpayable",
          type: "function",
        },
      ];

      console.log("✅ Step 4: Creating contract instance...");

      // Create contract instance with signer
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS,
        contractAbi,
        signer
      );

      console.log("✅ Step 5: Contract instance created");

      // Get alert ID from index (starting from 1)
      const blockchainAlertId = alertsHistory.findIndex(
        (a) => a._id === alert._id
      ) + 1;

      console.log("📝 Step 6: Alert to resolve - ID:", blockchainAlertId);
      console.log("📝 Alert details:", {
        _id: alert._id,
        type: alert.type,
        status: alert.status,
      });

      // Call the function
      console.log("📤 Step 7: Calling resolveAlert on blockchain...");
      const tx = await contract.resolveAlert(blockchainAlertId);

      console.log("✅ Step 8: Transaction sent:", tx.hash);

      // Update UI
      setSuccessMessage("⏳ Waiting for blockchain confirmation...");

      // Wait for confirmation
      const receipt = await tx.wait();

      console.log("✅ Step 9: Confirmed at block:", receipt.blockNumber);

      // Update MongoDB with transaction hash
      console.log("📝 Step 10: Updating MongoDB...");
      const updateResult = await resolveAlertOnBlockchain(
        alert._id,
        receipt.hash
      );

      console.log("✅ Database update response:", updateResult);

      // Force reload alerts immediately
      console.log("📋 Step 11: Reloading alerts...");
      await loadAlertsFromDB();

      // Verify alert status changed
      const updatedAlerts = await getAlertsByLot(transporter.lotId);
      const updatedAlert = updatedAlerts.data.find((a) => a._id === alert._id);

      console.log("✅ Verification - Alert status is now:", updatedAlert?.status);

      if (updatedAlert?.status === "RESOLVED") {
        console.log("✅ ALL STEPS COMPLETED SUCCESSFULLY!");
        setSuccessMessage(`✅ Alert resolved! Status: RESOLVED`);
      } else {
        console.error("⚠️ Alert status not updated properly");
        setError("⚠️ Blockchain confirmed but database may not have updated");
      }

      setTimeout(() => setSuccessMessage(null), 5000);
    } catch (err) {
      console.error("❌ Error occurred:", err);
      console.error("Error message:", err.message);
      console.error("Error code:", err.code);

      if (err.code === 4001) {
        setError("❌ Transaction rejected by user");
      } else if (err.message.includes("onlyAdmin")) {
        setError("❌ Only admin can resolve alerts on blockchain");
      } else if (err.message.includes("Invalid contract address")) {
        setError("❌ Invalid contract address - check .env.local");
      } else if (err.message.includes("CALL_EXCEPTION")) {
        setError(
          "❌ Contract call failed - check you are on the correct network"
        );
      } else {
        setError(`❌ Error: ${err.message}`);
      }

      setTimeout(() => setError(null), 5000);
    } finally {
      setResolvingAlertId(null);
    }
  };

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

        {/* ✅ STATUS INDICATOR */}
        <div
          style={{
            background: contractReady ? "#ecfdf5" : "#fef2f2",
            padding: "12px",
            borderRadius: "6px",
            marginBottom: "16px",
            fontSize: "12px",
            border: contractReady
              ? "1px solid #10b981"
              : "1px solid #ef4444",
          }}
        >
          <p
            style={{
              margin: "4px 0",
              color: contractReady ? "#065f46" : "#7f1d1d",
              fontWeight: "bold",
            }}
          >
            {contractReady ? "✅ Blockchain Ready" : "❌ Blockchain Not Ready"}
          </p>
          <p style={{ margin: "4px 0", fontSize: "11px", color: "#666" }}>
            Contract:{" "}
            {CONTRACT_ADDRESS
              ? CONTRACT_ADDRESS.slice(0, 10) + "..."
              : "Not set"}
          </p>
        </div>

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
                  } ${alert.blockchainHash ? "blockchain-verified" : ""}`}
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

                    {alert.blockchainHash && (
                      <div className="blockchain-badge">
                        <span className="badge-icon">⛓️</span>
                        <span className="badge-text">
                          {alert.blockchainVerified
                            ? "✓ Verified"
                            : "⏳ Pending"}
                        </span>
                        {alert.blockchainTxHash && (
                          <code className="tx-hash">
                            {alert.blockchainTxHash.slice(0, 10)}...
                          </code>
                        )}
                      </div>
                    )}

                    {alert.status === "OPEN" && (
                      <button
                        className="resolve-btn"
                        onClick={() => handleResolveAlert(alert)}
                        disabled={
                          resolvingAlertId === alert._id || !contractReady
                        }
                      >
                        {resolvingAlertId === alert._id ? (
                          <>⏳ Resolving...</>
                        ) : (
                          <>✓ Resolve on Blockchain</>
                        )}
                      </button>
                    )}

                    {alert.status === "RESOLVED" && (
                      <div className="resolved-badge">
                        <span className="badge-icon">✓</span>
                        <span className="badge-text">Resolved</span>
                        {alert.blockchainResolvedTxHash && (
                          <code className="tx-hash">
                            {alert.blockchainResolvedTxHash.slice(0, 10)}...
                          </code>
                        )}
                      </div>
                    )}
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