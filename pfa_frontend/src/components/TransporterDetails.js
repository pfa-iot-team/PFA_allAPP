// src/pages/TransporterDetails.js
import React, { useState, useEffect } from "react";
import { getSensorData } from "../services/api.js";
import "../templates/Transporters.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, LineElement, CategoryScale, LinearScale, PointElement } from "chart.js";
import L from "leaflet";
import { io } from "socket.io-client";
import "leaflet/dist/leaflet.css";

// Register chart.js components
ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix Leaflet default icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Custom DivIcon with 📍
const PinIcon = new L.DivIcon({
  html: "📍",
  className: "custom-pin",
  iconSize: [30, 30],
  iconAnchor: [15, 30],
});

// Recenter map dynamically when position changes
function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (lat != null && lng != null) {
      map.setView([lat, lng]);
    }
  }, [lat, lng, map]);
  return null;
}

const TransporterDetails = ({ transporter, goBack }) => {
  const [sensorData, setSensorData] = useState([]);

  useEffect(() => {
    if (!transporter?.lotId) return;

    // --- Fetch initial data ---
    const fetchData = async () => {
      try {
        const res = await getSensorData(transporter.lotId);
        const filtered = (Array.isArray(res.data) ? res.data : []).filter(
          d => d.value?.gps && !isNaN(d.value.gps.lat) && !isNaN(d.value.gps.lng)
        );
        setSensorData(filtered);
      } catch (err) {
        console.error("Error fetching sensor data:", err);
        setSensorData([]);
      }
    };
    fetchData();

    // --- Socket.io live updates ---
    const socket = io("http://localhost:5000"); // replace with your backend URL
    socket.on("sensorUpdate", (newData) => {
      if (newData.lotId === transporter.lotId && newData.value?.gps) {
        setSensorData(prev => [...prev, newData]);
      }
    });

    return () => socket.disconnect();
  }, [transporter?.lotId]);

  // --- Chart and map data ---
  const labels = sensorData.map(d => new Date(d.createdAt).toLocaleTimeString());
  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  const tempData = { labels, datasets: [{ label: "Température °C", data: temperature, borderColor: "red", fill: false, tension: 0.3 }] };
  const humidityData = { labels, datasets: [{ label: "Humidité %", data: humidity, borderColor: "blue", fill: false, tension: 0.3 }] };
  const lightData = { labels, datasets: [{ label: "Lumière lux", data: light, borderColor: "green", fill: false, tension: 0.3 }] };

  const positions = sensorData.map(d => [Number(d.value.gps.lat), Number(d.value.gps.lng)]);
  const currentPosition = positions.length > 0 ? positions[positions.length - 1] : [36.8065, 10.1815];

  return (
    <div className="transporter-details">
      <button onClick={goBack} className="back-btn">← Retour</button>

      <h2>{transporter.transporter}</h2>
      <p>{transporter.vehicle}</p>
      <p>Route: {transporter.route}</p>
      <p>Commandes: {transporter.orders}</p>
      <p>Produit: {transporter.product}</p>
      <p>Pharmacie: {transporter.pharmacy}</p>
      <p>Status: {transporter.status}</p>

      <h3>Position en temps réel</h3>
      <MapContainer
        center={currentPosition}
        zoom={10}
        style={{ height: "300px", width: "100%", marginBottom: "20px" }}
        key={currentPosition.join(",")}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {positions.length > 0 && <Marker position={currentPosition} icon={PinIcon}><Popup>Position actuelle du transporteur</Popup></Marker>}
        {positions.length > 1 && <Polyline positions={positions} color="blue" />}
        <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
      </MapContainer>

      <h3>Température en temps réel</h3>
      <Line data={tempData} options={{ responsive: true, plugins: { legend: { display: false } } }} />

      <h3>Humidité en temps réel</h3>
      <Line data={humidityData} options={{ responsive: true, plugins: { legend: { display: false } } }} />

      <h3>Luminosité en temps réel</h3>
      <Line data={lightData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
    </div>
  );
};

export default TransporterDetails;