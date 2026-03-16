import React, { useEffect, useState } from "react";
import "../templates/DashboardPharmacy.css";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { io } from "socket.io-client";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

// Socket.IO
const socket = io("http://localhost:5000");

export default function PharmacyDashboard() {
  const [commands, setCommands] = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [loading, setLoading] = useState(true);

  const defaultPosition = [36.8065, 10.1815]; // Tunis

  // Fetch commands
  useEffect(() => {
    fetch("http://localhost:5000/api/commands")
      .then((res) => res.json())
      .then((data) => {
        setCommands(data);
        setSelectedCommand(data[0] || null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  // Real-time sensor updates
  useEffect(() => {
    socket.on("sensorData", (newData) => {
      setCommands((prev) => {
        const index = prev.findIndex((c) => c._id === newData.lotId);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...newData };
          return updated;
        }
        return [...prev, newData];
      });

      setSelectedCommand((prev) =>
        prev?._id === newData.lotId
          ? {
              ...prev,
              ...newData,
              temperature: [...(prev.temperature || []), newData.value.temperature].slice(-20),
              humidity: [...(prev.humidity || []), newData.value.humidity].slice(-20),
              light: [...(prev.light || []), newData.value.light].slice(-20),
              lat: newData.value.gps.lat,
              lng: newData.value.gps.lng,
            }
          : prev
      );
    });

    return () => socket.off("sensorData");
  }, []);

  const getSensorData = (sensor) => selectedCommand?.[sensor] || [];
  const getLastValue = (sensor) => getSensorData(sensor).slice(-1)[0] ?? "No data";

  if (loading) return <p>Loading dashboard...</p>;
  if (!commands.length) return <p>No commands available</p>;

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="left-panel">
        <h2>Commandes</h2>
        <div className="command-list-scroll">
          {commands.map((cmd) => (
            <div
              key={cmd._id}
              className={`order-card ${cmd.status.replace(" ", "-")} ${
                selectedCommand?._id === cmd._id ? "active" : ""
              }`}
              onClick={() => setSelectedCommand(cmd)}
            >
              <h3>{cmd._id}</h3>
              <p>{cmd.product || "Produit Pharmaceutique"}</p>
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
            <p>
              <strong>Produit:</strong> {selectedCommand.product || "N/A"}
            </p>
            <p>
              <strong>Status:</strong>{" "}
              <span className={`status ${selectedCommand.status.replace(" ", "-")}`}>
                {selectedCommand.status}
              </span>
            </p>
            <p>
              <strong>Transporteur:</strong> {selectedCommand.transporterName || "Unknown"}
            </p>

            {/* MAP */}
            <div className="map-container">
              <MapContainer
                center={[
                  selectedCommand.lat || defaultPosition[0],
                  selectedCommand.lng || defaultPosition[1],
                ]}
                zoom={12}
                className="leaflet-map"
              >
                <TileLayer
                  attribution="© OpenStreetMap contributors"
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {selectedCommand.lat && selectedCommand.lng && (
                  <Marker position={[selectedCommand.lat, selectedCommand.lng]}>
                    <Popup>Transporter Location</Popup>
                  </Marker>
                )}
              </MapContainer>
            </div>

            {/* SENSOR CARDS */}
            <div className="environment-monitoring">
              <h2>Surveillance Environnementale</h2>
              <div className="charts-cards">
                {["temperature", "humidity", "light"].map((sensor) => {
                  const data = getSensorData(sensor);
                  const lastValue = getLastValue(sensor);
                  const colorMap = { temperature: "red", humidity: "blue", light: "orange" };
                  const unitMap = { temperature: "°C", humidity: "%", light: "lux" };
                  const optimalMap = { temperature: "2-8°C", humidity: "45-75%", light: "Max: 200 lux" };
                  const labelMap = { temperature: "Température", humidity: "Humidité", light: "Luminosité" };

                  return (
                    <div key={sensor} className={`sensor-card ${sensor}`}>
                      <h3>{labelMap[sensor]}</h3>
                      <Line
                        data={{
                          labels: data.map((_, i) => i + 1),
                          datasets: [{ data, borderColor: colorMap[sensor], fill: false, tension: 0.3 }],
                        }}
                        options={{
                          responsive: true,
                          plugins: { legend: { display: false } },
                          scales: { x: { display: false }, y: { display: true } },
                        }}
                      />
                      <div className="live-value">
                        <span className="value">
                          {lastValue} {unitMap[sensor]}
                        </span>
                        <span className="optimal">Plage optimale: {optimalMap[sensor]}</span>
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