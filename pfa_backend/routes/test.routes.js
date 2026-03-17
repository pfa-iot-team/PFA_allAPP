import express from "express";
import * as sensorService from "../src/services/sensorData.service.js";

const testRouter = express.Router();

testRouter.get("/api/sensordata/test", async (req, res) => {
  try {
    const data = await sensorService.getAllSensorDatas();
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default testRouter;