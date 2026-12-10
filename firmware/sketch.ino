#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>
#include <Keypad.h>
#include <Adafruit_NeoPixel.h>
#include <ESP32Servo.h>
#include <esp_task_wdt.h>
#include <esp_idf_version.h>

// ============================================================================
// CẤU HÌNH MẠNG WI-FI & EMQX CLOUD SERVERLESS (Hướng 1: MQTTS TLS cổng 8883)
// ============================================================================
const char* WIFI_SSID     = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";
const char* MQTT_BROKER   = "yfdc22a2.ala.asia-southeast1.emqxsl.com"; // EMQX Cloud Serverless Host
const int   MQTT_PORT     = 8883;                                       // Cổng MQTTS TLS bắt buộc
const char* DEVICE_CODE   = "ESP32_SH_01";
const char* MQTT_USER     = "esp32_sh_01";
const char* MQTT_PASS     = "REPLACE_WITH_EMQX_ESP32_PASSWORD";         // Điền mật khẩu đã tạo trên EMQX Auth

// Tùy chọn: Bật (1) nếu muốn test mở cửa cục bộ với PIN "2580" khi Broker chưa online
#define ENABLE_OFFLINE_PIN_FALLBACK 0
const char* OFFLINE_FALLBACK_PIN = "2580";

// ============================================================================
// ĐỊNH NGHĨA CHÂN KẾT NỐI GPIO (Khớp 100% firmware/diagram.json)
// ============================================================================
#define PIN_I2C_SDA   21
#define PIN_I2C_SCL   22
#define PIN_DHT       26
#define PIN_TRIG      19
#define PIN_ECHO      18
#define PIN_SOIL_ADC  34  // ADC1_CH6 (Input-only, an toàn khi bật Wi-Fi)
#define PIN_PM25_ADC  35  // ADC1_CH7 (Input-only, an toàn khi bật Wi-Fi)
#define PIN_UPS_ADC   32  // ADC1_CH4 (An toàn khi bật Wi-Fi)
#define PIN_GAS_ADC   36  // VP / ADC1_CH0 (Input-only, MQ2 Gas/Khói an toàn Wi-Fi)
#define PIN_DOOR_1    25  // Slide Switch 1 (INPUT_PULLUP: LOW = Đóng, HIGH = Mở)
#define PIN_DOOR_2    27  // Slide Switch 2 (INPUT_PULLUP: LOW = Đóng, HIGH = Mở)
#define PIN_RELAY     23  // Relay Module 1-Channel (Active HIGH)
#define PIN_NEOPIXEL  2   // WS2812B NeoPixel RGB Light (Nhóm 1: Dimming + Color Mode)
#define PIN_SERVO     15  // Servo Motor 0..180° (Nhóm 4: Rèm / Cổng 0..100%)

// ============================================================================
// CẤU HÌNH KEYPAD 3x4 TRÊN WOKWI MEMBRANE KEYPAD 4x4 (C4 bỏ trống)
// ============================================================================
const byte ROWS = 4;
const byte COLS = 3;
char keys[ROWS][COLS] = {
  {'1', '2', '3'},
  {'4', '5', '6'},
  {'7', '8', '9'},
  {'*', '0', '#'}
};
byte rowPins[ROWS] = {13, 14, 16, 17};
byte colPins[COLS] = {33, 4, 5};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// ============================================================================
// NGƯỠNG VẬN HÀNH & CHU KỲ TÁC VỤ
// ============================================================================
const int   SOIL_DRY_THRESHOLD      = 30;    // < 30% tự bật bơm
const int   SOIL_WET_THRESHOLD      = 45;    // >= 45% tự tắt bơm (Hysteresis)
const int   PM25_ALERT_THRESHOLD    = 150;   // > 150 ug/m3 cảnh báo không khí ô nhiễm
const int   GAS_ALERT_THRESHOLD     = 600;   // > 600 ppm cảnh báo rò rỉ Gas / Khói
const int   GAS_RECOVER_THRESHOLD   = 450;   // <= 450 ppm phục hồi bình thường
const float UPS_LOW_THRESHOLD_V       = 3.30f; // < 3.3V cảnh báo mất điện lưới
const float UPS_RECOVER_THRESHOLD_V   = 3.60f; // >= 3.6V phục hồi bình thường
const float TEMP_ALERT_THRESHOLD_C    = 38.0f; // > 38.0 C cảnh báo nhiệt độ cao
const float TEMP_RECOVER_THRESHOLD_C  = 34.0f; // <= 34.0 C phục hồi bình thường
const unsigned long TELEMETRY_INTERVAL_MS     = 2500;
const unsigned long TELEMETRY_MIN_INTERVAL_MS = 800;
const unsigned long KEYPAD_LOCKOUT_MS         = 30000;
const unsigned long UNLOCK_RELAY_MS           = 5000;

