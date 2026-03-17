import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import authorizeRoles from "../middlewares/role.middleware.js";
import validate from "../middlewares/validate.middleware.js";
// import { getSensorDataByLotId } from "../src/controllers/sensorData.controller.js";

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
  authorizeRoles("ADMIN"),
  createSensorDataValidation,
  validate,
  createSensorData
);

/* ================= GET ALL ================= */
/* 👑 ADMIN sees all */
router.get(
  "/",
  authMiddleware,
  authorizeRoles("ADMIN", "TRANSPORTER", "PHARMACY"),
  getSensorDatas
);
// router.get("/lot/:lotId", getSensorDataByLotId);
router.get('/lot/:lotId',getSensorDataByLotId);
/* ================= GET ONE ================= */
router.get(
  "/:id",
  authMiddleware,
  authorizeRoles("ADMIN", "TRANSPORTER", "PHARMACY"),
  getSensorData
);

/* ================= UPDATE ================= */
/* 👑 Only ADMIN */
router.put(
  "/:id",
  authMiddleware,
  authorizeRoles("ADMIN"),
  updateSensorDataValidation,
  validate,
  updateSensorDataController
);

/* ================= DELETE ================= */
/* 👑 Only ADMIN */
router.delete(
  "/:id",
  authMiddleware,
  authorizeRoles("ADMIN"),
  deleteSensorDataController
);

export default router;