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
export const getLotProducts = async (lotId) => {
  if (!lotId) return [];
  try {
    const lotRes = await api.get(`/lots/${lotId}`);
    const products = lotRes.data.products || [];

    // Fetch product names
    const productsList = await Promise.all(
      products.map(async (p) => {
        try {
          const prodRes = await api.get(`/products/${p.productId}`);
          return {
            productId: p.productId,
            name: prodRes.data.name,
            quantity: p.quantity,
          };
        } catch (err) {
          return { productId: p.productId, name: "Unknown", quantity: p.quantity };
        }
      })
    );
    return productsList;
  } catch (err) {
    console.error("Error fetching lot products:", err);
    return [];
  }
};
export const getLotSeuil = async (lotproductsId) => {
  const res = await axios.get(`/api/seuil/lot/${lotproductsId}`);
  return res.data;
};
export default api;