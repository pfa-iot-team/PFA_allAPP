// src/components/StatusBadge.jsx
import React from "react";
import "../templates/StatusBadge.css";

export function StatusBadge({ status }) {
  const config = {
    pending: {
      icon: "⏳",
      label: "Pending",
      className: "status-pending",
    },
    "In progress": {
      icon: "🚚",
      label: "In Progress",
      className: "status-in-progress",
    },
    delivered: {
      icon: "✅",
      label: "Delivered",
      className: "status-delivered",
    },
    anomaly: {
      icon: "⚠️",
      label: "Anomaly",
      className: "status-anomaly",
    },
  };
  const cfg = config[status] || config["pending"];
  return (
    <span className={`status-badge ${cfg.className}`}>
      {cfg.icon} {cfg.label}
    </span>
  );
}

export function AnomalyWarning() {
  return (
    <div className="anomaly-warning">
      <span className="anomaly-icon">🚨</span>
      <span className="anomaly-text">Unresolved Alert Detected</span>
    </div>
  );
}