// ============================================================================
// CẤU TRÚC DỮ LIỆU DÙNG CHUNG & ĐỒNG BỘ FREERTOS
// ============================================================================
struct SystemState {
  float temperature;
  float humidity;
  int   pm25;
  int   soilMoisture;
  float distanceCm;
  float upsVoltage;
  int   gasPpm;
  bool  door1Open;
  bool  door2Open;
  bool  relayState;
  bool  manualRelayOverride;
  bool  securityArmed;
  bool  lightOn;
  uint8_t lightBrightness; // 0..100
  char  lightMode[12];     // WARM | NEUTRAL | COOL
  uint8_t shadePercent;    // 0..100
  bool  wifiConnected;
  bool  mqttConnected;
  bool  relayStateDirty;
  bool  securityStateDirty;
  bool  lightStateDirty;
  bool  shadeStateDirty;
  bool  telemetryDirty;
  char  pinBuffer[5];
  uint8_t pinLen;
  uint8_t offlineFailCount;
  unsigned long keypadLockedUntil;
  unsigned long relayAutoOffAt;
  char  oledStatusMsg[22];
  unsigned long oledStatusUntil;
};

struct AlertEvent {
  char type[24];
  char severity[12];
  char message[112];
};

struct PinVerifyReq {
  char pinCode[8];
};

SystemState g_state = {
  28.5f, 65.0f, 58, 55, 120.0f, 3.9f, 220,
  false, false, false, false, true,
  false, 80, "NEUTRAL", 0,
  false, false, false, false, false, false,
  "", 0, 0, 0, 0, "", 0
};

SemaphoreHandle_t xSensorMutex = NULL;
QueueHandle_t     xAlertQueue  = NULL;
QueueHandle_t     xPinQueue    = NULL;

DHT dht(PIN_DHT, DHT22);
Adafruit_SSD1306 display(128, 64, &Wire, -1);
Adafruit_NeoPixel neoPixel(1, PIN_NEOPIXEL, NEO_GRB + NEO_KHZ800);
Servo shadeServo;
WiFiClientSecure espClient;
PubSubClient mqtt(espClient);

// ============================================================================
// HÀM PHỤ TRỢ (Yêu cầu caller đã giữ xSensorMutex khi cập nhật g_state)
// ============================================================================
void setOledBannerLocked(const char* msg, unsigned long durationMs) {
  strncpy(g_state.oledStatusMsg, msg, sizeof(g_state.oledStatusMsg) - 1);
  g_state.oledStatusMsg[sizeof(g_state.oledStatusMsg) - 1] = '\0';
  g_state.oledStatusUntil = millis() + durationMs;
}

void applyRelayLocked(bool state, bool manualOverride) {
  g_state.relayState = state;
  g_state.manualRelayOverride = manualOverride;
  digitalWrite(PIN_RELAY, state ? HIGH : LOW);
  g_state.relayStateDirty = true;
}

void applyLightLocked(bool on, int brightness, const char* mode) {
  int bri = constrain(brightness, 0, 100);
  const char* normalizedMode = "NEUTRAL";
  if (mode && (strcmp(mode, "WARM") == 0 || strcmp(mode, "warm") == 0)) {
    normalizedMode = "WARM";
  } else if (mode && (strcmp(mode, "COOL") == 0 || strcmp(mode, "cool") == 0)) {
    normalizedMode = "COOL";
  }

  g_state.lightOn = on;
  g_state.lightBrightness = (uint8_t)bri;
  strncpy(g_state.lightMode, normalizedMode, sizeof(g_state.lightMode) - 1);
  g_state.lightMode[sizeof(g_state.lightMode) - 1] = '\0';
  g_state.lightStateDirty = true;

  if (!on || bri == 0) {
    neoPixel.setPixelColor(0, 0);
  } else {
    uint8_t baseR = 255, baseG = 244, baseB = 220; // NEUTRAL
    if (strcmp(normalizedMode, "WARM") == 0) {
      baseR = 255; baseG = 170; baseB = 60;
    } else if (strcmp(normalizedMode, "COOL") == 0) {
      baseR = 200; baseG = 235; baseB = 255;
    }
    uint8_t r = (uint8_t)((baseR * bri) / 100);
    uint8_t g = (uint8_t)((baseG * bri) / 100);
    uint8_t b = (uint8_t)((baseB * bri) / 100);
    neoPixel.setPixelColor(0, neoPixel.Color(r, g, b));
  }
  neoPixel.show();
}

void applyShadeLocked(int percent) {
  int pct = constrain(percent, 0, 100);
  g_state.shadePercent = (uint8_t)pct;
  g_state.shadeStateDirty = true;
  int angle = map(pct, 0, 100, 0, 180);
  shadeServo.write(angle);
}

