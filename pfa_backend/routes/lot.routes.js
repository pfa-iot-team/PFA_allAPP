import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  createLot,
  getLots,
  getLot,
  updateLotController,
  deleteLotController
}from "../src/controllers/lot.conroller.js";
import{
  createLotValidation,
  updateLotValidation
}from "../validation/lot.validation.js"
const router=express.Router();
router.post("/",authMiddleware,createLotValidation,validate,createLot);
router.get('/', authMiddleware,getLots);
router.get('/:id', authMiddleware,getLot);
router.put('/;id', authMiddleware,updateLotValidation,validate,updateLotController);
router.delete('/:id', authMiddleware,deleteLotController);
export default router;