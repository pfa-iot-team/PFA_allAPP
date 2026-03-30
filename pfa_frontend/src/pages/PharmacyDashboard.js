// src/pages/PharmacyDashboard.js
import React, { useEffect, useState, useMemo, useRef } from "react";
import "../templates/DashboardPharmacy.css";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Line } from "react-chartjs-2";
import { io } from "socket.io-client";
import { getSensorData, getUsers } from "../services/api.js";
import mockCommands from "./FakeCommands.js";
import { jwtDecode } from "jwt-decode"; // ✅ FIXED
import api from "../services/api.js";

import {
  Chart as ChartJS,
  LineElement,
  CategoryScale,
  LinearScale,
  PointElement,
} from "chart.js";

ChartJS.register(LineElement, CategoryScale, LinearScale, PointElement);

// Leaflet fix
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

// ✅ Fetch products from LOT
const getLotProducts = async (lotId) => {
  if (!lotId) return [];
  try {
    const res = await api.get(`/lots/${lotId}`);

    const productsList = await Promise.all(
      (res.data.products || []).map(async (p) => {
        try {
          // if populated
          if (p.productId?.name) {
            return {
              productId: p.productId._id,
              name: p.productId.name,
              quantity: p.quantity,
            };
          }

          // if only ID → fetch product
          const prodRes = await api.get(`/products/${p.productId}`);
          return {
            productId: p.productId,
            name: prodRes.data.name,
            quantity: p.quantity,
          };
        } catch {
          return {
            productId: p.productId,
            name: "Unknown",
            quantity: p.quantity,
          };
        }
      })
    );

    return productsList;
  } catch (err) {
    console.error("Error fetching lot products:", err);
    return [];
  }
};

export default function PharmacyDashboard() {
  const defaultPosition = useMemo(() => [36.8065, 10.1815], []);

  // ✅ Decode token
  const token = localStorage.getItem("token");
  let pharmacyId = null;

  if (token) {
    try {
      const decoded = jwtDecode(token);
      pharmacyId = decoded.id || decoded._id;
    } catch {
      console.error("Invalid token");
    }
  }

  // ✅ Filter commands
  const [commands] = useState(
    mockCommands.filter((cmd) => cmd.pharmacyId === pharmacyId)
  );

  const [selectedCommand, setSelectedCommand] = useState(
    commands.length > 0 ? commands[0] : null
  );

  const [sensorData, setSensorData] = useState([]);
  const [users, setUsers] = useState([]);
  const [productsList, setProductsList] = useState([]);

  const socketRef = useRef(null);

  // ✅ Fetch users (NO warning)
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

  // ✅ Fetch products
  useEffect(() => {
    if (!selectedCommand?.lotproducts) return;

    const fetchProducts = async () => {
      const list = await getLotProducts(selectedCommand.lotproducts);
      setProductsList(list);
    };

    fetchProducts();
  }, [selectedCommand]);

  // ✅ Sensor + socket
  useEffect(() => {
    if (!selectedCommand?.lotId) return;

    const fetchData = async () => {
      try {
        const res = await getSensorData(selectedCommand.lotId);
        const data = Array.isArray(res.data) ? res.data : [];

        const filtered = data.filter(
          (d) =>
            d.value?.gps &&
            !isNaN(d.value.gps.lat) &&
            !isNaN(d.value.gps.lng)
        );

        setSensorData(filtered);
      } catch {
        setSensorData([]);
      }
    };

    fetchData();

    if (!socketRef.current) {
      socketRef.current = io("http://localhost:5000", {
        auth: { token },
        transports: ["websocket"],
      });
    }

    const socket = socketRef.current;

    socket.emit("joinCommandRoom", selectedCommand.lotId);

    socket.on("sensorUpdate", (newData) => {
      if (
        newData.lotId === selectedCommand.lotId &&
        newData.value?.gps
      ) {
        setSensorData((prev) => [...prev, newData]);
      }
    });

    return () => {
      socket.emit("leaveCommandRoom", selectedCommand.lotId);
    };
  }, [selectedCommand, token]);

  // Map data
  const positions = sensorData.map((d) => [
    Number(d.value.gps.lat),
    Number(d.value.gps.lng),
  ]);

  const currentPosition =
    positions.length > 0 ? positions[positions.length - 1] : defaultPosition;

  const temperature = sensorData.map(
    (d) => Number(d.value?.temperature) || 0
  );
  const humidity = sensorData.map(
    (d) => Number(d.value?.humidity) || 0
  );
  const light = sensorData.map((d) => Number(d.value?.light) || 0);

  const transporter = users.find(
    (u) => u._id === selectedCommand?.transporterId
  );

  return (
    <div className="dashboard">
      {/* LEFT PANEL */}
      <div className="left-panel">
        <h2>Orders</h2>

        {commands.length === 0 ? (
          <p>No command assigned</p>
        ) : (
          <div className="command-list-scroll">
            {commands.map((cmd) => {
              const transporterItem = users.find(
                (u) => u._id === cmd.transporterId
              );

              return (
                <div
                  key={cmd._id}
                  className={`order-card ${
                    selectedCommand?._id === cmd._id ? "active" : ""
                  }`}
                  onClick={() => {
                    setSelectedCommand(cmd);
                    setSensorData([]);
                  }}
                >
                  <h3>Order {cmd.lotId}</h3>
                  <p>{cmd.pharmacy}</p>
                  <small>{transporterItem?.name || "Transporter"}</small>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CENTER */}
      <div className="center-panel full-width">
        {!selectedCommand ? (
          <p>No data</p>
        ) : (
          <>
            <h2>Order #{selectedCommand._id}</h2>

            {/* ✅ PRODUCTS */}
            <p><strong>Products:</strong></p>
            <ul>
              {productsList.map((p) => (
                <li key={p.productId}>
                  {p.name} (Qty: {p.quantity})
                </li>
              ))}
            </ul>

            <p><strong>Status:</strong> {selectedCommand.status}</p>
            <p><strong>Transporter:</strong> {transporter?.name}</p>
            <p><strong>Vehicle:</strong> {selectedCommand.vehicle}</p>

            {/* MAP */}
            <MapContainer
              center={currentPosition}
              zoom={12}
              style={{ height: "400px" }}
            >
              <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
              {positions.length > 0 && (
                <Marker position={currentPosition} icon={PinIcon}>
                  <Popup>Current position</Popup>
                </Marker>
              )}
              {positions.length > 1 && (
                <Polyline positions={positions} color="blue" />
              )}
              <RecenterMap
                lat={currentPosition[0]}
                lng={currentPosition[1]}
              />
            </MapContainer>

            {/* CHARTS */}
            <div className="charts-cards">
              {[
                { data: temperature, label: "Temperature", color: "red" },
                { data: humidity, label: "Humidity", color: "blue" },
                { data: light, label: "Light", color: "green" },
              ].map((sensor, i) => (
                <div key={i} className="sensor-card">
                  <h4>{sensor.label}</h4>
                  <Line
                    data={{
                      labels: sensor.data.map((_, i) => i + 1),
                      datasets: [
                        {
                          data: sensor.data,
                          borderColor: sensor.color,
                        },
                      ],
                    }}
                    options={{
                      responsive: true,
                      plugins: { legend: { display: false } },
                    }}
                  />
                  <div>
                    Last value: {sensor.data.slice(-1)[0]}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}