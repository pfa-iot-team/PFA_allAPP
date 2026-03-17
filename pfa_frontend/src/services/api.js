// src/services/api.js
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api", // your backend URL
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Get sensor data for a specific lot
export const getSensorData = (lotId) => api.get(`/sensorDatas/lot/${lotId}`);

// Get all sensor data for admin dashboard
export const getAllSensorData = () => api.get(`/sensorDatas`); // endpoint should return all sensor records

export default api;