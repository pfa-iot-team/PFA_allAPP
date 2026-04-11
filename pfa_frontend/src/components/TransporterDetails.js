// src/pages/TransporterDetails.jsx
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
import { useCommandStatus } from "../hooks/useCommandStatus";
import mockCommands from "../pages/FakeCommands.js";
import { StatusBadge, AnomalyWarning } from "../components/StatusBadge";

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

const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS;
const RPC_URL          = process.env.REACT_APP_RPC_URL;

const CONTRACT_ABI = [
  "function reportAlert(string lotId, string alertType, uint256 value, uint256 seuil) public",
  "function resolveAlert(uint alertId) public",
  "function getAlertsCount() public view returns (uint256)",
  "function getAlert(uint256 index) public view returns (uint, string, string, address, uint256, uint256, uint8, uint256, uint256, address)",
  "event AlertReported(uint indexed alertId, string lotId, string alertType, address sender, uint256 value, uint256 seuil, uint8 status, uint256 timestamp)",
  "event AlertResolved(uint indexed alertId, address admin, uint256 timestamp)",
];

const TransporterDetails = ({ transporter, goBack }) => {
  const [sensorData,           setSensorData]           = useState([]);
  const [users,                setUsers]                = useState([]);
  const [productsList,         setProductsList]         = useState([]);
  const [globalSeuil,          setGlobalSeuil]          = useState({});
  const [alertsHistory,        setAlertsHistory]        = useState([]);
  const [loading,              setLoading]              = useState(false);
  const [error,                setError]                = useState(null);
  const [successMessage,       setSuccessMessage]       = useState(null);
  const [resolvingAlertId,     setResolvingAlertId]     = useState(null);
  const [contractReady,        setContractReady]        = useState(false);
  const [blockchainAlertCount, setBlockchainAlertCount] = useState(0);

  const {
    getStatus,
    getHasAnomaly,
    updateStatusFromSensorData,
    updateAnomalyFromAlerts,
  } = useCommandStatus(mockCommands);

  const currentLiveStatus = getStatus(transporter?._id);
  const hasAnomaly        = getHasAnomaly(transporter?._id);

  const alertCooldownRef  = useRef({});
  const inFlightAlertsRef = useRef(new Set());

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

  // ============= CHECK CONTRACT =============
  useEffect(() => {
    if (!CONTRACT_ADDRESS || CONTRACT_ADDRESS === "undefined") {
      setError("❌ Contract address not found.");
      setContractReady(false);
      return;
    }
    if (!RPC_URL || RPC_URL === "undefined") {
      setError("❌ RPC URL not found.");
      setContractReady(false);
      return;
    }
    try {
      if (!ethers.isAddress(CONTRACT_ADDRESS))
        throw new Error(`Invalid address: ${CONTRACT_ADDRESS}`);
      setContractReady(true);
      fetchBlockchainAlertCount();
    } catch (err) {
      setError(`❌ Invalid contract address: ${err.message}`);
      setContractReady(false);
    }
  }, []);

  // ============= FETCH BLOCKCHAIN ALERT COUNT =============
  const fetchBlockchainAlertCount = async () => {
    try {
      const provider = new ethers.JsonRpcProvider(RPC_URL);
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS, CONTRACT_ABI, provider
      );
      const count = await contract.getAlertsCount();
      setBlockchainAlertCount(Number(count));
      console.log(`📊 Blockchain total alerts: ${Number(count)}`);
    } catch (err) {
      console.warn("⚠️ Could not fetch blockchain alert count:", err.message);
    }
  };

  // ============= STORAGE HELPERS =============
  const getStorageKey = () =>
    `lastCheckedTime_lot_${transporter?.lotId}`;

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

  const currentUser = users.find(
    (u) => u._id === transporter?.transporterId
  );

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

  // ============= RESET ON LOT CHANGE =============
  useEffect(() => {
    clearLastCheckedTimestamp();
    alertCooldownRef.current  = {};
    inFlightAlertsRef.current = new Set();
    setSensorData([]);
  }, [transporter?.lotId]);

  // ============= LOAD ALERTS =============
  const loadAlertsFromDB = async () => {
    if (!transporter?.lotId) return;
    try {
      const res    = await getAlertsByLot(transporter.lotId);
      const alerts = res.data || [];
      alerts.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      setAlertsHistory(alerts);
      updateAnomalyFromAlerts(transporter._id, alerts);
      await fetchBlockchainAlertCount();
    } catch (err) {
      console.error("❌ Error loading alerts:", err);
      setAlertsHistory([]);
    }
  };

  useEffect(() => {
    loadAlertsFromDB();
    const interval = setInterval(loadAlertsFromDB, 15000);
    return () => clearInterval(interval);
  }, [transporter?.lotId]);

  // ============= CREATE ALERT =============
  const createNewAlert = async (type, value, threshold) => {
    if (!transporter.lotId) return;

    const alertTypeKey = `${transporter.lotId}-${type}`;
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
      console.log(`🚨 Creating alert: ${type} value=${value} threshold=${threshold}`);
      await createAlert({
        lot: transporter.lotId,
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

  // ============= CHECK THRESHOLDS =============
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

    console.log(`🔍 Thresholds — temp:${temp} hum:${hum} light:${light}`);
    console.log(`📏 Seuil:`, globalSeuil);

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

  // ============= FETCH SENSOR DATA =============
  const fetchSensorData = async () => {
    if (!transporter?.lotId) return;
    if (currentLiveStatus === "delivered") return;
    try {
      setLoading(true);
      const res  = await getSensorData(transporter.lotId);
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
        updateStatusFromSensorData(transporter._id, filtered);
        await checkThresholds(filtered[filtered.length - 1]);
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

  // ============= RESOLVE ALERT =============
  const handleResolveAlert = async (alert) => {
    if (!contractReady) {
      setError("❌ Contract is not ready.");
      return;
    }
    if (!window.ethereum) {
      setError("❌ MetaMask is not installed!");
      return;
    }

    setResolvingAlertId(alert._id);

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      console.log("✅ Connected:", accounts[0]);

      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer   = await provider.getSigner();
      const contract = new ethers.Contract(
        CONTRACT_ADDRESS, CONTRACT_ABI, signer
      );

      let blockchainAlertId = null;

      if (alert.blockchainAlertId != null) {
        blockchainAlertId = Number(alert.blockchainAlertId);
        console.log(`✅ Priority 1 — stored ID: ${blockchainAlertId}`);
      }

      if (blockchainAlertId === null) {
        console.log("🔍 Priority 2 — scanning blockchain...");
        try {
          const readProvider = new ethers.JsonRpcProvider(RPC_URL);
          const readContract = new ethers.Contract(
            CONTRACT_ADDRESS, CONTRACT_ABI, readProvider
          );
          const total = Number(await readContract.getAlertsCount());
          console.log(`📊 Total on-chain alerts: ${total}`);

          for (let i = 0; i < total; i++) {
            try {
              const bcAlert  = await readContract.getAlert(i);
              const bcId     = Number(bcAlert[0]);
              const bcLotId  = String(bcAlert[1]);
              const bcType   = String(bcAlert[2]);
              const bcStatus = Number(bcAlert[6]);

              if (
                bcLotId  === transporter.lotId &&
                bcType   === alert.type &&
                bcStatus === 0
              ) {
                blockchainAlertId = bcId;
                console.log(`✅ Priority 2 match: id=${bcId}`);
                break;
              }
            } catch (innerErr) {
              console.warn(`  ⚠️ Cannot read alert[${i}]:`, innerErr.message);
            }
          }
        } catch (scanErr) {
          console.warn("⚠️ Blockchain scan failed:", scanErr.message);
        }
      }

      if (blockchainAlertId === null) {
        console.warn("⚠️ Priority 3 — ASC position fallback...");
        const idx = alertsHistory.findIndex((a) => a._id === alert._id);
        if (idx === -1) {
          setError("❌ Alert not found in history.");
          setResolvingAlertId(null);
          return;
        }
        blockchainAlertId = idx + 1;
        console.log(`⚠️ Fallback ID: ${blockchainAlertId} (idx=${idx})`);
      }

      if (blockchainAlertCount > 0 && blockchainAlertId > blockchainAlertCount) {
        setError(
          `❌ Alert ID ${blockchainAlertId} exceeds blockchain total (${blockchainAlertCount}).`
        );
        setResolvingAlertId(null);
        return;
      }

      console.log(`📤 Calling resolveAlert(${blockchainAlertId})...`);
      setSuccessMessage(
        `⏳ Sending resolveAlert(#${blockchainAlertId}) to blockchain...`
      );

      const tx = await contract.resolveAlert(blockchainAlertId);
      console.log("✅ TX sent:", tx.hash);

      setSuccessMessage(
        `⏳ Waiting for confirmation (TX: ${tx.hash.slice(0, 10)}...)...`
      );

      const receipt = await tx.wait();
      console.log("✅ Confirmed at block:", receipt.blockNumber);

      await resolveAlertOnBlockchain(alert._id, receipt.hash);
      console.log("✅ MongoDB updated");

      await loadAlertsFromDB();
      setSuccessMessage(`✅ Alert #${blockchainAlertId} resolved on blockchain!`);
      setTimeout(() => setSuccessMessage(null), 6000);

    } catch (err) {
      console.error("❌ handleResolveAlert error:", err);

      if (err.code === 4001) {
        setError("❌ Transaction rejected by user.");
      } else if (
        err.message?.toLowerCase().includes("invalid alertid") ||
        err.message?.toLowerCase().includes("invalid alert")
      ) {
        setError(
          `❌ Invalid Alert ID. Total on-chain: ${blockchainAlertCount}. Try refreshing.`
        );
      } else if (err.message?.toLowerCase().includes("already resolved")) {
        setError("❌ This alert is already resolved on the blockchain.");
        try {
          await resolveAlertOnBlockchain(alert._id, "already-resolved");
          await loadAlertsFromDB();
        } catch {}
      } else if (err.message?.includes("onlyAdmin")) {
        setError("❌ Only the admin wallet can resolve alerts on blockchain.");
      } else if (err.message?.includes("CALL_EXCEPTION")) {
        setError("❌ Contract call failed. Check you are on the correct network.");
      } else if (err.message?.includes("insufficient funds")) {
        setError("❌ Insufficient funds for gas fees.");
      } else {
        setError(`❌ Blockchain error: ${err.message}`);
      }

      setTimeout(() => setError(null), 8000);
    } finally {
      setResolvingAlertId(null);
    }
  };

  // ============= UI DATA =============
  const positions = sensorData.map((d) => [
    parseFloat(d.value.gps.lat),
    parseFloat(d.value.gps.lng),
  ]);
  const currentPosition =
    positions.length > 0
      ? positions[positions.length - 1]
      : [36.8065, 10.1815];

  const labels      = sensorData.map((d) => new Date(d.createdAt).toLocaleTimeString());
  const temperature = sensorData.map((d) => Number(d.value?.temperature) || 0);
  const humidity    = sensorData.map((d) => Number(d.value?.humidity)    || 0);
  const light       = sensorData.map((d) => Number(d.value?.light)       || 0);

  const makeDataset = (data, color) => ({
    labels,
    datasets: [{
      label:       "",
      data,
      borderColor: color,
      borderWidth: 2,
      tension:     0.1,
    }],
  });

  const chartOptions = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales:  { y: { beginAtZero: true } },
  };

  // ============= RENDER =============
  return (
    <div className="transporter-details-page">
      <div className="transporter-main">

        {/* ── Header ─────────────────────────────────────────────── */}
        <div className="details-header">
          <button onClick={goBack} className="back-btn">← Back</button>
          <div>
            <h2>📦 {currentUser?.name || "Transporter"}</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", marginTop: "6px" }}>
              <StatusBadge status={currentLiveStatus} />
              {hasAnomaly && <AnomalyWarning />}
            </div>
          </div>
        </div>

        {/* ── Banners ────────────────────────────────────────────── */}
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

        {/* ── Blockchain Status ───────────────────────────────────── */}
        <div style={{
          background:   contractReady ? "#ecfdf5" : "#fef2f2",
          padding:      "12px",
          borderRadius: "6px",
          marginBottom: "16px",
          fontSize:     "12px",
          border:       contractReady
            ? "1px solid #10b981"
            : "1px solid #ef4444",
        }}>
          <p style={{
            margin:     "4px 0",
            color:      contractReady ? "#065f46" : "#7f1d1d",
            fontWeight: "bold",
          }}>
            {contractReady ? "✅ Blockchain Ready" : "❌ Blockchain Not Ready"}
          </p>
          <p style={{ margin: "4px 0", fontSize: "11px", color: "#666" }}>
            Contract:{" "}
            {CONTRACT_ADDRESS
              ? CONTRACT_ADDRESS.slice(0, 10) + "..."
              : "Not set"}
          </p>
          <p style={{ margin: "4px 0", fontSize: "11px", color: "#666" }}>
            On-chain alerts: {blockchainAlertCount}
          </p>
        </div>

        {/* ── Info Section ────────────────────────────────────────── */}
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
          <p className="info-item">
            <span className="info-label">🚗 Vehicle:</span>
            <span className="info-value">{transporter.vehicle}</span>
          </p>
          <p className="info-item">
            <span className="info-label">📍 Route:</span>
            <span className="info-value">{transporter.route}</span>
          </p>
          <p className="info-item">
            <span className="info-label">📊 Status:</span>
            <span
              className="info-value"
              style={{ display: "flex", flexDirection: "column", gap: "4px" }}
            >
              <StatusBadge status={currentLiveStatus} />
              {hasAnomaly && <AnomalyWarning />}
            </span>
          </p>
        </div>

        {/* ── Command Quality ─────────────────────────────────────── */}
        <div className="quality-section">
          <h3>📊 Command Quality</h3>
          <div className="quality-card">

            {/* Circle */}
            <div className="quality-circle-wrapper">
              <svg viewBox="0 0 100 100" className="quality-svg">
                {/* Background track */}
                <circle
                  cx="50" cy="50" r="40"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="10"
                />
                {/* Progress arc */}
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

        {/* ── Products ────────────────────────────────────────────── */}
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

        {/* ── Global Seuil ─────────────────────────────────────────── */}
        {Object.keys(globalSeuil).length > 0 && (
          <div className="global-seuils-section">
            <h3>📏 Global Seuil</h3>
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

        {/* ── Map ─────────────────────────────────────────────────── */}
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
            <RecenterMap
              lat={currentPosition[0]}
              lng={currentPosition[1]}
            />
          </MapContainer>
        </div>

        {/* ── Sensor Data ─────────────────────────────────────────── */}
        <div className="monitoring-section">
          <h3>📊 Sensor Data</h3>
          {sensorData.length === 0 ? (
            <p className="no-data">Waiting for data...</p>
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
        </div>

        {/* ── Alerts ──────────────────────────────────────────────── */}
        <div className="alerts-section">
          <div
            className="alerts-header"
            style={{
              display:    "flex",
              alignItems: "center",
              gap:        "12px",
              flexWrap:   "wrap",
            }}
          >
            <h3 style={{ margin: 0 }}>🚨 Alerts ({alertsHistory.length})</h3>
            {hasAnomaly && <AnomalyWarning />}
          </div>

          {alertsHistory.length === 0 ? (
            <p className="no-data">✅ No alerts</p>
          ) : (
            <div className="alerts-container">
              {[...alertsHistory]
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((alert) => {
                  const displayId =
                    alert.blockchainAlertId != null
                      ? alert.blockchainAlertId
                      : alertsHistory.findIndex((a) => a._id === alert._id) + 1;

                  return (
                    <div
                      key={alert._id}
                      className={`alert-card ${
                        alert.type.includes("HIGH") ? "alert-high" : "alert-low"
                      } ${alert.blockchainHash ? "blockchain-verified" : ""}`}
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
                        <div className="alert-row">
                          <span>⛓ Chain ID:</span>
                          <strong>#{displayId}</strong>
                        </div>
                        <p className="alert-date">
                          {new Date(alert.createdAt).toLocaleString()}
                        </p>

                        {alert.blockchainHash && (
                          <div className="blockchain-badge">
                            <span className="badge-icon">⛓️</span>
                            <span className="badge-text">
                              {alert.blockchainVerified ? "✓ Verified" : "⏳ Pending"}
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
                              <>⏳ Resolving #{displayId}...</>
                            ) : (
                              <>✓ Resolve on Blockchain</>
                            )}
                          </button>
                        )}

                        {alert.status === "RESOLVED" && (
                          <div className="resolved-badge">
                            <span className="badge-icon">✓</span>
                            <span className="badge-text">
                              Resolved on Blockchain
                            </span>
                            {alert.blockchainResolvedTxHash && (
                              <code className="tx-hash">
                                {alert.blockchainResolvedTxHash.slice(0, 10)}...
                              </code>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>

      </div>

      <ChatPanel transporterId={transporter.transporterId} />
    </div>
  );
};

export default TransporterDetails;