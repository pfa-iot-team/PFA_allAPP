const mqtt = require("mqtt");

// ✅ Connexion MongoDB (déjà définie chez toi)
require("../config/db");
const SensorData = require("../models/SensorData");

// ---------- CONFIG MQTT ----------
const MQTT_BROKER = "mqtt://localhost:1883"; // adapte si besoin
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

// ---------- MÉMOIRE DES DERNIÈRES VALEURS ----------
const lastValues = {}; // { lotId: value }

// ---------- SEUILS MINIMAUX ----------
const THRESHOLD_TEMP = 0.1;      // °C
const THRESHOLD_HUM = 0.1;       // %
const THRESHOLD_GPS = 0.00001;   // latitude / longitude

// ---------- FONCTION : DÉTECTION DE CHANGEMENT ----------
function hasChanged(oldVal, newVal) {
  if (!oldVal) return true; // première mesure → sauvegarde

  const tempChanged =
    Math.abs(oldVal.temperature - newVal.temperature) > THRESHOLD_TEMP;

  const humChanged =
    Math.abs(oldVal.humidity - newVal.humidity) > THRESHOLD_HUM;

  const gpsChanged =
    Math.abs(oldVal.gps.lat - newVal.gps.lat) > THRESHOLD_GPS ||
    Math.abs(oldVal.gps.lng - newVal.gps.lng) > THRESHOLD_GPS;

  return tempChanged || humChanged || gpsChanged;
}

// ---------- CONNEXION MQTT ----------
client.on("connect", () => {
  console.log("✅ Edge Gateway connecté au broker MQTT");
  client.subscribe(TOPIC, (err) => {
    if (!err) console.log("✅ Abonné au topic :", TOPIC);
  });
});

// ---------- RÉCEPTION DES DONNÉES ----------
client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { lotId, value } = data;

    // 🔍 Filtrage : si toutes les valeurs sont identiques
    if (!hasChanged(lastValues[lotId], value)) {
      console.log(`⚠️ ${lotId} → valeurs identiques, ignoré`);
      return;
    }

    // ✅ Sauvegarde EXACTE de la structure envoyée
    const newData = new SensorData({
      lotId: lotId,
      value: value
    });

    await newData.save();
    console.log(`✅ ${lotId} → nouvelle valeur sauvegardée`);

    // 🔁 Mise à jour de la dernière valeur
    lastValues[lotId] = value;

  } catch (err) {
    console.error("❌ Erreur Edge Gateway :", err.message);
  }
});