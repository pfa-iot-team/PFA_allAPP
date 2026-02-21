import mqtt from "mqtt";

const MQTT_BROKER = "mqtt://192.168.1.182:1883";
const TOPIC = "pfa/sensor1";

const client = mqtt.connect(MQTT_BROKER);

client.on("connect", () => {
  console.log("✅ Connected to MQTT broker");

  const testData = {
    lotId: 1,
    product: "69791dd78e45f3dad37e8c26", // real ObjectId from Products collection
    value: {
      temperature: 300,
      humidity: 50,
      light: 1500,
      gps: { lat: 12.345, lng: 67.890 }
    }
  };

  client.publish(TOPIC, JSON.stringify(testData), {}, (err) => {
    if (err) console.error("❌ Publish error:", err.message);
    else console.log("📩 Test message sent!");
    client.end();
  });
});

client.on("error", (err) => {
  console.error("❌ MQTT connection error:", err.message);
  client.end();
});