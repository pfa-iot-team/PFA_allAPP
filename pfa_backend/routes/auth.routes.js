import express from 'express';
import { register,login } from '../src/controllers/auth.controller.js';
import { registerValidation, loginValidation } from "../validation/auth.validation.js";
import validate from "../middlewares/validate.middleware.js";
const router=express.Router();
router.post("/register",registerValidation,validate,register);
router.post("/login",loginValidation,validate,login);
export default router;