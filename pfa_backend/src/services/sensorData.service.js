import SensorData from "../models/SensorData.js";
export const createSensorData=(data)=>{
    return SensorData.createSensorData(data);
};
 

// ================= GET ALL SENSOR DATA =================
// Optional filter (ADMIN / TRANSPORTER)
export const getAllSensorDatas = async (filter = {}) => {
  return await SensorData.find(filter).sort({ createdAt: 1 });
};

// ================= GET SENSOR DATA BY ID =================
export const getSensorDataById = (id) => {
  return SensorData.findById(id);
};

// ================= UPDATE SENSOR DATA =================
export const updateSensorData = (id, data) => {
  return SensorData.findByIdAndUpdate(id, data, { new: true });
};

// ================= DELETE SENSOR DATA =================
export const deleteSensorData = (id) => {
  return SensorData.findByIdAndDelete(id);
};

// ================= GET SENSOR DATA BY LOT =================
// Now supports optional filtering (TRANSPORTER / PHARMACY)
export const getSensorDataByLotId = async (lotId, extraFilter = {}) => {
  return await SensorData.find({
    lotId,
    ...extraFilter, // ✅ NEW
  }).sort({ createdAt: 1 });
};