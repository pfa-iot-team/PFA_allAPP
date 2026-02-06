import mqtt from "mqtt";

const client = mqtt.connect("mqtt://localhost:1883");

client.on("connect", () => {
  console.log("🤖 Fake sensor connected");

  setInterval(() => {
    const data = {
      sensorId: "6977d30c6cc377823f9ab9b6",
      value: {
        temperature: Math.floor(Math.random() * 10 + 20),
        humidity: Math.floor(Math.random() * 20 + 40)
      }
    };

    client.publish("pfa/sensor1", JSON.stringify(data));
    console.log("📤 Sent:", data);
  }, 5000);
});