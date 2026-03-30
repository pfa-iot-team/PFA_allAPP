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
// Get global seuils per product for a lotProducts
// api.js
export const getGlobalSeuilByLotProducts = async (lotProductsId) => {
  try {
    const res = await api.get(`/seuils/global-seuil/${lotProductsId}`);
    const data = res.data;

    // Ensure consistent structure: { perProduct: {}, global: {} }
    return {
      perProduct: data,      // the per-product thresholds
      global: data.global || {} // global thresholds (if backend returns)
    };
  } catch (err) {
    console.error("Error fetching global seuil:", err);
    return { perProduct: {}, global: {} }; // fallback to empty object
  }
};
export default api;