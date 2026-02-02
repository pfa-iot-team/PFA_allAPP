import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  createAlert,
  getAlerts,
  getAlert,
  updateAlertController,
  deleteAlertController
}from "../src/controllers/alert.controller.js";
import{
  createAlertValidation,
  updateAlertValidation
}from "../validation/alert.validation.js";
const router=express.Router();
router.post("/",authMiddleware,createAlertValidation,validate,createAlert);
router.get('/', authMiddleware,getAlerts);
router.get('/:id', authMiddleware,getAlert);
router.put('/:id', authMiddleware,updateAlertValidation,validate,updateAlertController);
router.delete('/:id', authMiddleware,deleteAlertController);
export default router;