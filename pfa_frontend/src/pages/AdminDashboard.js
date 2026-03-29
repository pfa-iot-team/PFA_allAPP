// src/pages/AdminDashboard.js
import React, { useState, useEffect } from "react";

import TransportersPage from "../components/TransportersPage";
import ProductsPage from "../components/ProductsPage";
import AlertPanel from "../components/AlertPanel.js";
import "../templates/AdminDashboard.css";
import { io } from "socket.io-client";
import { getAllSensorData } from "../services/api.js"; // make sure you have an endpoint to fetch all sensor data

const AdminDashboard = () => {
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState([]);

  // Fetch existing sensor data on mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getAllSensorData(); // your API should return array of sensor data
        setData(Array.isArray(res.data) ? res.data : []);
      } catch (err) {
        console.error("Failed to fetch sensor data:", err);
        setData([]);
      }
    };
    fetchData();
  }, []);

  // Socket.io live updates
  useEffect(() => {
    const socket = io("http://localhost:5000"); // replace with your backend URL
    socket.on("sensorUpdate", (newData) => {
      setData((prevData) => [...prevData, newData]);
    });
    return () => socket.disconnect();
  }, []);

  /* -------- Dashboard Statistics -------- */
  const totalRecords = data.length;

  const avgTemperature =
    totalRecords > 0
      ? (data.reduce((sum, d) => sum + (d.value?.temperature || 0), 0) / totalRecords).toFixed(1)
      : 0;

  const avgHumidity =
    totalRecords > 0
      ? (data.reduce((sum, d) => sum + (d.value?.humidity || 0), 0) / totalRecords).toFixed(1)
      : 0;

  const avgLight =
    totalRecords > 0
      ? (data.reduce((sum, d) => sum + (d.value?.light || 0), 0) / totalRecords).toFixed(1)
      : 0;

  return (
    <div className="dashboard-container">
      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>PharmaTrack</h2>
        </div>

        <nav className="sidebar-menu">
          <div className={`menu-item ${page === "dashboard" ? "active" : ""}`} onClick={() => setPage("dashboard")}>
            Dashboard
          </div>
          <div className={`menu-item ${page === "transporters" ? "active" : ""}`} onClick={() => setPage("transporters")}>
            Transporteurs
          </div>
          <div className={`menu-item ${page === "products" ? "active" : ""}`} onClick={() => setPage("products")}>
            Produits
          </div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="content">
        {/* DASHBOARD PAGE */}
        {page === "dashboard" && (
          <>
            <section className="welcome">
              <h1>Bienvenue sur PharmaTrack</h1>
              <p>Système de suivi des produits pharmaceutiques en temps réel</p>
            </section>
            <AlertPanel />
            {/* STATS */}
            <div className="stats-grid">
              <div className="stat-card">
                <h2>{totalRecords}</h2>
                <p>Sensor Records</p>
              </div>
              <div className="stat-card">
                <h2>{avgTemperature}°C</h2>
                <p>Température Moyenne</p>
              </div>
              <div className="stat-card">
                <h2>{avgHumidity}%</h2>
                <p>Humidité Moyenne</p>
              </div>
              <div className="stat-card">
                <h2>{avgLight}</h2>
                <p>Luminosité Moyenne</p>
              </div>
            </div>

            {/* SENSOR RECORDS */}
            <div className="records">
              <h2>Sensor Records</h2>
              {totalRecords === 0 && <p>No sensor data available</p>}

              {data.map((item) => (
                <div key={item._id} className="sensor-card">
                  <p><strong>Sensor:</strong> {item.sensor || "Unknown"}</p>
                  <p>Temperature: {item.value?.temperature ?? "N/A"} °C</p>
                  <p>Humidity: {item.value?.humidity ?? "N/A"} %</p>
                  <p>Light: {item.value?.light ?? "N/A"}</p>
                  <p>Time: {item.createdAt ? new Date(item.createdAt).toLocaleString() : "Unknown"}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {/* TRANSPORTERS PAGE */}
        {page === "transporters" && <TransportersPage />}

        {/* PRODUCTS PAGE */}
        {page === "products" && <ProductsPage />}
      </main>

      {/* CHAT PANEL */}
      
    </div>
  );
};

export default AdminDashboard;