void enqueueAlert(const char* type, const char* severity, const char* msg) {
  AlertEvent ev;
  strncpy(ev.type, type, sizeof(ev.type) - 1);
  ev.type[sizeof(ev.type) - 1] = '\0';
  strncpy(ev.severity, severity, sizeof(ev.severity) - 1);
  ev.severity[sizeof(ev.severity) - 1] = '\0';
  strncpy(ev.message, msg, sizeof(ev.message) - 1);
  ev.message[sizeof(ev.message) - 1] = '\0';
  xQueueSendToBack(xAlertQueue, &ev, 0);
}

// ============================================================================
// MQTT CALLBACK (Chạy trong ngữ cảnh TaskCloudSync trên Core 0)
// ============================================================================
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  JsonDocument doc;
  DeserializationError err = deserializeJson(doc, payload, length);
  if (err) {
    Serial.printf("[MQTT] JSON parse error on %s: %s\n", topic, err.c_str());
    return;
  }

  String t(topic);
  Serial.printf("[MQTT RX] %s\n", topic);

  if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
    if (t.endsWith("/cmd/relay")) {
      bool target = doc["relayState"] | false;
      bool manualOverride = target ? (doc["manualOverride"] | true) : false;
      g_state.relayAutoOffAt = 0; // Hủy hẹn giờ mở cửa nếu nhận lệnh tay mới
      applyRelayLocked(target, manualOverride);
      g_state.telemetryDirty = true;
      setOledBannerLocked(target ? "CMD: RELAY ON" : "CMD: RELAY OFF", 2500);
      Serial.printf("[RELAY] Remote -> %s (override=%d)\n", target ? "ON" : "OFF", manualOverride);
    } else if (t.endsWith("/cmd/security")) {
      bool armed = doc["securityArmed"] | true;
      g_state.securityArmed = armed;
      g_state.securityStateDirty = true;
      setOledBannerLocked(armed ? "SEC: ARMED" : "SEC: DISARMED", 2500);
      Serial.printf("[SECURITY] Remote -> %s\n", armed ? "ARMED" : "DISARMED");
    } else if (t.endsWith("/cmd/light")) {
      bool on = doc["lightOn"].is<bool>() ? doc["lightOn"].as<bool>() : g_state.lightOn;
      int bri = doc["brightness"].is<int>() ? doc["brightness"].as<int>() : (int)g_state.lightBrightness;
      const char* mode = doc["mode"] | g_state.lightMode;
      applyLightLocked(on, bri, mode);
      setOledBannerLocked(on ? "CMD: LIGHT ON" : "CMD: LIGHT OFF", 2500);
      Serial.printf("[LIGHT] Remote -> on=%d bri=%d%% mode=%s\n", on, g_state.lightBrightness, g_state.lightMode);
    } else if (t.endsWith("/cmd/shade")) {
      int pct = doc["shadePercent"].is<int>() ? doc["shadePercent"].as<int>() : (int)g_state.shadePercent;
      applyShadeLocked(pct);
      char msg[22];
      snprintf(msg, sizeof(msg), "SHADE: %d%%", g_state.shadePercent);
      setOledBannerLocked(msg, 2500);
      Serial.printf("[SHADE] Remote -> %d%%\n", g_state.shadePercent);
    } else if (t.endsWith("/keypad/response")) {
      bool ok = doc["authenticated"] | false;
      bool locked = doc["locked"] | false;
      if (ok) {
        g_state.securityArmed = false;
        g_state.securityStateDirty = true;
        applyRelayLocked(true, true);
        g_state.relayAutoOffAt = millis() + UNLOCK_RELAY_MS;
        setOledBannerLocked("ACCESS GRANTED", 3000);
        Serial.println("[KEYPAD] ACCESS GRANTED -> Disarmed & Relay ON 5s");
      } else if (locked) {
        g_state.keypadLockedUntil = millis() + KEYPAD_LOCKOUT_MS;
        setOledBannerLocked("LOCKED 30 SECONDS!", 3000);
        Serial.println("[KEYPAD] LOCKED 30s due to 3 failed attempts");
      } else {
        setOledBannerLocked("WRONG PIN - RETRY", 2500);
        Serial.println("[KEYPAD] WRONG PIN");
      }
    }
    xSemaphoreGive(xSensorMutex);
  }
}

