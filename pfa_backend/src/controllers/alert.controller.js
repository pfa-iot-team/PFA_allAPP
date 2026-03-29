import * as alertService from "../services/alert.service.js";

// CREATE
export const createAlert = async (req, res) => {
  try {
    const alert = await alertService.createAlert(req.body);
    res.status(201).json(alert);
  } catch (err) {
    console.error("❌ createAlert error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// GET ALL
export const getAlerts = async (req, res) => {
  try {
    console.log("📡 Fetching alerts..."); // debug

    const alerts = await alertService.getAllalerts();

    res.status(200).json(alerts);
  } catch (err) {
    console.error("❌ getAlerts error:", err.message);
    res.status(500).json({
      message: "Failed to fetch alerts",
      error: err.message,
    });
  }
};

// GET ONE
export const getAlert = async (req, res) => {
  try {
    const alert = await alertService.getAlertById(req.params.id);
    if (!alert) return res.status(404).json({ message: "Alert not found" });

    res.status(200).json(alert);
  } catch (err) {
    console.error("❌ getAlert error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// UPDATE
export const updateAlertController = async (req, res) => {
  try {
    const alert = await alertService.updateAlert(req.params.id, req.body);
    if (!alert) return res.status(404).json({ message: "Alert not found" });

    res.status(200).json(alert);
  } catch (err) {
    console.error("❌ updateAlert error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

// DELETE
export const deleteAlertController = async (req, res) => {
  try {
    const alert = await alertService.deleteAlert(req.params.id);
    if (!alert) return res.status(404).json({ message: "Alert not found" });

    res.status(204).send();
  } catch (err) {
    console.error("❌ deleteAlert error:", err.message);
    res.status(500).json({ message: err.message });
  }
};