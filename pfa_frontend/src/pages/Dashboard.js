import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { jwtDecode } from "jwt-decode"; // ✅ named import

const socket = io("http://localhost:5000", {
  auth: { token: localStorage.getItem("token") }
});

const Dashboard = () => {
  const [data, setData] = useState([]);
  const [role, setRole] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) setRole(jwtDecode(token).role); // ✅ decode role

    api.get("/sensorDatas")
      .then(res => setData(res.data))
      .catch(err => console.error(err));

    socket.on("sensorData", newData => {
      setData(prev => [newData, ...prev]);
    });

    return () => socket.off("sensorData");
  }, []);

  if (!role) return <p>Loading...</p>;

  return (
    <div>
      <h1>{role.toUpperCase()} Dashboard (Live)</h1>
      {data.length === 0 && <p>No data available</p>}
      {data.map(item => (
        <div key={item._id} style={{ border: "1px solid #ccc", margin: 10, padding: 10 }}>
          <p>Sensor: {item.sensor}</p>
          <p>Temperature: {item.value.temperature} °C</p>
          <p>Humidity: {item.value.humidity} %</p>
          <p>Light: {item.value.light}</p>
          <p>Time: {new Date(item.createdAt).toLocaleString()}</p>
        </div>
      ))}
    </div>
  );
};

export default Dashboard;