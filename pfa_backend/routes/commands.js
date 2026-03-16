// routes/commands.js
import express from "express";
import fakeCommands from "../fakeCommands.js"; // make sure this file exists and exports an array

const router = express.Router();

// GET all commands
router.get("/", (req, res) => {
  res.json(fakeCommands);
});

export default router;