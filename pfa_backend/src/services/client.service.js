import mqtt from "mqtt";
import SensorData from "../models/SensorData.js";
import {io} from "../../server.js";

const client = mqtt.connect("mqtt://192.168.1.182:1883");

client.on("connect", () => {
  console.log("✅ MQTT connected");
  client.subscribe("sensors/data", (err) => {
    if (err) console.error("❌ Subscribe failed", err);
    else console.log("📡 Subscribed to sensors/data");
  });
});

client.on("message", async (topic, message) => {
  try {
    const data = JSON.parse(message.toString());

    const saved = await SensorData.create({
      sensor: data.sensor,
      value: data.value,
    });
    
    console.log("💾 SensorData saved to Atlas:", saved);
    io.emit("sensorData",saved);
    

  } catch (err) {
    console.error("❌ Failed to save SensorData:", err);
  }
});


export default client;
