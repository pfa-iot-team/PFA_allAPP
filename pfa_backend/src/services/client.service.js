// services/mqtt.service.js
import mqtt from "mqtt";
import mongoose from "mongoose";
import SensorData from "../models/SensorData.js";
import Alert from "../models/Alert.js";
import { io } from "../../server.js";
import "../config/db.js";
import Seuil from "../models/Seuil.js";
import { storeCriticalReading } from "./blockchain.service.js";

const MQTT_BROKER = "mqtt://192.168.1.182:1883";
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

// Store last values per lot to detect significant change
const lastValues = {};

// Thresholds for change detection
const THRESHOLD_TEMP = 0.1;
const THRESHOLD_HUM = 0.1;
const THRESHOLD_LIGHT = 10;
const THRESHOLD_GPS = 0.00001;

// 🔍 Detect significant change
function hasChanged(oldVal, newVal) {
  if (!oldVal) return true;
  if (!newVal) return true;

  const tempChanged = Math.abs(oldVal.temperature - newVal.temperature) > THRESHOLD_TEMP;
  const humChanged = Math.abs(oldVal.humidity - newVal.humidity) > THRESHOLD_HUM;
  const lightChanged = Math.abs(oldVal.light - newVal.light) > THRESHOLD_LIGHT;
  const gpsChanged =
    Math.abs(oldVal.gps.lat - newVal.gps.lat) > THRESHOLD_GPS ||
    Math.abs(oldVal.gps.lng - newVal.gps.lng) > THRESHOLD_GPS;

  return tempChanged || humChanged || lightChanged || gpsChanged;
}

// ✅ MQTT CONNECT
client.on("connect", () => {
  console.log("✅ MQTT connected");
  client.subscribe(TOPIC, (err) => {
    if (err) console.error("❌ MQTT subscribe error:", err.message);
    else console.log("📡 Subscribed to", TOPIC);
  });
});

// 📩 MQTT MESSAGE
client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { lotId, value, product } = data;

    // Validate sensor data
    if (
      !value ||
      value.temperature == null ||
      value.humidity == null ||
      value.light == null ||
      !value.gps ||
      value.gps.lat == null ||
      value.gps.lng == null
    ) {
      console.log(`⚠️ ${lotId || "unknown"} → invalid reading`);
      return;
    }

    // Ignore small changes
    if (!hasChanged(lastValues[lotId], value)) {
      console.log(`⚠️ ${lotId} → no significant change`);
      return;
    }

    // 💾 Save sensor data
    const saved = await SensorData.create({ lotId, value, product });
    console.log(`✅ ${lotId} → data saved`);
    io.emit("sensorData", saved);
    lastValues[lotId] = value;

    // 🔎 Get thresholds for the product
    const seuil = await Seuil.findOne({ product });

    if (!seuil) return;

    let alertType = null;

    if (value.temperature > seuil.TempHigh) alertType = "TEMP_HIGH";
    else if (value.temperature < seuil.TempLow) alertType = "TEMP_LOW";
    else if (value.humidity > seuil.HumHigh) alertType = "HUM_HIGH";
    else if (value.humidity < seuil.HumLow) alertType = "HUM_LOW";
    else if (value.light > seuil.LightHigh) alertType = "LIGHT_HIGH";
    else if (value.light < seuil.LightLow) alertType = "LIGHT_LOW";

    if (alertType) {
      console.log(`🚨 ${lotId} → ${alertType}`);

      // Prepare blockchain data
      const criticalReading = {
        lotId: saved.lotId,
        temperature: saved.value.temperature,
        humidity: saved.value.humidity,
        light: saved.value.light,
        gps: {
          lat: Math.round(saved.value.gps.lat * 1_000_000),
          lng: Math.round(saved.value.gps.lng * 1_000_000),
        },
      };

      // Store critical reading in blockchain
      const txHash = await storeCriticalReading(criticalReading);

      // Prevent duplicate alerts
      const existing = await Alert.findOne({
        lot: saved.lotId,
        type: alertType,
        status: "OPEN",
      });

      if (!existing) {
        const alert = await Alert.create({
          lot: new mongoose.Types.ObjectId(saved.lotId),
          type: alertType,
          blockchainHash: txHash,
        });
        console.log(`✅ ALERT CREATED: ${alertType}`);

        // Emit to front-end
        io.emit("newAlert", alert);
      } else {
        console.log(`⚠️ Alert already exists (not duplicated)`);
      }
    } else {
      console.log(`ℹ️ ${lotId} → normal`);
    }
  } catch (err) {
    console.error("❌ MQTT error:", err);
  }
});

export default client;