// ============================================================================
// TASK 1 (CORE 1): QUÉT KEYPAD 3x4, CÔNG TẮC 2 CỬA & HẸN GIỜ KHÓA CỬA (50ms)
// ============================================================================
void TaskFastIO(void* pvParameters) {
  bool lastDoor1 = (digitalRead(PIN_DOOR_1) == HIGH);
  bool lastDoor2 = (digitalRead(PIN_DOOR_2) == HIGH);

  for (;;) {
    bool d1 = (digitalRead(PIN_DOOR_1) == HIGH);
    bool d2 = (digitalRead(PIN_DOOR_2) == HIGH);
    char key = keypad.getKey();
    unsigned long now = millis();

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(15)) == pdTRUE) {
      g_state.door1Open = d1;
      g_state.door2Open = d2;

      // Tự động đóng Relay sau 5s mở cửa bằng Keypad
      if (g_state.relayAutoOffAt > 0 && now >= g_state.relayAutoOffAt) {
        g_state.relayAutoOffAt = 0;
        applyRelayLocked(false, false);
        setOledBannerLocked("DOOR RELOCKED", 2000);
        Serial.println("[RELAY] Auto relock after 5s");
      }

      // Phát hiện mở cửa trái phép cho cả 2 cửa khi đang Armed -> kích Relay còi/đèn
      if (g_state.securityArmed) {
        if (d1 && !lastDoor1) {
          applyRelayLocked(true, true);
          enqueueAlert("INTRUSION", "CRITICAL", "Canh bao: Cua chinh (Hall 1) mo trai phep!");
          setOledBannerLocked("ALERT: DOOR 1 OPEN!", 3000);
          Serial.println("[ALERT] Intrusion detected on Door 1 -> Relay Alarm ON");
        }
        if (d2 && !lastDoor2) {
          applyRelayLocked(true, true);
          enqueueAlert("INTRUSION", "CRITICAL", "Canh bao: Cua so (Hall 2) mo trai phep!");
          setOledBannerLocked("ALERT: DOOR 2 OPEN!", 3000);
          Serial.println("[ALERT] Intrusion detected on Door 2 -> Relay Alarm ON");
        }
      }

      // Xử lý phím Keypad 3x4 (không nghẽn)
      if (key) {
        if (now < g_state.keypadLockedUntil) {
          setOledBannerLocked("KEYPAD LOCKED!", 1500);
        } else if (key == '*') {
          g_state.pinLen = 0;
          g_state.pinBuffer[0] = '\0';
          setOledBannerLocked("PIN CLEARED", 1000);
        } else if (key == '#') {
          if (g_state.pinLen == 4) {
            if (g_state.mqttConnected) {
              PinVerifyReq req;
              strncpy(req.pinCode, g_state.pinBuffer, sizeof(req.pinCode));
              xQueueSendToBack(xPinQueue, &req, 0);
              setOledBannerLocked("VERIFYING PIN...", 2000);
              Serial.println("[KEYPAD] Sent PIN to Broker for verification");
            } else if (ENABLE_OFFLINE_PIN_FALLBACK) {
              if (strcmp(g_state.pinBuffer, OFFLINE_FALLBACK_PIN) == 0) {
                g_state.offlineFailCount = 0;
                g_state.securityArmed = false;
                g_state.securityStateDirty = true;
                applyRelayLocked(true, true);
                g_state.relayAutoOffAt = now + UNLOCK_RELAY_MS;
                setOledBannerLocked("ACCESS GRANTED", 3000);
              } else {
                g_state.offlineFailCount++;
                if (g_state.offlineFailCount >= 3) {
                  g_state.offlineFailCount = 0;
                  g_state.keypadLockedUntil = now + KEYPAD_LOCKOUT_MS;
                  setOledBannerLocked("LOCKED 30 SECONDS!", 3000);
                } else {
                  setOledBannerLocked("WRONG PIN (LOCAL)", 2000);
                }
              }
            } else {
              setOledBannerLocked("BROKER OFFLINE!", 2000);
              Serial.println("[KEYPAD] Cannot verify PIN: MQTT Broker offline");
            }
          } else {
            setOledBannerLocked("NEED 4 DIGITS", 1500);
          }
          g_state.pinLen = 0;
          g_state.pinBuffer[0] = '\0';
        } else if (key >= '0' && key <= '9' && g_state.pinLen < 4) {
          g_state.pinBuffer[g_state.pinLen++] = key;
          g_state.pinBuffer[g_state.pinLen] = '\0';
        }
      }

      xSemaphoreGive(xSensorMutex);
    }

    lastDoor1 = d1;
    lastDoor2 = d2;
    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

