import Alert from "../models/Alert.js";

// ✅ CREATE
export const createAlert = async (data) => {
  return await Alert.create(data); // 🔥 FIXED
};

// ✅ GET ALL
export const getAllalerts = async () => { // ⚠️ match controller name
  return await Alert.find().sort({ createdAt: -1 });
};

// ✅ GET ONE
export const getAlertById = async (id) => {
  return await Alert.findById(id);
};

// ✅ UPDATE
export const updateAlert = async (id, data) => {
  return await Alert.findByIdAndUpdate(id, data, { new: true });
};

// ✅ DELETE
export const deleteAlert = async (id) => {
  return await Alert.findByIdAndDelete(id);
};