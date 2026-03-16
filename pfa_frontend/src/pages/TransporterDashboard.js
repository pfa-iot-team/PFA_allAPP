import React, { useState, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import { Line } from "react-chartjs-2";
import "leaflet/dist/leaflet.css";
import "../templates/DashboardTransporter.css";
import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Fix Leaflet marker icons in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

function TransporterDashboard() {
  const defaultPosition = [36.8065, 10.1815]; // Tunis
  const [commands, setCommands] = useState([]);
  const [selectedCommand, setSelectedCommand] = useState(null);
  const [chatMessages, setChatMessages] = useState([
    { sender: "admin", message: "Bonjour, votre prochaine livraison est prête." },
    { sender: "transporter", message: "Parfait, je suis en route." },
  ]);

  // Générer des données de capteurs fixes pour chaque commande
  const generateSensorData = () => ({
    temperature: Array.from({ length: 20 }, () => (Math.random() * 6 + 2).toFixed(1)),
    humidity: Array.from({ length: 20 }, () => (Math.random() * 30 + 45).toFixed(0)),
    light: Array.from({ length: 20 }, () => Math.floor(Math.random() * 200)),
  });

  // Mock commandes avec données capteurs
  useEffect(() => {
    const mockCommands = [
      {
        _id: "001",
        product: "Paracetamol",
        status: "normale",
        lat: 36.807,
        lng: 10.1815,
        pharmacy: "Pharmacie X",
        lots: [
          { type: "Boite", quantity: 10, lot: "A123", expiry: "2024-12-31" },
          { type: "Flacon", quantity: 5, lot: "B456", expiry: "2025-06-30" },
        ],
        sensors: generateSensorData(),
      },
      {
        _id: "002",
        product: "Ibuprofen",
        status: "anomalie",
        lat: 36.81,
        lng: 10.19,
        pharmacy: "Pharmacie Y",
        lots: [{ type: "Boite", quantity: 20, lot: "C789", expiry: "2025-03-15" }],
        sensors: generateSensorData(),
      },
      {
        _id: "003",
        product: "Aspirine",
        status: "livré",
        lat: 36.805,
        lng: 10.17,
        pharmacy: "Pharmacie Z",
        lots: [{ type: "Boite", quantity: 15, lot: "D012", expiry: "2024-08-20" }],
        sensors: generateSensorData(),
      },
    ];
    setCommands(mockCommands);
    setSelectedCommand(mockCommands[0]);
  }, []);

  const handleSendMessage = (e) => {
    e.preventDefault();
    const input = e.target.elements.message;
    if (input.value.trim()) {
      setChatMessages([...chatMessages, { sender: "transporter", message: input.value }]);
      input.value = "";
    }
  };

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="command-list">
        <h2>Commandes</h2>
        {commands.map((cmd) => (
          <div
            key={cmd._id}
            className={`command-item ${selectedCommand?._id === cmd._id ? "active" : ""}`}
            onClick={() => setSelectedCommand(cmd)}
          >
            <h3>{cmd.product}</h3>
            <p>{cmd.pharmacy}</p>
            <span
              className={`status ${
                cmd.status === "anomalie" ? "anomalie" : cmd.status === "normale" ? "normale" : "livré"
              }`}
            >
              {cmd.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      {/* CENTER PANEL */}
      <div className="command-details">
        <h2>Carte des destinations</h2>
        <div className="map-container">
          <MapContainer
            center={defaultPosition}
            zoom={12}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <TileLayer
              attribution="© OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {commands.map((cmd) => (
              <Marker key={cmd._id} position={[cmd.lat, cmd.lng]}>
                <Popup>
                  {cmd.pharmacy} - {cmd.product} ({cmd.status})
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {selectedCommand && (
          <div className="lots-container">
            <h3>Détails de la commande {selectedCommand._id}</h3>
            <p><strong>Pharmacie:</strong> {selectedCommand.pharmacy}</p>
            <p><strong>Produit:</strong> {selectedCommand.product}</p>
            <h4>Lots de médicaments</h4>
            {selectedCommand.lots.map((lot, idx) => (
              <div key={idx} className="lot-card">
                <p>Type: {lot.type}</p>
                <p>Quantité: {lot.quantity}</p>
                <p>Lot: {lot.lot}</p>
                <p>Expiration: {lot.expiry}</p>
              </div>
            ))}

            <h4>Surveillance environnementale</h4>
            <div className="charts-cards">
              {["temperature", "humidity", "light"].map((sensor) => (
                <div key={sensor} className="sensor-card">
                  <h5>{sensor.toUpperCase()}</h5>
                  <Line
                    data={{
                      labels: selectedCommand.sensors[sensor].map((_, i) => i + 1),
                      datasets: [
                        {
                          data: selectedCommand.sensors[sensor],
                          borderColor: "blue",
                          fill: false,
                          tension: 0.3,
                        },
                      ],
                    }}
                    options={{ responsive: true, plugins: { legend: { display: false } } }}
                  />
                  <div className="live-value">
                    Dernière valeur: {selectedCommand.sensors[sensor].slice(-1)[0]}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* RIGHT PANEL */}
      <div className="chat-panel">
        <h2>Chat Admin</h2>
        <div className="chat-messages">
          {chatMessages.map((msg, idx) => (
            <div key={idx} className={`chat-message ${msg.sender}`}>
              {msg.message}
            </div>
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

export default TransporterDashboard;