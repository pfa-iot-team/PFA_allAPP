#include <WiFi.h>
#include <PubSubClient.h>
#include <DHT.h>
#include <TinyGPSPlus.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

// ================= OLED =================
#define SCREEN_WIDTH 128
#define SCREEN_HEIGHT 64
#define OLED_RESET -1
Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);

// ================= WIFI =================
const char* ssid = "Tunisie_Telecom-2.4G-05CB";
const char* password = "Wbd0bd2068";

// ================= MQTT =================
const char* mqtt_server = "192.168.1.182";
const int mqtt_port = 1883;
const char* mqtt_topic = "pfa/sensor1";

const char* LOT_ID = "ESP32_001";

WiFiClient espClient;
PubSubClient client(espClient);

// ================= DHT =================
#define DHTPIN 4
#define DHTTYPE DHT11
DHT dht(DHTPIN, DHTTYPE);

// ================= LDR (ANALOG) =================
#define LDR_PIN 34   // ⚠️ CONNECTED TO AO

// ================= GPS =================
HardwareSerial gpsSerial(2);
TinyGPSPlus gps;

// ================= WIFI =================
void setup_wifi() {
  WiFi.begin(ssid, password);
  while (WiFi.status() != WL_CONNECTED) delay(500);
}

// ================= MQTT =================
void reconnect() {
  while (!client.connected()) {
    client.connect("ESP32Client");
    delay(1000);
  }
}

// ================= SEND MQTT =================
void sendMQTT(float temp, float hum, int light, double lat, double lng) {
  if (!client.connected()) reconnect();
  client.loop();

  String payload = "{";
  payload += "\"lotId\":\"" + String(LOT_ID) + "\",";
  payload += "\"value\":{";
  payload += "\"temperature\":" + String(temp) + ",";
  payload += "\"humidity\":" + String(hum) + ",";
  payload += "\"light\":" + String(light) + ",";
  payload += "\"gps\":{";
  payload += "\"lat\":" + String(lat, 6) + ",";
  payload += "\"lng\":" + String(lng, 6);
  payload += "}}}";

  client.publish(mqtt_topic, payload.c_str());
}

// ================= SETUP =================
void setup() {
  Serial.begin(115200);

  // ✅ ADC CONFIG (CRITICAL)
  analogReadResolution(12);        // 0 – 4095
  analogSetAttenuation(ADC_11db);  // 0 – 3.3V

  setup_wifi();
  client.setServer(mqtt_server, mqtt_port);

  dht.begin();
  gpsSerial.begin(9600, SERIAL_8N1, 16, 17);

  // OLED
  Wire.begin(21, 22);
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  display.clearDisplay();
  display.setTextSize(1);
  display.setTextColor(SSD1306_WHITE);
}

// ================= LOOP =================
void loop() {
  float temp = dht.readTemperature();
  float hum  = dht.readHumidity();

  // ✅ REAL LIGHT VALUE (0–4095)
  int lightValue = analogRead(LDR_PIN);

  while (gpsSerial.available()) {
    gps.encode(gpsSerial.read());
  }

  double lat = gps.location.isValid() ? gps.location.lat() : 0.0;
  double lng = gps.location.isValid() ? gps.location.lng() : 0.0;

  sendMQTT(temp, hum, lightValue, lat, lng);

  // ===== OLED =====
  display.clearDisplay();
  display.setCursor(0, 0);

  display.println("ESP32 SENSOR DATA");
  display.println("----------------");
  display.print("Temp: "); display.print(temp); display.println(" C");
  display.print("Hum : "); display.print(hum);  display.println(" %");
  display.print("Light: "); display.println(lightValue);
  display.print("Lat: "); display.println(lat, 4);
  display.print("Lng: "); display.println(lng, 4);

  display.display();
  delay(5000);
}
