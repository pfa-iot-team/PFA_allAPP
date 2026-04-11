// src/pages/Dashboard.js
import React, { useEffect, useState } from "react";
import { jwtDecode } from "jwt-decode";
import { getSocket, disconnectSocket } from "../services/socket";
import api from "../services/api";

import AdminDashboard from "./AdminDashboard";
import PharmacyDashboard from "./PharmacyDashboard";
import TransporterDashboard from "./TransporterDashboard";

const Dashboard = () => {
  const [data, setData] = useState([]);
  const [role, setRole] = useState(null);

  // ─── Decode Role ──────────────────────────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const decoded = jwtDecode(token);
      console.log("Decoded role:", decoded.role);
      setRole(decoded.role);
    } catch (err) {
      console.error("Invalid token:", err);
    }
  }, []);

  // ─── Fetch + Socket ───────────────────────────────────────────────
  useEffect(() => {
    // Fetch historical data
    api
      .get("/sensorDatas")
      .then((res) => setData(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error("API error:", err));

    // ✅ Get singleton socket - won't create duplicates
    const socket = getSocket();
    if (!socket) return;

    const handleSensorData = (newData) => {
      setData((prev) => {
        if (
          newData._id &&
          prev.some((d) => d._id?.toString() === newData._id?.toString())
        ) {
          return prev;
        }
        return [newData, ...prev];
      });
    };

    socket.on("sensorData", handleSensorData);

    // ✅ Only remove THIS listener, not the whole socket
    return () => {
      socket.off("sensorData", handleSensorData);
    };
  }, []);

  // ─── Disconnect on App Exit (put in App.js or index.js instead) ───
  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);

  if (!role) return <p>Loading...</p>;

  switch (role) {
    case "ADMIN":
      return <AdminDashboard data={data} />;
    case "PHARMACY":
      return <PharmacyDashboard data={data} />;
    case "TRANSPORTER":
      return <TransporterDashboard data={data} />;
    default:
      return <p>Unauthorized</p>;
  }
};

export default Dashboard;