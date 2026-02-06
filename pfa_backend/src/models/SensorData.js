import mongoose from "mongoose";

const SensorDataSchema = new mongoose.Schema(
  {
    lotId: {
      type: String,
      required: true,
      index: true,
    },

    value: {
      temperature: {
        type: Number,
        required: true,
      },
      humidity: {
        type: Number,
        required: true,
      },
      light: {
        type: Number,
        required: true,
      },
      gps: {
        lat: {
          type: Number,
          required: true,
        },
        lng: {
          type: Number,
          required: true,
        },
      },
    },
  },
  {
    timestamps: true, // createdAt + updatedAt
  }
);

const SensorData = mongoose.model(
  "SensorData",
  SensorDataSchema,
  "sensor_data"
);

export default SensorData;
