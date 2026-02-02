  import React, { useEffect, useState } from "react";
  import { io } from "socket.io-client";
  import api from "../services/api";

  const socket = io("http://localhost:5000");

  const Dashboard = () => {
    const [data, setData] = useState([]);

    useEffect(() => {
      // Load old data
      api.get("/sensorDatas")
        .then(res => setData(res.data))
        .catch(err => console.error(err));

      // Listen for live data
      socket.on("sensorData", (newData) => {
        setData(prev => [newData, ...prev]);
      });

      return () => {
        socket.off("sensorData");
      };
    }, []);

    return (
      <div>
        <h1>Sensor Data (Live)</h1>

        {data.length === 0 && <p>Loading...</p>}

        {data.map(item => (
          <div
            key={item._id}
            style={{ border: "1px solid #ccc", margin: "10px", padding: "10px" }}
          >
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
