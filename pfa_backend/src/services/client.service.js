// services/mqtt.service.js
import mqtt from "mqtt";
import mongoose from "mongoose";
import SensorData from "../models/SensorData.js";
import Alert from "../models/Alert.js";
import { io } from "../../server.js";
import "../config/db.js";
import Seuil from "../models/Seuil.js";
import blockchainService from "./blockchain.service.js";

const MQTT_BROKER = "mqtt://10.17.158.134:1883";
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

const lastValues = {};

function hasChanged(oldVal, newVal) {
  if (!oldVal) return true;
  if (!newVal) return true;

  const tempChanged  = oldVal.temperature !== newVal.temperature;
  const humChanged   = oldVal.humidity    !== newVal.humidity;
  const lightChanged = oldVal.light       !== newVal.light;
  const gpsChanged   =
    oldVal.gps.lat !== newVal.gps.lat ||
    oldVal.gps.lng !== newVal.gps.lng;

  return tempChanged || humChanged || lightChanged || gpsChanged;
}

async function getGlobalSeuilForLot(lotId) {
  try {
    const seuils = await Seuil.find({ lotId });

    if (!seuils || seuils.length === 0) {
      console.log(`⚠️ No seuil found for lotId: ${lotId}`);
      return null;
    }

    if (seuils.length === 1) return seuils[0];

    const global = seuils.reduce(
      (acc, s) => ({
        TempLow:   Math.min(acc.TempLow,   s.TempLow   ?? Infinity),
        TempHigh:  Math.max(acc.TempHigh,  s.TempHigh  ?? -Infinity),
        HumLow:    Math.min(acc.HumLow,    s.HumLow    ?? Infinity),
        HumHigh:   Math.max(acc.HumHigh,   s.HumHigh   ?? -Infinity),
        LightLow:  Math.min(acc.LightLow,  s.LightLow  ?? Infinity),
        LightHigh: Math.max(acc.LightHigh, s.LightHigh ?? -Infinity),
      }),
      {
        TempLow:   Infinity,
        TempHigh:  -Infinity,
        HumLow:    Infinity,
        HumHigh:   -Infinity,
        LightLow:  Infinity,
        LightHigh: -Infinity,
      }
    );

    return global;
  } catch (err) {
    console.error("❌ Error fetching global seuil:", err.message);
    return null;
  }
}

client.on("connect", () => {
  console.log("✅ MQTT connected");
  client.subscribe(TOPIC, (err) => {
    if (err) console.error("❌ MQTT subscribe error:", err.message);
    else console.log("📡 Subscribed to", TOPIC);
  });
});

client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());
    const { lotId, value, product } = data;

    if (
      !value ||
      value.temperature == null ||
      value.humidity    == null ||
      value.light       == null ||
      !value.gps        ||
      value.gps.lat     == null ||
      value.gps.lng     == null
    ) {
      console.log(`⚠️ ${lotId || "unknown"} → invalid reading`);
      return;
    }

    if (!hasChanged(lastValues[lotId], value)) {
      console.log(`⚠️ ${lotId} → no change`);
      return;
    }

    const saved = await SensorData.create({ lotId, value, product });
    console.log(`✅ ${lotId} → data saved`);
    io.emit("sensorData", saved);
    lastValues[lotId] = value;

    const globalSeuil = await getGlobalSeuilForLot(lotId);

    if (!globalSeuil) {
      console.log(`⚠️ ${lotId} → no seuil found, skipping alert check`);
      return;
    }

    let alertType      = null;
    let alertValue     = null;
    let alertThreshold = null;

    const temp  = Number(value.temperature);
    const hum   = Number(value.humidity);
    const light = Number(value.light);

    if (!isNaN(temp)) {
      if (globalSeuil.TempHigh != null && temp > globalSeuil.TempHigh) {
        alertType      = "TEMP_HIGH";
        alertValue     = temp;
        alertThreshold = globalSeuil.TempHigh;
      } else if (globalSeuil.TempLow != null && temp < globalSeuil.TempLow) {
        alertType      = "TEMP_LOW";
        alertValue     = temp;
        alertThreshold = globalSeuil.TempLow;
      }
    }

    if (!alertType && !isNaN(hum)) {
      if (globalSeuil.HumHigh != null && hum > globalSeuil.HumHigh) {
        alertType      = "HUM_HIGH";
        alertValue     = hum;
        alertThreshold = globalSeuil.HumHigh;
      } else if (globalSeuil.HumLow != null && hum < globalSeuil.HumLow) {
        alertType      = "HUM_LOW";
        alertValue     = hum;
        alertThreshold = globalSeuil.HumLow;
      }
    }

    if (!alertType && !isNaN(light)) {
      if (globalSeuil.LightHigh != null && light > globalSeuil.LightHigh) {
        alertType      = "LIGHT_HIGH";
        alertValue     = light;
        alertThreshold = globalSeuil.LightHigh;
      } else if (globalSeuil.LightLow != null && light < globalSeuil.LightLow) {
        alertType      = "LIGHT_LOW";
        alertValue     = light;
        alertThreshold = globalSeuil.LightLow;
      }
    }

    if (alertType) {
      console.log(
        `🚨 ${lotId} → ${alertType} | value=${alertValue} threshold=${alertThreshold}`
      );

      const existing = await Alert.findOne({
        lot:    lotId,
        type:   alertType,
        status: "OPEN",
      });

      if (existing) {
        console.log(`⚠️ Alert already exists (not duplicated): ${alertType}`);
        return;
      }

      let blockchainResult = null;

      try {
        blockchainResult = await blockchainService.storeAlert({
          lot:       lotId,
          type:      alertType,
          value:     Math.round(alertValue     * 100),
          threshold: Math.round(alertThreshold * 100),
        });

        console.log(
          `✅ Blockchain stored → alertId=${blockchainResult.alertId} ` +
          `txHash=${blockchainResult.blockchainTxHash}`
        );
      } catch (bcErr) {
        console.error("❌ Blockchain store failed:", bcErr.message);
      }

      const alert = await Alert.create({
        lot:               lotId,
        type:              alertType,
        value:             alertValue,
        threshold:         alertThreshold,
        status:            "OPEN",
        blockchainAlertId: blockchainResult?.alertId           ?? null,
        blockchainHash:    blockchainResult?.blockchainHash     ?? null,
        blockchainTxHash:  blockchainResult?.blockchainTxHash   ?? null,
        blockNumber:       blockchainResult?.blockNumber         ?? null,
      });

      console.log(`✅ ALERT CREATED: ${alertType} (MongoDB _id=${alert._id})`);
      io.emit("newAlert", alert);

    } else {
      console.log(`ℹ️ ${lotId} → all values normal`);
    }

  } catch (err) {
    console.error("❌ MQTT message error:", err);
  }
});

export default client;
