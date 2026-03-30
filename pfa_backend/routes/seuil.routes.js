import express from "express";
import authMiddleware from "../middlewares/auth.middleware.js";
import validate from "../middlewares/validate.middleware.js";
import {
  createSeuil,
  getSeuils,
  getSeuil,
  updateSeuilController,
  deleteSeuilController,
  getGlobalSeuilByLotProducts
} from "../src/controllers/seuil.controller.js";
import{
  createSeuilValidation,
  updateSeuilValidation
}from "../validation/seuil.validation.js"
const router=express.Router();
router.post("/",authMiddleware,createSeuilValidation,validate,createSeuil);
router.get("/",authMiddleware,getSeuils);
router.get("/:id",authMiddleware,getSeuil);
router.put("/:id",authMiddleware,updateSeuilValidation,validate,updateSeuilController);
router.delete("/:id",authMiddleware,deleteSeuilController);
router.get("/lot/:lotId", getGlobalSeuilByLotProducts);
export default router;