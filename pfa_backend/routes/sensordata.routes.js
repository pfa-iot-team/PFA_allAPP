// src/routes/sensorDatas.routes.js
import express from "express";
import authMiddleware, { authorize } from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createSensorData,
  getSensorDatas,
  getSensorData,
  updateSensorDataController,
  deleteSensorDataController,
  getSensorDataByLotId
} from "../src/controllers/sensorData.controller.js";

import {
  createSensorDataValidation,
  updateSensorDataValidation
} from "../validation/sensorData.validation.js";

const router = express.Router();

/* ================= CREATE ================= */
/* 👑 Only ADMIN */
router.post(
  "/",
  authMiddleware,
  authorize(["ADMIN"]),
  createSensorDataValidation,
  validate,
  createSensorData
);

/* ================= GET ALL ================= */
/* 👑 ADMIN sees all, TRANSPORTER/PHARMACY see only accessible data */
router.get(
  "/",
  authMiddleware,
  authorize(["ADMIN", "TRANSPORTER", "PHARMACY"]),
  getSensorDatas
);

/* ================= GET BY LOT ================= */
/* 🔹 TRANSPORTER can only access their lot */
router.get(
  "/lot/:lotId",
  authMiddleware,
  authorize(["ADMIN", "TRANSPORTER", "PHARMACY"]),
  getSensorDataByLotId
);

/* ================= GET ONE ================= */
/* 🔹 TRANSPORTER can only access their own sensor data */
router.get(
  "/:id",
  authMiddleware,
  authorize(["ADMIN", "TRANSPORTER", "PHARMACY"]),
  getSensorData
);

/* ================= UPDATE ================= */
/* 👑 Only ADMIN */
router.put(
  "/:id",
  authMiddleware,
  authorize(["ADMIN"]),
  updateSensorDataValidation,
  validate,
  updateSensorDataController
);

/* ================= DELETE ================= */
/* 👑 Only ADMIN */
router.delete(
  "/:id",
  authMiddleware,
  authorize(["ADMIN"]),
  deleteSensorDataController
);

export default router;