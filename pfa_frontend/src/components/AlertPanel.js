// components/AlertsPanel.js
import React, { useEffect, useState } from "react";
import api from "../services/api.js";
import { io } from "socket.io-client";
import "../templates/AlertPanel.css";
export default function AlertsPanel({ lotId }) {
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const res = await api.get("/alerts");
        setAlerts(res.data.filter(a => a.lot === lotId && a.status === "OPEN"));
      } catch (err) {
        console.error(err);
      }
    };
    fetchAlerts();

    const socket = io("http://localhost:5000");
    socket.on("newAlert", alert => {
      if (alert.lot === lotId && alert.status === "OPEN") {
        setAlerts(prev => [alert, ...prev]);
      }
    });

    return () => socket.disconnect();
  }, [lotId]);

  const closeAlert = async (id) => {
    try {
      await api.put(`/alerts/${id}`, { status: "RESOLVED" });
      setAlerts(prev => prev.filter(a => a._id !== id));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="alerts-panel">
      {alerts.map(alert => (
        <div key={alert._id} className="alert-card">
          <strong>{alert.type}</strong>
          <button onClick={() => closeAlert(alert._id)}>Close</button>
        </div>
      ))}
    </div>
  );
}