// ============================================================================
// TASK 2 (CORE 1): ĐỌC CẢM BIẾN DHT22, HC-SR04, 4x ADC1 (bao gồm Gas MQ2) (2000ms)
// ============================================================================
void TaskSensors(void* pvParameters) {
  bool upsAlertSent  = false;
  bool pm25AlertSent = false;
  bool gasAlertSent  = false;
  bool tempAlertSent = false;

  for (;;) {
    float t = dht.readTemperature();
    float h = dht.readHumidity();

    int rawSoil = analogRead(PIN_SOIL_ADC);
    int rawPM25 = analogRead(PIN_PM25_ADC);
    int rawUPS  = analogRead(PIN_UPS_ADC);
    int rawGas  = analogRead(PIN_GAS_ADC);

    // Đo khoảng cách HC-SR04 (timeout 25ms ~ 4.2m)
    digitalWrite(PIN_TRIG, LOW);
    delayMicroseconds(2);
    digitalWrite(PIN_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(PIN_TRIG, LOW);
    long duration = pulseIn(PIN_ECHO, HIGH, 25000);
    float dist = (duration * 0.0343f) / 2.0f;

    int soilPct = map(rawSoil, 0, 4095, 0, 100);
    int pm25Val = map(rawPM25, 0, 4095, 0, 500);
    float upsV  = (rawUPS / 4095.0f) * 4.2f;
    // Hiệu chỉnh đường đặc tuyến Wokwi MQ2 (ở mức 250ppm mặc định raw ~ 3624 -> ~420ppm an toàn; kéo cao -> 650..1000ppm)
    int gasVal  = constrain(map(rawGas, 3400, 4095, 150, 1000), 0, 1000);

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
      bool changed =
        (!isnan(t) && fabsf(t - g_state.temperature) >= 0.4f) ||
        (!isnan(h) && fabsf(h - g_state.humidity) >= 2.0f) ||
        abs(soilPct - g_state.soilMoisture) >= 2 ||
        abs(pm25Val - g_state.pm25) >= 8 ||
        abs(gasVal - g_state.gasPpm) >= 15 ||
        fabsf(upsV - g_state.upsVoltage) >= 0.08f ||
        (duration > 0 && fabsf(dist - g_state.distanceCm) >= 4.0f);

      int prevSoilPct = g_state.soilMoisture;
      if (!isnan(t)) g_state.temperature = t;
      if (!isnan(h)) g_state.humidity = h;
      g_state.soilMoisture = soilPct;
      g_state.pm25 = pm25Val;
      g_state.upsVoltage = upsV;
      g_state.gasPpm = gasVal;
      if (duration > 0) g_state.distanceCm = dist;
      if (changed) g_state.telemetryDirty = true;

      // Tự động tưới với Hysteresis (< 30% bật, >= 45% luôn tự tắt trừ khi đang báo động xâm nhập)
      bool intrusionActive = g_state.securityArmed && (g_state.door1Open || g_state.door2Open);
      if (g_state.relayAutoOffAt == 0 && !intrusionActive) {
        if (!g_state.manualRelayOverride && soilPct < SOIL_DRY_THRESHOLD && !g_state.relayState) {
          applyRelayLocked(true, false);
          g_state.telemetryDirty = true;
          setOledBannerLocked("AUTO PUMP: ON", 2000);
          Serial.printf("[AUTO] Soil=%d%% < 30%% -> Relay ON\n", soilPct);
        } else if (soilPct >= SOIL_WET_THRESHOLD && g_state.relayState) {
          applyRelayLocked(false, false);
          g_state.telemetryDirty = true;
          setOledBannerLocked("AUTO PUMP: OFF", 2000);
          Serial.printf("[AUTO] Soil=%d%% >= 45%% -> Relay OFF\n", soilPct);
        }
      }

      // Cảnh báo mất điện lưới qua điện áp UPS (có chống gửi lặp)
      if (upsV < UPS_LOW_THRESHOLD_V && !upsAlertSent) {
        enqueueAlert("POWER_LOSS", "HIGH", "Mat dien luoi! He thong dang chay pin du phong UPS.");
        upsAlertSent = true;
        Serial.printf("[ALERT] UPS low voltage: %.2fV\n", upsV);
      } else if (upsV >= UPS_RECOVER_THRESHOLD_V) {
        upsAlertSent = false;
      }

      // Cảnh báo bụi PM2.5 vượt ngưỡng
      if (pm25Val > PM25_ALERT_THRESHOLD && !pm25AlertSent) {
        enqueueAlert("HIGH_PM25", "MEDIUM", "Canh bao: Chi so bui min PM2.5 vuot nguong an toan!");
        pm25AlertSent = true;
        Serial.printf("[ALERT] High PM2.5: %d ug/m3\n", pm25Val);
      } else if (pm25Val <= 120) {
        pm25AlertSent = false;
      }

      // Cảnh báo rò rỉ khí Gas / Khói MQ2 vượt ngưỡng (> 600 ppm)
      if (gasVal > GAS_ALERT_THRESHOLD && !gasAlertSent) {
        enqueueAlert("GAS_LEAK", "CRITICAL", "Canh bao: Phat hien ro ri khi Gas / Khoi nguy hiem!");
        setOledBannerLocked("ALERT: GAS LEAK!", 3000);
        gasAlertSent = true;
        Serial.printf("[ALERT] High Gas MQ2: %d ppm\n", gasVal);
      } else if (gasVal <= GAS_RECOVER_THRESHOLD) {
        gasAlertSent = false;
      }

      // Cảnh báo nhiệt độ phòng cao bất thường (> 38.0 C)
      if (!isnan(t) && t > TEMP_ALERT_THRESHOLD_C && !tempAlertSent) {
        enqueueAlert("HIGH_TEMP", "HIGH", "Canh bao: Nhiet do phong vuot nguong an toan (> 38 C)!");
        setOledBannerLocked("ALERT: HIGH TEMP!", 3000);
        tempAlertSent = true;
        Serial.printf("[ALERT] High Temperature: %.1f C\n", t);
      } else if (!isnan(t) && t <= TEMP_RECOVER_THRESHOLD_C) {
        tempAlertSent = false;
      }

      xSemaphoreGive(xSensorMutex);
    }

    vTaskDelay(pdMS_TO_TICKS(2000));
  }
}

