import mqtt from "mqtt";
import SensorData from "../models/SensorData.js";
import { io } from "../../server.js";
import "../config/db.js";

// ---------- MQTT CONFIG ----------
const MQTT_BROKER = "mqtt://192.168.1.182:1883";
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

// ---------- CACHE ----------
const lastValues = {}; // { lotId: value }

// ---------- THRESHOLDS ----------
const THRESHOLD_TEMP = 0.1;
const THRESHOLD_HUM = 0.1;
const THRESHOLD_LIGHT = 10;      // ADC units (0–4095)
const THRESHOLD_GPS = 0.00001;

// ---------- CHANGE DETECTOR ----------
function hasChanged(oldVal, newVal) {
  if (!oldVal) return true;

  const tempChanged =
    Math.abs(oldVal.temperature - newVal.temperature) > THRESHOLD_TEMP;

  const humChanged =
    Math.abs(oldVal.humidity - newVal.humidity) > THRESHOLD_HUM;

  const lightChanged =
    Math.abs(oldVal.light - newVal.light) > THRESHOLD_LIGHT;

  const gpsChanged =
    Math.abs(oldVal.gps.lat - newVal.gps.lat) > THRESHOLD_GPS ||
    Math.abs(oldVal.gps.lng - newVal.gps.lng) > THRESHOLD_GPS;

  return tempChanged || humChanged || lightChanged || gpsChanged;
}

// ---------- MQTT CONNECT ----------
client.on("connect", () => {
  console.log("✅ Edge Gateway MQTT connected");
  client.subscribe(TOPIC, (err) => {
    if (!err) console.log("📡 Subscribed to", TOPIC);
  });
});

// ---------- MQTT MESSAGE ----------
client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { lotId, value } = data;

    // 🔍 Intelligent filtering
    if (!hasChanged(lastValues[lotId], value)) {
      console.log(`⚠️ ${lotId} → no significant change`);
      return;
    }

    // 💾 Save to MongoDB
    const saved = await SensorData.create({
      lotId,
      value
    });

    console.log(`✅ ${lotId} → data saved`);

    // 📡 Realtime frontend
    io.emit("sensorData", saved);

    // 🔁 Update cache
    lastValues[lotId] = value;

  } catch (err) {
    console.error("❌ Edge Gateway error:", err.message);
  }
});

export default client;
