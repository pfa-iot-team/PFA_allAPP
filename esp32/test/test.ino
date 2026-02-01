#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <TinyGPSPlus.h>

// --- WiFi & MQTT ---
const char* ssid = "Tunisie_Telecom-2.4G-05CB";
const char* password = "Wbd0bd2068";
const char* mqtt_server = "192.168.1.182"; // IP of your PC / broker

WiFiClient espClient;
PubSubClient client(espClient);

// --- DHT sensor setup ---
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// --- GPS setup ---
TinyGPSPlus gps;

// --- Send MQTT data function ---
void sendData(float temp, float hum, double lat, double lng) {
  if (!client.connected()) {
    while (!client.connected()) {
      client.connect("ESP32Client");
    }
  }
  client.loop();

  String payload = "{";
  payload += "\"sensorId\":\"ESP32_001\",";
  payload += "\"value\":{";
  payload += "\"temperature\":" + String(temp) + ",";
  payload += "\"humidity\":" + String(hum) + ",";
  payload += "\"gps\":{\"lat\":" + String(lat) + ",\"lng\":" + String(lng) + "}";
  payload += "}}";

  client.publish("pfa/sensor1", payload.c_str());
}

// --- Setup function ---
void setup() {
  Serial.begin(115200);

  // WiFi connection
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected to WiFi");

  // MQTT connection
  client.setServer(mqtt_server, 1883);

  // DHT init
  dht.begin();
}

// --- Loop function ---
void loop() {
  // Read sensors
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();
  double lat = 0.0; // replace with gps.latitude.value() if GPS connected
  double lng = 0.0; // replace with gps.longitude.value() if GPS connected

  // Send MQTT data
  sendData(temp, hum, lat, lng);

  delay(5000); // send every 5 seconds
}
