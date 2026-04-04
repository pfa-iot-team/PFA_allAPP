import Alert from "../models/Alert.js";
import Lot from "../models/Lot.js";
import mongoose from "mongoose";

// ✅ CREATE ALERT - Simple, no blockchain
export const createAlert = async (req, res) => {
  try {
    const { lot, type, value, threshold, esp32Id } = req.body;

    console.log("📝 Creating alert:", { lot, type, value, threshold });

    // Validate lot exists
    let lotDoc;
    try {
      lotDoc = await Lot.findById(lot);
    } catch (err) {
      lotDoc = await Lot.findOne({ customId: lot });
    }

    if (!lotDoc) {
      console.error("❌ Lot not found:", lot);
      return res.status(404).json({ error: "Lot not found" });
    }

    // Create alert
    const alert = new Alert({
      lot: lotDoc._id,
      type,
      value: Number(value),
      threshold: Number(threshold),
      status: "OPEN",
      esp32Id: esp32Id || "UNKNOWN",
    });

    await alert.save();

    console.log("✅ Alert saved to MongoDB:", alert._id);

    res.status(201).json({
      success: true,
      message: "Alert created",
      alert: alert,
    });
  } catch (err) {
    console.error("❌ Error creating alert:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ GET ALL ALERTS
export const getAlerts = async (req, res) => {
  try {
    const alerts = await Alert.find()
      .populate("lot", "customId")
      .sort({ createdAt: -1 });

    console.log("✅ Fetched all alerts:", alerts.length);
    res.status(200).json(alerts);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ GET ALERTS BY LOT
export const getAlertsByLot = async (req, res) => {
  try {
    const { lotId } = req.params;

    console.log("🔍 Fetching alerts for lot:", lotId);

    // Find lot
    let lotDoc;
    try {
      lotDoc = await Lot.findById(lotId);
    } catch (err) {
      lotDoc = await Lot.findOne({ customId: lotId });
    }

    if (!lotDoc) {
      console.error("❌ Lot not found:", lotId);
      return res.status(404).json({ error: "Lot not found" });
    }

    // Get alerts for this lot
    const alerts = await Alert.find({ lot: lotDoc._id })
      .populate("lot", "customId")
      .sort({ createdAt: -1 });

    console.log(`✅ Fetched ${alerts.length} alerts for lot`);
    res.status(200).json(alerts);
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ UPDATE ALERT STATUS
export const updateAlertStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!["OPEN", "ACKNOWLEDGED", "RESOLVED"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate("lot", "customId");

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    console.log("✅ Alert status updated:", status);
    res.status(200).json({ message: "Updated", alert });
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};

// ✅ DELETE ALERT
export const deleteAlert = async (req, res) => {
  try {
    const alert = await Alert.findByIdAndDelete(req.params.id);

    if (!alert) {
      return res.status(404).json({ error: "Alert not found" });
    }

    console.log("✅ Alert deleted");
    res.status(204).send();
  } catch (err) {
    console.error("❌ Error:", err);
    res.status(500).json({ error: err.message });
  }
};