// ============================================================================
// TASK 3 (CORE 1): HIỂN THỊ MÀN HÌNH OLED SSD1306 (500ms)
// ============================================================================
void TaskOLED(void* pvParameters) {
  SystemState snap;
  for (;;) {
    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
      snap = g_state;
      xSemaphoreGive(xSensorMutex);
    }

    unsigned long now = millis();
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);

    display.printf("T:%.1fC H:%.0f%% %s\n",
                   snap.temperature,
                   snap.humidity,
                   snap.mqttConnected ? "MQTT" : (snap.wifiConnected ? "WIFI" : "OFF "));
    display.printf("P:%3d S:%2d%% G:%4d\n", snap.pm25, snap.soilMoisture, snap.gasPpm);
    display.printf("D:%3.0f U:%.1fV Sh:%3d%%\n", snap.distanceCm, snap.upsVoltage, snap.shadePercent);
    display.printf("1:%c 2:%c R:%d L:%3d%%\n",
                   snap.door1Open ? 'O' : 'C',
                   snap.door2Open ? 'O' : 'C',
                   snap.relayState ? 1 : 0,
                   snap.lightOn ? snap.lightBrightness : 0);

    display.drawFastHLine(0, 35, 128, SSD1306_WHITE);
    display.setCursor(0, 41);

    if (now < snap.keypadLockedUntil) {
      unsigned long secLeft = (snap.keypadLockedUntil - now + 999) / 1000;
      display.printf("KEYPAD LOCKED (%lus)", secLeft);
    } else if (snap.pinLen > 0) {
      display.print("PIN: ");
      for (uint8_t i = 0; i < snap.pinLen; i++) display.print('*');
    } else if (now < snap.oledStatusUntil && snap.oledStatusMsg[0] != '\0') {
      display.print(snap.oledStatusMsg);
    } else {
      display.printf("SEC:%s %s", snap.securityArmed ? "ARMED" : "DISARM", snap.lightMode);
    }

    display.setCursor(0, 54);
    display.print("CODE: ");
    display.print(DEVICE_CODE);

    display.display();
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

// ============================================================================
// TASK 4 (CORE 0): WI-FI & ĐỒNG BỘ MQTT BROKER (Non-blocking)
// ============================================================================
void publishRetainedBool(const char* subtopic, const char* key, bool val) {
  JsonDocument doc;
  doc[key] = val;
  char buf[96];
  size_t len = serializeJson(doc, buf, sizeof(buf));
  String fullTopic = String("smarthome/") + DEVICE_CODE + subtopic;
  mqtt.publish(fullTopic.c_str(), (const uint8_t*)buf, len, true);
}

void publishRetainedLight(bool on, uint8_t brightness, const char* mode) {
  JsonDocument doc;
  doc["lightOn"] = on;
  doc["brightness"] = brightness;
  doc["mode"] = mode;
  char buf[128];
  size_t len = serializeJson(doc, buf, sizeof(buf));
  String fullTopic = String("smarthome/") + DEVICE_CODE + "/state/light";
  mqtt.publish(fullTopic.c_str(), (const uint8_t*)buf, len, true);
}

void publishRetainedShade(uint8_t shadePercent) {
  JsonDocument doc;
  doc["shadePercent"] = shadePercent;
  char buf[96];
  size_t len = serializeJson(doc, buf, sizeof(buf));
  String fullTopic = String("smarthome/") + DEVICE_CODE + "/state/shade";
  mqtt.publish(fullTopic.c_str(), (const uint8_t*)buf, len, true);
}

