import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { jwtDecode } from "jwt-decode";

import AdminDashboard from "./AdminDashboard";
import PharmacyDashboard from "./PharmacyDashboard";
import TransporterDashboard from "./TransporterDashboard";

const socket = io("http://localhost:5000", {
  auth: { token: localStorage.getItem("token") }
});

const Dashboard = () => {
  const [data, setData] = useState([]);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      const decoded = jwtDecode(token);
      console.log("Decoded role:", decoded.role);
      setRole(decoded.role);
    }

    // Get existing data
    api.get("/sensorDatas")
      .then(res => setData(res.data))
      .catch(err => console.error(err));

    // Live updates
    socket.on("sensorData", newData => {
      setData(prev => [newData, ...prev]);
    });

    return () => socket.off("sensorData");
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