import mongoose from "mongoose";

const SensorDataSchema = new mongoose.Schema({
  sensor: {
    type: String,
    required: true,
    index: true,
  },
  value: {
    type: mongoose.Schema.Types.Mixed, // <-- accept any structure
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

const SensorData = mongoose.model("SensorData", SensorDataSchema, "sensor_data");

export default SensorData;