void TaskCloudSync(void* pvParameters) {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  // Kích hoạt TLS cho EMQX Cloud Serverless (:8883) + nới timeout handshake trên mô phỏng Wokwi
  espClient.setInsecure();
  espClient.setHandshakeTimeout(30);
  espClient.setTimeout(15);
  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(1024);
  mqtt.setKeepAlive(15);

  unsigned long lastWifiAttempt = 0;
  unsigned long lastMqttAttempt = 0;
  unsigned long lastTelemetry   = 0;
  bool wasWifiConnected = false;

  AlertEvent ev;
  PinVerifyReq pinReq;

  for (;;) {
    unsigned long now = millis();
    bool wifiOk = (WiFi.status() == WL_CONNECTED);

    if (wifiOk && !wasWifiConnected) {
      Serial.printf("[WIFI] Connected! IP=%s\n", WiFi.localIP().toString().c_str());
    } else if (!wifiOk && wasWifiConnected) {
      Serial.println("[WIFI] Disconnected! Reconnecting...");
    }
    wasWifiConnected = wifiOk;

    if (!wifiOk && now - lastWifiAttempt >= 5000) {
      lastWifiAttempt = now;
      WiFi.reconnect();
    }

    if (wifiOk) {
      if (!mqtt.connected() && now - lastMqttAttempt >= 4000) {
        lastMqttAttempt = now;
        String statusTopic = String("smarthome/") + DEVICE_CODE + "/status";
        Serial.printf("[MQTT] Connecting to %s:%d...\n", MQTT_BROKER, MQTT_PORT);

        if (mqtt.connect(DEVICE_CODE, MQTT_USER, MQTT_PASS, statusTopic.c_str(), 1, true, "offline")) {
          Serial.println("[MQTT] Connected! Publishing Birth & Subscribing cmd/#");
          mqtt.publish(statusTopic.c_str(), "online", true); // Birth message (Retain)
          mqtt.subscribe((String("smarthome/") + DEVICE_CODE + "/cmd/#").c_str(), 1);
          mqtt.subscribe((String("smarthome/") + DEVICE_CODE + "/keypad/response").c_str(), 1);

          // Đánh dấu đồng bộ toàn bộ trạng thái Retain ngay khi vừa kết nối
          if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
            g_state.relayStateDirty = true;
            g_state.securityStateDirty = true;
            g_state.lightStateDirty = true;
            g_state.shadeStateDirty = true;
            xSemaphoreGive(xSensorMutex);
          }
        } else {
          char errBuf[128] = {0};
          int tlsErr = espClient.lastError(errBuf, sizeof(errBuf));
          Serial.printf("[MQTT] Connect failed, rc=%d (tlsErr=%d: %s)\n",
                        mqtt.state(), tlsErr, errBuf[0] ? errBuf : "none");
        }
      }
      mqtt.loop();
    }

    bool mqttOk = (wifiOk && mqtt.connected());
    bool publishRelay = false;
    bool publishSecurity = false;
    bool publishLight = false;
    bool publishShade = false;
    bool relayVal = false;
    bool secVal = true;
    bool lightOnVal = false;
    uint8_t lightBriVal = 80;
    char lightModeVal[12] = "NEUTRAL";
    uint8_t shadeVal = 0;

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(15)) == pdTRUE) {
      g_state.wifiConnected = wifiOk;
      g_state.mqttConnected = mqttOk;
      if (mqttOk) {
        if (g_state.relayStateDirty) {
          publishRelay = true;
          relayVal = g_state.relayState;
          g_state.relayStateDirty = false;
        }
        if (g_state.securityStateDirty) {
          publishSecurity = true;
          secVal = g_state.securityArmed;
          g_state.securityStateDirty = false;
        }
        if (g_state.lightStateDirty) {
          publishLight = true;
          lightOnVal = g_state.lightOn;
          lightBriVal = g_state.lightBrightness;
          strncpy(lightModeVal, g_state.lightMode, sizeof(lightModeVal));
          g_state.lightStateDirty = false;
        }
        if (g_state.shadeStateDirty) {
          publishShade = true;
          shadeVal = g_state.shadePercent;
          g_state.shadeStateDirty = false;
        }
      }
      xSemaphoreGive(xSensorMutex);
    }

    if (mqttOk) {
      if (publishRelay) {
        publishRetainedBool("/state/relay", "relayState", relayVal);
      }
      if (publishSecurity) {
        publishRetainedBool("/state/security", "securityArmed", secVal);
      }
      if (publishLight) {
        publishRetainedLight(lightOnVal, lightBriVal, lightModeVal);
      }
      if (publishShade) {
        publishRetainedShade(shadeVal);
      }

      // 1. Ưu tiên xử lý hàng đợi cảnh báo khẩn cấp
      while (xQueueReceive(xAlertQueue, &ev, 0) == pdTRUE) {
        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        doc["alertType"]  = ev.type;
        doc["severity"]   = ev.severity;
        doc["message"]    = ev.message;
        char buf[256];
        size_t len = serializeJson(doc, buf, sizeof(buf));
        String alertTopic = String("smarthome/") + DEVICE_CODE + "/alerts";
        mqtt.publish(alertTopic.c_str(), (const uint8_t*)buf, len, false);
        Serial.printf("[MQTT TX ALERT] %s\n", buf);
      }

      // 2. Gửi yêu cầu xác thực PIN Keypad 3x4
      while (xQueueReceive(xPinQueue, &pinReq, 0) == pdTRUE) {
        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        doc["pinCode"]    = pinReq.pinCode;
        char buf[128];
        size_t len = serializeJson(doc, buf, sizeof(buf));
        String pinTopic = String("smarthome/") + DEVICE_CODE + "/keypad/request";
        mqtt.publish(pinTopic.c_str(), (const uint8_t*)buf, len, false);
        Serial.println("[MQTT TX KEYPAD] Verify request sent");
      }

      // 3. Gửi Telemetry định kỳ mỗi 2500ms hoặc ngay lập tức (~800ms) khi có thay đổi cảm biến
      bool shouldPublishTelemetry = (now - lastTelemetry >= TELEMETRY_INTERVAL_MS);
      if (!shouldPublishTelemetry && now - lastTelemetry >= TELEMETRY_MIN_INTERVAL_MS) {
        if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(10)) == pdTRUE) {
          if (g_state.telemetryDirty) {
            shouldPublishTelemetry = true;
          }
          xSemaphoreGive(xSensorMutex);
        }
      }

      if (shouldPublishTelemetry) {
        lastTelemetry = now;
        SystemState snap;
        if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
          g_state.telemetryDirty = false;
          snap = g_state;
          xSemaphoreGive(xSensorMutex);
        }

        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        JsonObject sensors = doc["sensors"].to<JsonObject>();
        sensors["temperature"]  = roundf(snap.temperature * 10.0f) / 10.0f;
        sensors["humidity"]     = roundf(snap.humidity * 10.0f) / 10.0f;
        sensors["pm25"]         = snap.pm25;
        sensors["soilMoisture"] = snap.soilMoisture;
        sensors["distanceCm"]   = roundf(snap.distanceCm * 10.0f) / 10.0f;
        sensors["upsVoltage"]   = roundf(snap.upsVoltage * 100.0f) / 100.0f;
        sensors["gasPpm"]       = snap.gasPpm;

        JsonObject sec = doc["security"].to<JsonObject>();
        sec["door1Open"]     = snap.door1Open;
        sec["door2Open"]     = snap.door2Open;
        sec["securityArmed"] = snap.securityArmed;

        JsonObject light = doc["light"].to<JsonObject>();
        light["on"]         = snap.lightOn;
        light["brightness"] = snap.lightBrightness;
        light["mode"]       = snap.lightMode;

        doc["relayState"]   = snap.relayState;
        doc["shadePercent"] = snap.shadePercent;

        char buf[512];
        size_t len = serializeJson(doc, buf, sizeof(buf));
        String telTopic = String("smarthome/") + DEVICE_CODE + "/telemetry";
        mqtt.publish(telTopic.c_str(), (const uint8_t*)buf, len, false);
        Serial.printf("[MQTT TX TELEMETRY] %s\n", buf);
      }
    }

    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

