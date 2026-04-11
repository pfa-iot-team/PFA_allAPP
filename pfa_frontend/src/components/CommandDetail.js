// components/CommandDetail.js
import React, { useEffect, useState } from "react";
import api from "../services/api.js";
import "../templates/CommandDetail.css";

export default function CommandDetail({ alert, goBack }) {
  const [lot, setLot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ✅ Extract lot ID from alert
  const lotId =
    alert.lot?._id?.toString() ||
    alert.lot?.toString();

  useEffect(() => {
    if (!lotId) {
      setError("No lot linked to this alert.");
      setLoading(false);
      return;
    }

    const fetchLot = async () => {
      try {
        setLoading(true);
        setError(null);
        // ✅ Fetch lot with populated products
        const res = await api.get(`/lots/${lotId}`);
        setLot(res.data);
      } catch (err) {
        console.error("Failed to fetch lot:", err);
        setError("Could not load lot details.");
      } finally {
        setLoading(false);
      }
    };

    fetchLot();
  }, [lotId]);

  // ─── Alert type label mapping ─────────────────────────────────────
  const alertTypeLabels = {
    TEMP_HIGH:   { label: "High Temperature",  icon: "🌡️",  color: "#e53e3e" },
    TEMP_LOW:    { label: "Low Temperature",   icon: "🥶",  color: "#3182ce" },
    HUM_HIGH:    { label: "High Humidity",     icon: "💧",  color: "#3182ce" },
    HUM_LOW:     { label: "Low Humidity",      icon: "🏜️",  color: "#ed8936" },
    LIGHT_HIGH:  { label: "High Light",        icon: "☀️",  color: "#ed8936" },
    LIGHT_LOW:   { label: "Low Light",         icon: "🌑",  color: "#718096" },
    GPS_ANOMALY: { label: "GPS Anomaly",       icon: "📍",  color: "#805ad5" },
  };

  const alertInfo = alertTypeLabels[alert.type] || {
    label: alert.type,
    icon: "⚠️",
    color: "#e53e3e",
  };

  return (
    <div className="command-detail">

      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="command-detail-header">
        <button className="back-btn" onClick={goBack}>
          ← Back to Alerts
        </button>
        <div className="header-title">
          <h2>
            📦 {lot ? lot.customId : "Loading..."}
          </h2>
          <span className="header-subtitle">Lot Command Details</span>
        </div>
      </div>

      {/* ── Alert Summary Card ──────────────────────────────────────── */}
      <div
        className="alert-summary-card"
        style={{ borderLeftColor: alertInfo.color }}
      >
        <div className="alert-summary-left">
          <span className="alert-icon">{alertInfo.icon}</span>
          <div>
            <strong className="alert-summary-type">{alertInfo.label}</strong>
            <div className="alert-summary-values">
              <span>
                Detected Value: <b>{alert.value}</b>
              </span>
              <span className="separator">|</span>
              <span>
                Threshold: <b>{alert.threshold}</b>
              </span>
            </div>
          </div>
        </div>
        <div className="alert-summary-right">
          <span
            className="status-badge"
            style={{ background: alertInfo.color }}
          >
            {alert.status}
          </span>
          <span className="alert-summary-time">
            🕐{" "}
            {alert.createdAt
              ? new Date(alert.createdAt).toLocaleString()
              : "N/A"}
          </span>
        </div>
      </div>

      {/* ── Lot & Products ─────────────────────────────────────────── */}
      {loading && (
        <div className="detail-loading">
          <div className="spinner" />
          <p>Loading lot details...</p>
        </div>
      )}

      {error && <p className="detail-error">❌ {error}</p>}

      {!loading && !error && lot && (
        <>
          {/* Lot Info */}
          <div className="lot-info-grid">
            <div className="lot-info-card">
              <span className="lot-info-label">Lot ID</span>
              <span className="lot-info-value">{lot.customId}</span>
            </div>
            <div className="lot-info-card">
              <span className="lot-info-label">Production Date</span>
              <span className="lot-info-value">
                {lot.productionDate
                  ? new Date(lot.productionDate).toLocaleDateString()
                  : "N/A"}
              </span>
            </div>
            <div className="lot-info-card">
              <span className="lot-info-label">Total Products</span>
              <span className="lot-info-value">
                {lot.products?.length || 0} items
              </span>
            </div>
            <div className="lot-info-card">
              <span className="lot-info-label">Created At</span>
              <span className="lot-info-value">
                {lot.createdAt
                  ? new Date(lot.createdAt).toLocaleDateString()
                  : "N/A"}
              </span>
            </div>
          </div>

          {/* ── Products Table ──────────────────────────────────────── */}
          <div className="products-section">
            <h3 className="products-title">📋 Products in this Lot</h3>

            {!lot.products || lot.products.length === 0 ? (
              <p className="no-products">No products found in this lot.</p>
            ) : (
              <table className="products-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Product Name</th>
                    <th>Product ID</th>
                    <th>Quantity</th>
                  </tr>
                </thead>
                <tbody>
                  {lot.products.map((item, index) => (
                    <tr key={item.productId?._id?.toString() || index}>
                      <td>{index + 1}</td>
                      <td className="product-name">
                        {/* ✅ Works whether productId is populated or raw ID */}
                        {item.productId?.name ||
                          item.productId?.toString() ||
                          "Unknown Product"}
                      </td>
                      <td className="product-id">
                        {item.productId?._id?.toString() ||
                          item.productId?.toString() ||
                          "N/A"}
                      </td>
                      <td>
                        <span className="quantity-badge">
                          {item.quantity ?? 1}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* ── Blockchain Info (if available) ──────────────────────── */}
          {lot.blockchainHash && (
            <div className="blockchain-section">
              <h3 className="blockchain-title">🔗 Blockchain Info</h3>
              <div className="blockchain-hash">
                <span className="blockchain-label">Hash:</span>
                <code className="blockchain-value">
                  {lot.blockchainHash}
                </code>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}