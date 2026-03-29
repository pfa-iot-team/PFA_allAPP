// src/pages/PharmacyDashboard.js
import React, { useEffect, useState, useMemo, useRef } from "react";
import "../templates/DashboardPharmacy.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Line } from "react-chartjs-2";
import { io } from "socket.io-client";
import { getSensorData, getUsers } from "../services/api.js"; // ✅ ADDED getUsers
import mockCommands from "./FakeCommands.js";
import { jwtDecode } from "jwt-decode";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix leaflet icons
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

export default function PharmacyDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);

  // ✅ JWT decode
  const token = localStorage.getItem("token");
  let pharmacyId = null;

  if (token) {
    try {
      const decoded = jwtDecode(token);
      pharmacyId = decoded.id || decoded._id;
    } catch (err) {
      console.error("Invalid token");
    }
  }

  // ✅ Filter commands by pharmacy
  const [commands] = useState(
    mockCommands.filter(cmd => cmd.pharmacyId === pharmacyId)
  );

  // ✅ Prevent crash if empty
  const [selectedCommand, setSelectedCommand] = useState(
    commands.length > 0 ? commands[0] : null
  );

  const [sensorData, setSensorData] = useState([]);

  // ✅ ADDED: users state
  const [users, setUsers] = useState([]);

  // Persistent socket ref
  const socketRef = useRef(null);

  // ✅ ADDED: fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data);
      } catch (err) {
        console.error("Error fetching users:", err);
      }
    };

    fetchUsers();
  }, []);

  // Fetch initial sensor data and setup socket
  useEffect(() => {
    if (!selectedCommand?.lotId) return;

    const fetchData = async () => {
      try {
        const res = await getSensorData(selectedCommand.lotId);
        const data = Array.isArray(res.data) ? res.data : [];

        const filtered = data.filter(
          d => d.value?.gps && !isNaN(d.value.gps.lat) && !isNaN(d.value.gps.lng)
        );

        setSensorData(filtered);
      } catch (err) {
        console.error("Failed to fetch sensor data:", err);
        setSensorData([]);
      }
    };

    fetchData();

    // ✅ Secure socket with JWT
    if (!socketRef.current) {
      socketRef.current = io("http://localhost:5000", {
        auth: {
          token: localStorage.getItem("token"),
        },
      });
    }

    const socket = socketRef.current;

    socket.emit("joinCommandRoom", selectedCommand.lotId);

    socket.on("sensorUpdate", (newData) => {
      if (
        newData.lotId === selectedCommand.lotId &&
        newData.value?.gps
      ) {
        setSensorData(prev => [...prev, newData]);
      }
    });

    return () => {
      socket.emit("leaveCommandRoom", selectedCommand.lotId);
    };
  }, [selectedCommand]);

  const positions = sensorData.map(d => [
    Number(d.value.gps.lat),
    Number(d.value.gps.lng),
  ]);

  const currentPosition =
    positions.length > 0
      ? positions[positions.length - 1]
      : defaultPosition;

  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  // ✅ ADDED: find transporter for selected command
  const transporter = users.find(
    (u) => u._id === selectedCommand?.transporterId
  );

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="left-panel">
        <h2>Commandes</h2>

        {commands.length === 0 ? (
          <p>Aucune commande assignée</p>
        ) : (
          <div className="command-list-scroll">
            {commands.map(cmd => {
              // ✅ ADDED: find transporter per command
              const transporterItem = users.find(
                (u) => u._id === cmd.transporterId
              );

              return (
                <div
                  key={cmd._id}
                  className={`order-card ${cmd.status.replace(" ", "-")} ${
                    selectedCommand?._id === cmd._id ? "active" : ""
                  }`}
                  onClick={() => setSelectedCommand(cmd)}
                >
                  <h3>{cmd.product}:</h3>
                  <p><small>{cmd.pharmacy}</small></p>

                  {/* ✅ ADDED transporter name */}
                  <p>
                    <small>
                      {transporterItem?.name || "Transporteur"}
                    </small>
                  </p>

                  <span className={`status ${cmd.status.replace(" ", "-")}`}>
                    {cmd.status}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CENTER PANEL */}
      <div className="center-panel full-width">
        {!selectedCommand ? (
          <p>Aucune donnée disponible</p>
        ) : (
          <>
            <h2>Commande #{selectedCommand._id}</h2>
            <p><strong>Produit:</strong> {selectedCommand.product}</p>
            <p><strong>Status:</strong> <span className={`status ${selectedCommand.status.replace(" ", "-")}`}>{selectedCommand.status}</span></p>

            {/* ✅ FIXED transporter display */}
            <p>
              <strong>Transporteur:</strong>{" "}
              {transporter?.name || "Transporteur inconnu"}
            </p>

            <p><strong>Véhicule:</strong> {selectedCommand.vehicle}</p>
            <p><strong>Nombre d'ordres:</strong> {selectedCommand.orders}</p>

            <div className="map-container">
              <MapContainer center={currentPosition} zoom={12} style={{ height: "400px", width: "100%" }}>
                <TileLayer
                  attribution="© OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />

                {positions.length > 0 && (
                  <Marker position={currentPosition} icon={PinIcon}>
                    <Popup>Position actuelle</Popup>
                  </Marker>
                )}

                {positions.length > 1 && (
                  <Polyline positions={positions} color="blue" />
                )}

                <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
              </MapContainer>
            </div>

            <div className="environment-monitoring">
              <h2>Surveillance Environnementale</h2>

              <div className="charts-cards">
                {["temperature", "humidity", "light"].map(sensor => {
                  const data =
                    sensor === "temperature"
                      ? temperature
                      : sensor === "humidity"
                      ? humidity
                      : light;

                  const lastValue = data.slice(-1)[0] ?? "No data";

                  const colorMap = {
                    temperature: "red",
                    humidity: "blue",
                    light: "green",
                  };

                  const labelMap = {
                    temperature: "Température",
                    humidity: "Humidité",
                    light: "Luminosité",
                  };

                  const unitMap = {
                    temperature: "°C",
                    humidity: "%",
                    light: "lux",
                  };

                  return (
                    <div key={sensor} className={`sensor-card ${sensor}`}>
                      <h3>{labelMap[sensor]}</h3>

                      <Line
                        data={{
                          labels: data.map((_, i) => i + 1),
                          datasets: [
                            {
                              data,
                              borderColor: colorMap[sensor],
                              fill: false,
                              tension: 0.3,
                            },
                          ],
                        }}
                        options={{
                          responsive: true,
                          plugins: { legend: { display: false } },
                        }}
                      />

                      <div className="live-value">
                        Dernière valeur: {lastValue} {unitMap[sensor]}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}