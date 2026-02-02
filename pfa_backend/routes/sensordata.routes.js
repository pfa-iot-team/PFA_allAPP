import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  createSensorData,
  getSensorDatas,
  getSensorData,
  updateSensorDataController,
  deleteSensorDataController
}from "../src/controllers/sensorData.controller.js";
import{
  createSensorDataValidation,
  updateSensorDataValidation
}from "../validation/sensorData.validation.js";
const router=express.Router();
router.post("/",authMiddleware,createSensorDataValidation,validate,createSensorData);
router.get('/', authMiddleware,getSensorDatas);
router.get('/:id', authMiddleware,getSensorData);
router.put('/:id', authMiddleware,updateSensorDataValidation,validate,updateSensorDataController);
router.delete('/:id', authMiddleware,deleteSensorDataController);
export default router;
