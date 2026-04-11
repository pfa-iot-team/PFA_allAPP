// components/AlertPanel.js
import React, { useEffect, useState, useCallback } from "react";
import api from "../services/api.js";
import { getSocket } from "../services/socket.js";
import CommandDetail from "./CommandDetail.js"; // ✅ Inline component
import "../templates/AlertPanel.css";

export default function AlertsPanel() {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedAlert, setSelectedAlert] = useState(null); // ✅ Like setSelected in TransportersPage

  // ─── Fetch Open Alerts ────────────────────────────────────────────
  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get("/alerts");
        setAlerts(res.data.filter((a) => a.status === "OPEN"));
      } catch (err) {
        console.error("Failed to fetch alerts:", err);
        setError("Failed to load alerts.");
      } finally {
        setLoading(false);
      }
    };
    fetchAlerts();
  }, []);

  // ─── Socket Live Updates ──────────────────────────────────────────
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleNewAlert = (alert) => {
      if (alert.status === "OPEN") {
        setAlerts((prev) => {
          if (prev.some((a) => a._id?.toString() === alert._id?.toString())) {
            return prev;
          }
          return [alert, ...prev];
        });
      }
    };

    const handleAlertResolved = (resolvedAlert) => {
      setAlerts((prev) =>
        prev.filter((a) => a._id?.toString() !== resolvedAlert._id?.toString())
      );
      // ✅ Close detail view if the resolved alert was selected
      setSelectedAlert((prev) =>
        prev?._id?.toString() === resolvedAlert._id?.toString() ? null : prev
      );
    };

    socket.on("newAlert", handleNewAlert);
    socket.on("alertResolved", handleAlertResolved);

    return () => {
      socket.off("newAlert", handleNewAlert);
      socket.off("alertResolved", handleAlertResolved);
    };
  }, []);

  // ─── If an alert is selected → show its command inline ───────────
  // ✅ Same pattern as TransportersPage → TransporterDetails
  if (selectedAlert) {
    return (
      <CommandDetail
        alert={selectedAlert}
        goBack={() => setSelectedAlert(null)} // ✅ Back button resets
      />
    );
  }

  // ─── Render Alert List ────────────────────────────────────────────
  if (loading) return <div className="alerts-panel"><p className="alerts-loading">Loading alerts...</p></div>;
  if (error)   return <div className="alerts-panel"><p className="alerts-error">{error}</p></div>;

  return (
    <div className="alerts-panel">

      {/* Header */}
      <div className="alerts-header">
        <h3 className="alerts-title">🚨 Active Alerts</h3>
        {alerts.length > 0 && (
          <span className="alerts-badge">{alerts.length}</span>
        )}
      </div>

      {/* Empty */}
      {alerts.length === 0 ? (
        <p className="no-alerts">✅ No active alerts</p>
      ) : (
        <div className="alerts-list">
          {alerts.map((alert) => (
            <div
              key={alert._id?.toString()}
              className={`alert-card alert-${alert.severity?.toLowerCase() || "default"}`}
            >
              {/* Left: Info */}
              <div className="alert-info">
                <strong className="alert-type">{alert.type}</strong>

                {alert.message && (
                  <p className="alert-message">{alert.message}</p>
                )}

                <div className="alert-meta">
                  {alert.value !== undefined && (
                    <span className="alert-value">
                      Value: <b>{alert.value}</b>
                    </span>
                  )}
                  {alert.createdAt && (
                    <span className="alert-time">
                      🕐 {new Date(alert.createdAt).toLocaleString()}
                    </span>
                  )}
                  {alert.lot && (
                    <span className="alert-lot">
                      📦 Lot: <b>{alert.lot?.name || alert.lot?.toString()}</b>
                    </span>
                  )}
                </div>
              </div>

              {/* Right: Details Button */}
              {/* ✅ Same as "View Details" button in TransportersPage */}
              <button
                className="alert-details-btn"
                onClick={() => setSelectedAlert(alert)}
              >
                <span>📋</span>
                Details
                <span>→</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}