// src/pages/PharmacyDashboard.js
import React, { useEffect, useState, useMemo, useRef } from "react";
import "../templates/DashboardPharmacy.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Line } from "react-chartjs-2";
import { io } from "socket.io-client";
import { getSensorData } from "../services/api.js";
import mockCommands from "./FakeCommands.js";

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
    if (lat != null && lng != null) {
      map.setView([lat, lng]);
    }
  }, [lat, lng, map]);
  return null;
}

export default function PharmacyDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);
  const [commands] = useState(mockCommands);
  const [selectedCommand, setSelectedCommand] = useState(mockCommands[0]);
  const [sensorData, setSensorData] = useState([]);
  const [chatMessages, setChatMessages] = useState([
    { sender: "admin", message: "Bonjour, votre prochaine livraison est prête." },
  ]);

  // Persistent socket ref
  const socketRef = useRef(null);

  // Fetch initial sensor data and setup socket
  useEffect(() => {
    if (!selectedCommand?.lotId) return;

    // Fetch initial data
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

    // Setup socket once
    if (!socketRef.current) {
      socketRef.current = io("http://localhost:5000"); // your backend URL
    }
    const socket = socketRef.current;

    socket.emit("joinCommandRoom", selectedCommand.lotId);

    socket.on("sensorUpdate", (newData) => {
      if (newData.lotId === selectedCommand.lotId && newData.value?.gps) {
        setSensorData(prev => [...prev, newData]);
      }
    });

    socket.on("chatMessage", (msg) => {
      if (msg.lotId === selectedCommand.lotId) {
        setChatMessages(prev => [...prev, msg]);
      }
    });

    return () => {
      socket.emit("leaveCommandRoom", selectedCommand.lotId);
      // Do not disconnect socket here — keep it alive for next command
    };
  }, [selectedCommand]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;
    if (input.value.trim()) {
      socketRef.current.emit("sendChatMessage", {
        lotId: selectedCommand.lotId,
        sender: "pharmacy",
        message: input.value,
      });
      setChatMessages(prev => [...prev, { sender: "pharmacy", message: input.value }]);
      input.value = "";
    }
  };

  const positions = sensorData.map(d => [Number(d.value.gps.lat), Number(d.value.gps.lng)]);
  const currentPosition = positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="left-panel">
        <h2>Commandes</h2>
        <div className="command-list-scroll">
          {commands.map(cmd => (
            <div
              key={cmd._id}
              className={`order-card ${cmd.status.replace(" ", "-")} ${selectedCommand?._id === cmd._id ? "active" : ""}`}
              onClick={() => setSelectedCommand(cmd)}
            >
              <h3>{cmd.product}:</h3>
              <p><small>{cmd.pharmacy}</small></p>
              <span className={`status ${cmd.status.replace(" ", "-")}`}>{cmd.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* CENTER PANEL */}
      <div className="center-panel full-width">
        {selectedCommand && (
          <>
            <h2>Commande #{selectedCommand._id}</h2>
            <p><strong>Produit:</strong> {selectedCommand.product}</p>
            <p><strong>Status:</strong> <span className={`status ${selectedCommand.status.replace(" ", "-")}`}>{selectedCommand.status}</span></p>
            <p><strong>Transporteur:</strong> {selectedCommand.transporter}</p>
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
                {positions.length > 1 && <Polyline positions={positions} color="blue" />}
                <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
              </MapContainer>
            </div>

            <div className="environment-monitoring">
              <h2>Surveillance Environnementale</h2>
              <div className="charts-cards">
                {["temperature","humidity","light"].map(sensor => {
                  const data = sensor === "temperature" ? temperature : sensor === "humidity" ? humidity : light;
                  const lastValue = data.slice(-1)[0] ?? "No data";
                  const colorMap = { temperature: "red", humidity: "blue", light: "green" };
                  const labelMap = { temperature: "Température", humidity: "Humidité", light: "Luminosité" };
                  const unitMap = { temperature: "°C", humidity: "%", light: "lux" };

                  return (
                    <div key={sensor} className={`sensor-card ${sensor}`}>
                      <h3>{labelMap[sensor]}</h3>
                      <Line
                        data={{ labels: data.map((_,i)=>i+1), datasets:[{data,borderColor: colorMap[sensor],fill:false,tension:0.3}] }}
                        options={{ responsive:true, plugins:{legend:{display:false}} }}
                      />
                      <div className="live-value">Dernière valeur: {lastValue} {unitMap[sensor]}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* RIGHT PANEL */}
      <div className="chat-panel">
        <h2>Chat Admin</h2>
        <div className="chat-messages">
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.sender}`}>{msg.message}</div>
          ))}
        </div>
        <form className="chat-input" onSubmit={handleSendMessage}>
          <input name="message" placeholder="Écrire un message..." />
          <button type="submit">Envoyer</button>
        </form>
      </div>
    </div>
  );
}