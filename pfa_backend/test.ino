#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <TinyGPSPlus.h>

// --- WiFi & MQTT ---
const char* ssid = "Tunisie_Telecom-2.4G-05CB";
const char* password = "Wbd0bd2068";
const char* mqtt_server = "192.168.1.182"; // ex: 192.168.1.100

WiFiClient espClient;
PubSubClient client(espClient);

// --- Capteur DHT ---
#define DHTPIN 4
#define DHTTYPE DHT22
DHT dht(DHTPIN, DHTTYPE);

// --- GPS ---
HardwareSerial gpsSerial(2); // RX2, TX2
TinyGPSPlus gps;

// --- Fonctions WiFi & MQTT ---
void setup_wifi() {
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  Serial.println("WiFi connecté");
}

void reconnect() {
  while (!client.connected()) {
    if (client.connect("ESP32Client")) Serial.println("Connecté au broker MQTT");
    else delay(2000);
  }
}

// --- Envoyer les données ---
void sendMQTT(float temp, float hum, double lat, double lng) {
  if (!client.connected()) reconnect();
  client.loop();

  String payload = "{";
  payload += "\"sensorId\":\"ESP32_001\",";
  payload += "\"value\":{";
  payload += "\"temperature\":" + String(temp) + ",";
  payload += "\"humidity\":" + String(hum) + ",";
  payload += "\"gps\":{\"lat\":" + String(lat) + ",\"lng\":" + String(lng) + "}";
  payload += "}}";

  client.publish("pfa/sensor1", payload.c_str());
  Serial.println("📤 Envoyé : " + payload);
}

// --- Setup ---
void setup() {
  Serial.begin(115200);
  setup_wifi();
  client.setServer(mqtt_server, 1883);
  dht.begin();
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17); // RX, TX
}

// --- Loop ---
void loop() {
  // Lecture DHT
  float temp = dht.readTemperature();
  float hum = dht.readHumidity();

  // Lecture GPS
  while (gpsSerial.available() > 0) {
    gps.encode(gpsSerial.read());
  }
  double lat = gps.location.isValid() ? gps.location.lat() : 0.0;
  double lng = gps.location.isValid() ? gps.location.lng() : 0.0;

  // Envoyer les données réelles
  sendMQTT(temp, hum, lat, lng);

  delay(5000); // toutes les 5 sec
}
