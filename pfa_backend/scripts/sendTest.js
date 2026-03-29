import mqtt from "mqtt";
import mongoose from "mongoose";

// ================== CONFIG ==================
const MQTT_BROKER = "mqtt://192.168.1.7:1883"; // keep your IP if it works
const TOPIC = "pfa/sensor1";
const MONGO_URI = "mongodb+srv://mariem:mariem123%3F@cluster0.zvl32tu.mongodb.net/pfa?retryWrites=true&w=majority";

// ================== SCHEMA ==================
const SensorDataSchema = new mongoose.Schema(
  {
    lotId: {
      type: String, // ⚠️ must be STRING (your schema)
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
    timestamps: true,
  }
);

const SensorData = mongoose.model(
  "SensorData",
  SensorDataSchema,
  "sensor_data" // collection name
);

// ================== START ==================
const start = async () => {
  try {
    // ✅ Connect MongoDB Atlas
    await mongoose.connect(MONGO_URI);
    console.log("✅ MongoDB Atlas connected");

    // ✅ Connect MQTT
    const client = mqtt.connect(MQTT_BROKER);

    client.on("connect", async () => {
      console.log("✅ Connected to MQTT broker");

      const testData = {
        lotId: "2", // ⚠️ STRING (important)
        value: {
          temperature: 600,
          humidity: 71,
          light: 1000,
          gps: { lat: 33.8869, lng: 10 },
        },
      };

      // 📤 Send to MQTT
      client.publish(TOPIC, JSON.stringify(testData), {}, (err) => {
        if (err) console.error("❌ Publish error:", err.message);
        else console.log("📩 Test message sent!");
      });

      // 💾 SAVE TO sensor_data COLLECTION
      const saved = await SensorData.create(testData);

      console.log("💾 Saved to sensor_data:", saved._id);

      client.end();
      process.exit();
    });

    client.on("error", (err) => {
      console.error("❌ MQTT error:", err.message);
      process.exit();
    });

  } catch (err) {
    console.error("❌ MongoDB error:", err.message);
  }
};

start();