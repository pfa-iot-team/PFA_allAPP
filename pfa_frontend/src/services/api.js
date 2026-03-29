import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
});

api.interceptors.request.use(config => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
}, error => Promise.reject(error));

export const getSensorData = (lotId) => api.get(`/sensorDatas/lot/${lotId}`);
export const getAllSensorData = () => api.get("/sensorDatas");
export const getUsers = () => api.get("/auth/users");

export default api;