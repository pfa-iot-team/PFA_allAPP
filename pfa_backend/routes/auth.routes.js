import express from 'express';
import { register, login, getUsers } from '../src/controllers/auth.controller.js';
import { registerValidation, loginValidation } from "../validation/auth.validation.js";
import validate from "../middlewares/validate.middleware.js";
import User from "../src/models/User.js";
import jwt from "jsonwebtoken";
import { verifyMessage } from "ethers";

const router = express.Router();

// ----- Auth routes -----
router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.get("/users", getUsers);

// ----- Admin nonce -----
router.post("/admin/nonce", async (req, res) => {
  try {
    const { walletAddress } = req.body; // match frontend
    const user = await User.findOne({ walletAddress, role: "ADMIN" });
    if (!user) return res.status(404).json({ message: "Not an admin wallet" });

    const nonce = Math.floor(Math.random() * 1000000).toString();
    user.nonce = nonce;
    await user.save(); // must await

    res.json({ nonce });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error generating nonce" });
  }
});

// ----- Verify signature -----
router.post("/admin/verify", async (req, res) => {
  try {
    const { walletAddress, message, signature } = req.body;
    const user = await User.findOne({ walletAddress, role: "ADMIN" });
    if (!user) return res.status(404).json({ message: "Admin wallet not found" });

    // Recover address
    const recoveredAddress = verifyMessage(message, signature);

    // Check recovered address and nonce
    if (recoveredAddress.toLowerCase() !== walletAddress.toLowerCase())
      return res.status(401).json({ message: "Signature verification failed" });

    if (!message.includes(user.nonce))
      return res.status(401).json({ message: "Invalid nonce in message" });

    // Clear nonce
    user.nonce = "0";
    await user.save();

    // Issue JWT
    const token = jwt.sign(
      { id: user._id, role: user.role, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error verifying signature" });
  }
});

export default router;