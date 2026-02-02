import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  createSensor,
  getSensors,
  getSensor,
  updateSensorController,
  deleteSensorController
}from "../src/controllers/sensor.controller.js";
import{
  createSensorValidation,
  updateSensorValidation
}from "../validation/sensor.validation.js";
const router=express.Router();
router.post("/",authMiddleware,createSensorValidation,validate,createSensor);
router.get('/', authMiddleware,getSensors);
router.get('/:id', authMiddleware,getSensor);
router.put('/:id', authMiddleware,updateSensorValidation,validate,updateSensorController);
router.get('/:id', authMiddleware,deleteSensorController);
export default router;
