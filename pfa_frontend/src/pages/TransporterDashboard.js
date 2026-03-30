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
import {jwtDecode} from "jwt-decode";
import api from "../services/api.js"; // ✅ Use axios instance with token

import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Leaflet default icon fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Custom pin
const PinIcon = new L.DivIcon({
  html: "📍",
  className: "custom-pin",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Recenter map
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) map.setView([lat, lng]);
  }, [lat, lng, map]);
  return null;
}

// --- Fetch lot products ---
const getLotProducts = async (lotId) => {
  if (!lotId) return [];
  try {
    const res = await api.get(`/lots/${lotId}`);
    const productsList = await Promise.all(
      (res.data.products || []).map(async (p) => {
        try {
          // Check if product is populated or fetch separately
          if (p.productId?.name) {
            return { productId: p.productId._id, name: p.productId.name, quantity: p.quantity };
          } else {
            const prodRes = await api.get(`/products/${p.productId}`);
            return { productId: p.productId, name: prodRes.data.name, quantity: p.quantity };
          }
        } catch {
          return { productId: p.productId, name: "Unknown", quantity: p.quantity };
        }
      })
    );
    return productsList;
  } catch (err) {
    console.error("Error fetching lot products:", err);
    return [];
  }
};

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
  const [productsList, setProductsList] = useState([]);

  // Get userId from token
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      const decoded = jwtDecode(token);
      setUserId(decoded._id || decoded.id);
    }
  }, []);

  // Filter commands for this user
  useEffect(() => {
    if (userId) {
      const filtered = allCommands.filter(cmd => cmd.transporterId === userId);
      setUserCommands(filtered);
      setSelectedCommand(filtered[0] || null);
    }
  }, [userId, allCommands]);

  // Fetch sensor data + setup socket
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

    const sock = io("http://localhost:5000", {
      auth: { token },
      transports: ["websocket"]
    });
    setSocket(sock);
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

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await getUsers();
        setUsers(res.data);
      } catch {}
    };
    fetchUsers();
  }, []);

  // Fetch lot products for selected command
  useEffect(() => {
    if (!selectedCommand?.lotproducts) return;
    const fetchProducts = async () => {
      const list = await getLotProducts(selectedCommand.lotproducts);
      setProductsList(list);
    };
    fetchProducts();
  }, [selectedCommand]);

  const currentUser = users.find(u => u._id === selectedCommand?.transporterId);

  // Map positions
  const positions = sensorData.map(d => [Number(d.value.gps.lat), Number(d.value.gps.lng)]);
  const currentPosition = positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  // Charts
  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  const tempData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: temperature, borderColor: "red" }] };
  const humidityData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: humidity, borderColor: "blue" }] };
  const lightData = { labels: positions.map((_, i) => i + 1), datasets: [{ data: light, borderColor: "green" }] };

  // Send chat
  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;
    if (input.value.trim() && socket) {
      socket.emit("chatMessage", {
        roomId: selectedCommand.transporterId,
        message: input.value
      });
      input.value = "";
    }
  };

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="command-list">
        <h2>My Orders</h2>
        {userCommands.map(cmd => (
          <div
            key={cmd._id}
            className={`command-item ${selectedCommand?._id === cmd._id ? "active" : ""}`}
            onClick={() => {
              setSelectedCommand(cmd);
              setSensorData([]);
              setChatMessages([]);
            }}
          >
            <h3>Order {cmd.lotId}</h3>
            <p>Pharmacy: {cmd.pharmacy}</p>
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
            <h3>Order {selectedCommand.lotId}</h3>
            <p><strong>Pharmacy:</strong> {selectedCommand.pharmacy}</p>
            <p><strong>Transporter:</strong> {currentUser?.name}</p>
            <p><strong>Vehicle:</strong> {selectedCommand.vehicle}</p>
            <p><strong>Number of orders:</strong> {selectedCommand.orders}</p>

            <div>
              <strong>Products:</strong>
              <ul>
                {productsList.map(p => (
                  <li key={p.productId}>{p.name} (Qty: {p.quantity})</li>
                ))}
              </ul>
            </div>

            <h4>Environmental Monitoring</h4>
            <div className="charts-cards">
              <div className="sensor-card">
                <h5>TEMPERATURE</h5>
                <Line data={tempData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Last value: {temperature.slice(-1)[0]}</div>
              </div>
              <div className="sensor-card">
                <h5>HUMIDITY</h5>
                <Line data={humidityData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Last value: {humidity.slice(-1)[0]}</div>
              </div>
              <div className="sensor-card">
                <h5>LIGHT</h5>
                <Line data={lightData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                <div className="live-value">Last value: {light.slice(-1)[0]}</div>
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
            <div key={idx} className={`chat-message ${msg.sender}`}>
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