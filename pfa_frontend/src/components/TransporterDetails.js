import React, { useState, useEffect } from "react";
import ChatPanel from "../components/ChatPanel";
import {
  getSensorData,
  getUsers,
  getLotProducts,
  getGlobalSeuilByLotProducts,
} from "../services/api.js";
import "../templates/Transporters.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import { Line } from "react-chartjs-2";
import { Chart as ChartJS, LineElement, CategoryScale, LinearScale, PointElement } from "chart.js";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Chart.js
ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Leaflet fix
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// 📍 Icon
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

const TransporterDetails = ({ transporter, goBack }) => {
  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [seuils, setSeuils] = useState({ perProduct: {}, global: {} });

  // Get users
  useEffect(() => {
    getUsers()
      .then(res => setUsers(res.data))
      .catch(err => console.error("Error fetching users:", err));
  }, []);

  const currentUser = users.find(u => u._id === transporter?.transporterId);

  // --- Fetch sensor data ---
  useEffect(() => {
    if (!transporter?.lotId) return;
    getSensorData(transporter.lotId)
      .then(res => {
        const filtered = (Array.isArray(res.data) ? res.data : []).filter(
          d => d.value?.gps && !isNaN(d.value.gps.lat) && !isNaN(d.value.gps.lng)
        );
        setSensorData(filtered);
      })
      .catch(err => {
        console.error("Error fetching sensor data:", err);
        setSensorData([]);
      });
  }, [transporter?.lotId]);

  // --- Fetch products ---
  useEffect(() => {
    if (!transporter?.lotproducts) return;
    getLotProducts(transporter.lotproducts)
      .then(list => setProductsList(list))
      .catch(err => console.error("Error fetching products:", err));
  }, [transporter?.lotproducts]);

  // --- Fetch seuils for lotProducts (per-product + global) ---
  useEffect(() => {
    if (!transporter?.lotproducts) return;
    getGlobalSeuilByLotProducts(transporter.lotproducts)
      .then(data => setSeuils(data))
      .catch(err => console.error("Error fetching seuils:", err));
  }, [transporter?.lotproducts]);

  // Map positions
  const positions = sensorData.map(d => [Number(d.value.gps.lat), Number(d.value.gps.lng)]);
  const currentPosition =
    positions.length > 0
      ? positions[positions.length - 1]
      : [transporter.route?.start?.lat || 36.8065, transporter.route?.start?.lng || 10.1815];

  // Chart data
  const labels = sensorData.map(d => new Date(d.createdAt).toLocaleTimeString());
  const temperature = sensorData.map(d => Number(d.value?.temperature) || 0);
  const humidity = sensorData.map(d => Number(d.value?.humidity) || 0);
  const light = sensorData.map(d => Number(d.value?.light) || 0);

  const tempData = { labels, datasets: [{ label: "Température °C", data: temperature, borderColor: "red" }] };
  const humidityData = { labels, datasets: [{ label: "Humidité %", data: humidity, borderColor: "blue" }] };
  const lightData = { labels, datasets: [{ label: "Lumière lux", data: light, borderColor: "green" }] };

  return (
    <div className="transporter-details-page">
      <div className="transporter-main">
        <button onClick={goBack} className="back-btn">Back</button>
        <h2>{currentUser?.name || "Transporteur"}</h2>
        <p>📦 <b>Orders:</b> {transporter.orders}</p>

        <div>
          💊 <b>Products:</b>
          <ul>
            {productsList.map(p => (
              <li key={p.productId}>
                {p.name} (Qty: {p.quantity})
                {seuils.perProduct[p.productId] && (
                  <div className="seuils-values">
                    <small>🌡 Temp: {seuils.perProduct[p.productId].TempLow}°C - {seuils.perProduct[p.productId].TempHigh}°C</small><br/>
                    <small>💧 Hum: {seuils.perProduct[p.productId].HumLow}% - {seuils.perProduct[p.productId].HumHigh}%</small><br/>
                    <small>💡 Light: {seuils.perProduct[p.productId].LightLow} - {seuils.perProduct[p.productId].LightHigh}</small>
                  </div>
                )}
              </li>
            ))}
          </ul>
          {/* Global thresholds */}
          {seuils.global && (
            <div className="global-seuils">
              <b>Global thresholds for this lot:</b><br/>
              🌡 Temp: {seuils.global.TempLow}°C - {seuils.global.TempHigh}°C<br/>
              💧 Hum: {seuils.global.HumLow}% - {seuils.global.HumHigh}%<br/>
              💡 Light: {seuils.global.LightLow} - {seuils.global.LightHigh}
            </div>
          )}
        </div>

        <p>🏥 <b>Pharmacy:</b> {transporter.pharmacy}</p>
        <p>
          <b>📊 Status:</b>
          {transporter.status === "En cours" && " 🚚 En cours"}
          {transporter.status === "livré" && " ✅ Livré"}
          {transporter.status === "anomalie" && " ⚠️ Anomalie"}
        </p>

        {/* Map */}
        <h3>Real-time position</h3>
        <MapContainer center={currentPosition} zoom={10} style={{ height: "300px", width: "100%" }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {positions.length > 0 && <Marker position={currentPosition} icon={PinIcon}><Popup>Current position</Popup></Marker>}
          {positions.length > 1 && <Polyline positions={positions} color="blue" />}
          <RecenterMap lat={currentPosition[0]} lng={currentPosition[1]} />
        </MapContainer>

        {/* Charts */}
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

      {/* Chat Panel */}
      <ChatPanel transporterId={transporter.transporterId} />
    </div>
  );
};

export default TransporterDetails;