// ============================================================================
// SETUP & LOOP
// ============================================================================
void setup() {
  Serial.begin(115200);
  Serial.println("\n=== SMARTHOME IOT ESP32 (FREERTOS + MQTT + PHASE A EXPANSION) ===");

  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_DOOR_1, INPUT_PULLUP);
  pinMode(PIN_DOOR_2, INPUT_PULLUP);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, LOW);

  neoPixel.begin();
  neoPixel.clear();
  neoPixel.show();

  ESP32PWM::allocateTimer(0);
  shadeServo.setPeriodHertz(50);
  shadeServo.attach(PIN_SERVO, 500, 2400);
  shadeServo.write(0);

  Wire.begin(PIN_I2C_SDA, PIN_I2C_SCL);
  dht.begin();

  if (!display.begin(SSD1306_SWITCHCAPVCC, 0x3C)) {
    Serial.println("[OLED] SSD1306 allocation failed!");
  } else {
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 20);
    display.println("SmartHome IoT Booting");
    display.display();
  }

  xSensorMutex = xSemaphoreCreateMutex();
  xAlertQueue  = xQueueCreate(10, sizeof(AlertEvent));
  xPinQueue    = xQueueCreate(5, sizeof(PinVerifyReq));

  // Tránh Task Watchdog (IDLE0) reset ESP32 khi mbedTLS bắt tay TLS trên Wokwi WebAssembly (>5s)
#if ESP_IDF_VERSION_MAJOR >= 5
  esp_task_wdt_config_t twdt_config = {
    .timeout_ms = 30000,
    .idle_core_mask = 0,
    .trigger_panic = false
  };
  esp_task_wdt_reconfigure(&twdt_config);
#else
  esp_task_wdt_init(30, false);
#endif

  xTaskCreatePinnedToCore(TaskFastIO,    "FastIO",    4096,  NULL, 3, NULL, 1);
  xTaskCreatePinnedToCore(TaskSensors,   "Sensors",   4096,  NULL, 2, NULL, 1);
  xTaskCreatePinnedToCore(TaskOLED,      "OLED",      4096,  NULL, 1, NULL, 1);
  // Stack 16384 bytes cho TaskCloudSync để tránh tràn stack mbedTLS khi handshake TLS :8883
  xTaskCreatePinnedToCore(TaskCloudSync, "CloudSync", 16384, NULL, 2, NULL, 0);
}

void loop() {
  vTaskDelete(NULL);
}
