import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createAlert,
  getAlerts,
  getAlertsByLot,
  updateAlertStatus,
  deleteAlert,
} from "../src/controllers/alert.controller.js";
import {
  createAlertValidation,
  updateAlertValidation,
} from "../validation/alert.validation.js";

const router = express.Router();

// POST /api/alerts - Create alert
router.post(
  "/",
  authMiddleware,
  createAlertValidation,
  validate,
  createAlert
);

// GET /api/alerts - Get all alerts
router.get("/", authMiddleware, getAlerts);

// GET /api/alerts/lot/:lotId - Get alerts for specific lot (MUST BE BEFORE /:id)
router.get("/lot/:lotId", authMiddleware, getAlertsByLot);

// PATCH /api/alerts/:id/status - Update status
router.patch("/:id/status", authMiddleware, updateAlertStatus);

// DELETE /api/alerts/:id - Delete alert
router.delete("/:id", authMiddleware, deleteAlert);

export default router;