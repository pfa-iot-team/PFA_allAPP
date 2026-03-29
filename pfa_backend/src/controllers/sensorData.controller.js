// src/controllers/sensorData.controller.js
import * as sensorDataService from "../services/sensorData.service.js";
import SensorData from "../models/SensorData.js";

// ================= CREATE SENSOR DATA =================
// Only ADMIN can create sensor data
export const createSensorData = async (req, res) => {
  try {
    const sensorData = await sensorDataService.createSensorData(req.body);
    res.status(201).json(sensorData);
  } catch (err) {
    console.error("Error in createSensorData:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= GET ALL SENSOR DATA =================
// ADMIN: sees all
// TRANSPORTER/PHARMACY: forbidden (must use lotId endpoint)
export const getSensorDatas = async (req, res) => {
  try {
    const userRole = req.user.role;
    const userId = req.user._id;

    let data;
    if (userRole === "ADMIN") {
      data = await sensorDataService.getAllSensorDatas();
    } else if (userRole === "TRANSPORTER") {
      data = await sensorDataService.getAllSensorDatas({ transporterId: userId });
    } else {
      return res.status(403).json({ message: "Access denied" });
    }

    res.status(200).json(data);
  } catch (err) {
    console.error("Error in getSensorDatas:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= GET SINGLE SENSOR DATA =================
// Any role can fetch by ID if allowed (ADMIN or TRANSPORTER can check their lot)
export const getSensorData = async (req, res) => {
  try {
    const sensorData = await sensorDataService.getSensorDataById(req.params.id);
    if (!sensorData)
      return res.status(404).json({ message: "SensorData not found" });

    // Restrict access for non-admin users
    if (
      req.user.role !== "ADMIN" &&
      req.user._id !== sensorData.transporterId?.toString()
    ) {
      return res.status(403).json({ message: "Access forbidden" });
    }

    res.status(200).json(sensorData);
  } catch (err) {
    console.error("Error in getSensorData:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= UPDATE SENSOR DATA =================
// Only ADMIN can update
export const updateSensorDataController = async (req, res) => {
  try {
    const sensorData = await sensorDataService.updateSensorData(
      req.params.id,
      req.body
    );
    if (!sensorData)
      return res.status(404).json({ message: "SensorData not found" });
    res.status(200).json(sensorData);
  } catch (err) {
    console.error("Error in updateSensorDataController:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= DELETE SENSOR DATA =================
// Only ADMIN can delete
export const deleteSensorDataController = async (req, res) => {
  try {
    const sensorData = await sensorDataService.deleteSensorData(req.params.id);
    if (!sensorData)
      return res.status(404).json({ message: "SensorData not found" });
    res.status(204).send();
  } catch (err) {
    console.error("Error in deleteSensorDataController:", err);
    res.status(500).json({ message: err.message });
  }
};

// ================= GET SENSOR DATA BY LOT =================
// ADMIN: can fetch any lot
// TRANSPORTER: can only fetch sensor data of lots assigned to them
export const getSensorDataByLotId = async (req, res) => {
  try {
    const { lotId } = req.params;
    console.log("Fetching sensor data for lotId:", lotId);

    let query = { lotId };

    // Restrict for non-admin
    if (req.user.role === "TRANSPORTER") {
      query.transporterId = req.user._id;
    }

    const data = await SensorData.find(query).sort({ createdAt: 1 });
    console.log("Found data:", data.length);

    res.status(200).json(data);
  } catch (error) {
    console.error("Error in getSensorDataByLotId:", error);
    res.status(500).json({ message: error.message });
  }
};