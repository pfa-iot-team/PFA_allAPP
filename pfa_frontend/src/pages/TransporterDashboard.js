// src/pages/TransporterDashboard.js
import React, { useState, useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../templates/DashboardTransporter.css";
import mockCommands from "./FakeCommands.js";
import { io } from "socket.io-client";
import { getSensorData, getUsers } from "../services/api.js";
import { jwtDecode } from "jwt-decode";

import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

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
    if (lat != null && lng != null) map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

function TransporterDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);
  const [allCommands] = useState(mockCommands);
  const [userCommands, setUserCommands] = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [chatMessages, setChatMessages] = useState([]);
  const [socket, setSocket] = useState(null);
  const [userId, setUserId] = useState(null);

  // ✅ Get userId
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded._id || decoded.id);
    }
  }, []);

  // ✅ Filter commands
  useEffect(() => {
    if (userId) {
      const filtered = allCommands.filter(cmd => cmd.transporterId === userId);
      setUserCommands(filtered);
      setSelectedCommand(filtered[0] || null);
    }
  }, [userId, allCommands]);

  // ✅ Socket + data
  useEffect(() => {
    if (!selectedCommand) return;

    const token = localStorage.getItem("token");

    const fetchInitialData = async () => {
      try {
        const res = await getSensorData(selectedCommand.lotId, token);
        const data = Array.isArray(res.data) ? res.data : [];
        const filtered = data.filter(
          d => d.value?.gps && !isNaN(d.value.gps.lat) && !isNaN(d.value.gps.lng)
        );
        setSensorData(filtered);
      } catch {
        setSensorData([]);
      }
    };
    fetchInitialData();

    // ✅ FIXED SOCKET CONFIG
    const sock = io("http://localhost:5000", {
      auth: { token },
      transports: ["websocket"] // ✅ FIX WARNING
    });

    setSocket(sock);

    // ✅ JOIN ROOM (CRITICAL FIX)
    sock.emit("joinRoom", selectedCommand.transporterId);

    sock.on("sensorUpdate", (newData) => {
      if (newData.lotId === selectedCommand?.lotId && newData.value?.gps) {
        setSensorData(prev => [...prev, newData]);
      }
    });

    sock.on("chatMessage", (msg) => {
      setChatMessages(prev => [...prev, msg]);
    });

    return () => sock.disconnect();
  }, [selectedCommand]);

  // ✅ Users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await getUsers(token);
        setUsers(res.data);
      } catch {}
    };
    fetchUsers();
  }, []);

  const currentUser = users.find(u => u._id === selectedCommand?.transporterId);

  // ✅ SEND MESSAGE FIX
  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;

    if (input.value.trim() && socket) {
      socket.emit("chatMessage", {
        roomId: selectedCommand.transporterId, // ✅ REQUIRED
        message: input.value
      });

      input.value = "";
    }
  };

  // --- Map data ---
  const positions = sensorData.map(d => [Number(d.value.gps.lat), Number(d.value.gps.lng)]);
  const currentPosition = positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  const tempData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: temperature, borderColor: "red" }] };
  const humidityData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: humidity, borderColor: "blue" }] };
  const lightData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: light, borderColor: "green" }] };

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="command-list">
        <h2>Mes Commandes</h2>
        {userCommands.map(cmd => (
          <div
            key={cmd._id}
            className={`command-item ${selectedCommand?._id === cmd._id ? "active" : ""}`}
            onClick={() => {
              setSelectedCommand(cmd);
              setSensorData([]);
              setChatMessages([]); // ✅ reset chat
            }}
          >
            <h3>{cmd.product}</h3>
            <p>{cmd.pharmacy}</p>
            <span className={`status ${cmd.status}`}>{cmd.status}</span>
          </div>
        ))}
      </div>

      {/* CENTER */}
      <div className="command-details">
        <MapContainer center={currentPosition} zoom={12} style={{ height: "400px" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {positions.length > 0 && <Marker position={currentPosition} icon={PinIcon}><Popup>Position actuelle</Popup></Marker>}
          {positions.length > 1 && <Polyline positions={positions} color="blue" />}
          <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
        </MapContainer>

        {selectedCommand && (
          <div className="lots-container">
            <h3>Commande {selectedCommand.lotId}</h3>
            <p><strong>Pharmacie:</strong> {selectedCommand.pharmacy}</p>
            <p><strong>Produit:</strong> {selectedCommand.product}</p>
            <p><strong>Transporteur:</strong> {currentUser?.name}</p>
            <p><strong>Véhicule:</strong> {selectedCommand.vehicle}</p>
            <p><strong>Nombre d'ordres:</strong> {selectedCommand.orders}</p>

            <h4>Surveillance environnementale</h4>
            <div className="charts-cards">
              <div className="sensor-card">
                <h5>TEMPERATURE</h5>
                <Line data={tempData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Dernière valeur: {temperature.slice(-1)[0]}</div>
              </div>
              <div className="sensor-card">
                <h5>HUMIDITY</h5>
                <Line data={humidityData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Dernière valeur: {humidity.slice(-1)[0]}</div>
              </div>
              <div className="sensor-card">
                <h5>LIGHT</h5>
                <Line data={lightData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Dernière valeur: {light.slice(-1)[0]}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* RIGHT CHAT */}
      <div className="chat-panel">
        <h2>Chat Admin</h2>

        <div className="chat-messages">
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`chat-messages ${msg.sender}`}>
              {msg.sender}: {msg.message}
            </div>
          ))}
        </div>

        <form onSubmit={handleSendMessage}>
          <input name="message" placeholder="Écrire..." />
          <button type="submit">Envoyer</button>
        </form>
      </div>
    </div>
  );
}

export default TransporterDashboard;