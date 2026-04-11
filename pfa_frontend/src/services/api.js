// pfa_frontend/src/services/api.js
import axios from "axios";

const API_URL = "http://localhost:5000/api";

const api = axios.create({
  baseURL: API_URL,
});

// Add token automatically
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// ============= SENSOR DATA =============
export const getSensorData = (lotId) => api.get(`/sensorDatas/lot/${lotId}`);
export const getAllSensorData = () => api.get("/sensorDatas");

// ============= USERS =============
export const getUsers = () => api.get("/auth/users");

// ============= LOT PRODUCTS =============
export const getLotProducts = async (lotId) => {
  if (!lotId) return [];
  try {
    const lotRes = await api.get(`/lots/${lotId}`);
    const products = lotRes.data.products || [];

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

// ============= GLOBAL SEUIL =============
export const getGlobalSeuilByLot = async (lotId) => {
  try {
    const res = await api.get(`/seuils/global-seuil/${lotId}`);
    return res.data;
  } catch (err) {
    console.error("Error fetching global seuil:", err);
    return { perProduct: {}, global: {} };
  }
};

// ============= ALERTS =============

// ✅ CREATE ALERT
export const createAlert = async (payload) => {
  try {
    if (
      !payload.lot ||
      !payload.type ||
      payload.value === undefined ||
      payload.threshold === undefined
    ) {
      console.error("❌ Missing required fields:", payload);
      throw new Error(
        "Missing required fields: lot, type, value, threshold"
      );
    }

    const alertPayload = {
      lot: String(payload.lot).trim(),
      type: String(payload.type).toUpperCase().trim(),
      value: Number(payload.value),
      threshold: Number(payload.threshold),
    };

    if (payload.esp32Id) {
      alertPayload.esp32Id = String(payload.esp32Id).trim();
    }

    console.log(
      "📤 Creating alert with clean payload:",
      alertPayload
    );

    const token = localStorage.getItem("token");
    if (!token) throw new Error("No authentication token");

    const res = await axios.post(`${API_URL}/alerts`, alertPayload, {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    console.log("✅ Alert created successfully:", res.data);
    return res.data;
  } catch (err) {
    const errorData = err.response?.data;
    console.error("❌ Alert creation failed:", errorData || err.message);

    if (errorData?.errors) {
      console.error("Validation errors:", errorData.errors);
    }

    throw err;
  }
};

// ✅ GET ALERTS BY LOT
export const getAlertsByLot = async (lotId) => {
  const token = localStorage.getItem("token");
  try {
    console.log("🔍 Fetching alerts for lot:", lotId);
    const res = await axios.get(`${API_URL}/alerts/lot/${lotId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    console.log(`✅ Loaded ${res.data.length} alerts`);
    return res;
  } catch (err) {
    console.error("❌ Error fetching alerts:", err);
    throw err;
  }
};

// ✅ GET ALL ALERTS (Admin)
export const getAllAlerts = async () => {
  const token = localStorage.getItem("token");
  try {
    const res = await axios.get(`${API_URL}/alerts`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return res;
  } catch (err) {
    console.error("❌ Error fetching all alerts:", err);
    throw err;
  }
};

// ✅ UPDATE ALERT STATUS (MongoDB only)
export const updateAlertStatus = async (alertId, status) => {
  const token = localStorage.getItem("token");
  try {
    const res = await axios.patch(
      `${API_URL}/alerts/${alertId}/status`,
      { status },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log("✅ Alert status updated");
    return res.data;
  } catch (err) {
    console.error("❌ Error updating status:", err);
    throw err;
  }
};

// ✅ RESOLVE ALERT ON BLOCKCHAIN - FIXED
export const resolveAlertOnBlockchain = async (alertId, transactionHash) => {
  const token = localStorage.getItem("token");

  try {
    console.log("📡 Sending to backend:");
    console.log("   Alert ID (in URL):", alertId);
    console.log("   TX Hash (in body):", transactionHash);

    const res = await axios.post(
      `${API_URL}/alerts/${alertId}/resolve-blockchain`,
      {
        transactionHash, // ✅ ONLY send transactionHash in body
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("✅ Backend response:", res.data);
    return res.data;
  } catch (err) {
    console.error("❌ Error calling backend:", err);
    console.error("   Status:", err.response?.status);
    console.error("   Response data:", err.response?.data);
    throw err;
  }
};
export const getMessagesByRoom = (roomId) =>
  api.get(`/messages/${roomId}`);

export default api;