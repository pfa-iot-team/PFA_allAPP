import mqtt from "mqtt";
import SensorData from "../models/SensorData.js";
import { io } from "../../server.js";
import "../config/db.js";
import Seuil from "../models/Seuil.js";
import { storeCriticalReading } from "./blockchain.service.js";

const MQTT_BROKER = "mqtt://192.168.1.182:1883";
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

const lastValues = {};
const THRESHOLD_TEMP = 0.1;
const THRESHOLD_HUM = 0.1;
const THRESHOLD_LIGHT = 10;
const THRESHOLD_GPS = 0.00001;

function hasChanged(oldVal, newVal) {
  if (!oldVal || !newVal) return true;

  const tempChanged = Math.abs(oldVal.temperature - newVal.temperature) > THRESHOLD_TEMP;
  const humChanged = Math.abs(oldVal.humidity - newVal.humidity) > THRESHOLD_HUM;
  const lightChanged = Math.abs(oldVal.light - newVal.light) > THRESHOLD_LIGHT;
  const gpsChanged =
    Math.abs(oldVal.gps.lat - newVal.gps.lat) > THRESHOLD_GPS ||
    Math.abs(oldVal.gps.lng - newVal.gps.lng) > THRESHOLD_GPS;

  return tempChanged || humChanged || lightChanged || gpsChanged;
}

client.on("connect", () => {
  console.log("✅ MQTT connected");
  client.subscribe(TOPIC, (err) => {
    if (!err) console.log("📡 Subscribed to", TOPIC);
  });
});

client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { lotId, value, product } = data;

    // 🔹 Safety check
    if (!value || !value.temperature || !value.humidity || !value.light || !value.gps) {
      console.log(`⚠️ ${lotId || "unknown"} → invalid reading`);
      return;
    }

    if (!hasChanged(lastValues[lotId], value)) {
      console.log(`⚠️ ${lotId} → no significant change`);
      return;
    }

    // 💾 Save to MongoDB
    const saved = await SensorData.create({ lotId, value, product });
    console.log(`✅ ${lotId} → data saved`);
    io.emit("sensorData", saved);
    lastValues[lotId] = value;

    // ⚠️ Threshold check
    const seuil = await Seuil.findOne({ product });
    if (seuil) {
      const isCritical =
        value.temperature > seuil.TempHigh ||
        value.temperature < seuil.TempLow ||
        value.humidity > seuil.HumHigh ||
        value.humidity < seuil.HumLow ||
        value.light > seuil.LightHigh ||
        value.light < seuil.LightLow;

      if (isCritical) {
        // Prepare object for blockchain
        const criticalReading = {
          lotId: saved.lotId,
          temperature: saved.value.temperature,
          humidity: saved.value.humidity,
          light: saved.value.light,
          gps: {
            lat: Math.round(saved.value.gps.lat * 1_000_000),
            lng: Math.round(saved.value.gps.lng * 1_000_000)
          }
        };
        await storeCriticalReading(criticalReading);
      } else {
        console.log(`ℹ️ ${lotId} → reading is normal`);
      }
    }

  } catch (err) {
    console.error("❌ MQTT error:", err.message);
  }
});

export default client;