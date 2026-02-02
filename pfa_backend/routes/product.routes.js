import express from 'express';
import authMiddleware from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import {
  createProduct,
  getProducts,
  getProduct,
  updateProductController,
  deleteProductController
}from "../src/controllers/product.controller.js";
import{
  createProductValidation,
  updateProductValidation
}from "../validation/product.validation.js";
const router=express.Router();
router.post("/",authMiddleware,createProductValidation,validate,createProduct);
router.get('/', authMiddleware,getProducts);
router.get('/:id',authMiddleware,getProduct);
router.put('/:id',authMiddleware,updateProductValidation,validate,updateProductController);
router.delete('/:id',authMiddleware,deleteProductController);
export default router;