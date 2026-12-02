[← Chương trước](./01-system-overview.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./03-broker-backend-api.md)

# CHƯƠNG 2: THIẾT KẾ MÔ PHỎNG PHẦN CỨNG & FIRMWARE (BÀI LAB 1 – 20%)

## 2.1. Bảng ánh xạ phần cứng thực tế sang linh kiện chuẩn Wokwi

Mọi mã định danh `type` dưới đây tuân thủ đặc tả từ điển linh kiện trong [WOKWI...SPEC.md](../references/WOKWI%20ONLINE%20ESP32%20SIMULATOR%20%E2%80%94%20TECHNICAL%20SPECIFICATION%20DOCUMENT.md), sơ đồ thực tế tại [firmware/diagram.json](../firmware/diagram.json) và tài liệu chuẩn Wokwi hiện hành:

| STT | Linh kiện gốc (Kit ESP32 BLK) | Type chuẩn trên Wokwi (`diagram.json`) | Lý do kỹ thuật & Cơ chế giả lập tín hiệu |
| :---: | :--- | :--- | :--- |
| **1** | KIT WiFi ESP-32 + IoT Shield | `board-esp32-devkit-c-v4` | Khớp starter project chính thức của Wokwi; kiến trúc lõi kép Xtensa LX6 hỗ trợ đầy đủ FreeRTOS, ADC1 và Wi-Fi. |
| **2** | Màn hình OLED 1.3" SH110x | `board-ssd1306` | Màn hình OLED 128x64 đơn sắc giao tiếp I2C (địa chỉ `0x3C`, thay thế `wokwi-ssd1306` đã ngừng khuyến nghị), tương thích thư viện `Adafruit_SSD1306` + `Adafruit_GFX`. |
| **3** | Cảm biến nhiệt độ, độ ẩm DHT11 | `wokwi-dht22` | Cảm biến giao tiếp 1-Wire chuẩn thư viện `DHT.h`, cho phép kéo thanh trượt nhiệt độ/độ ẩm trực tiếp khi chạy mô phỏng. |
| **4** | Cảm biến siêu âm SR04T | `wokwi-hc-sr04` | Hoạt động cùng nguyên lý phát xung `TRIG` (10µs) và đo độ rộng xung `ECHO` (tầm đo ảo 2cm–400cm). |
| **5** | Cảm biến bụi PM2.5 | `wokwi-potentiometer` | Xuất điện áp tương tự $0 - 3.3\text{V}$ vào `ADC1`, ánh xạ tuyến tính 12-bit ($0 - 4095$) sang $0 - 500\ \mu\text{g/m}^3$. |
| **6** | Cảm biến độ ẩm đất | `wokwi-potentiometer` | Mô phỏng độ ẩm đất qua `ADC1` ($0 - 4095 \rightarrow 0 - 100\%$). |
| **7** | Mạch nguồn dự phòng UPS 5V1A + Pin | `wokwi-potentiometer` | Mô phỏng điện áp pin dự phòng qua `ADC1` ($0 - 4095 \rightarrow 0.0 - 4.2\text{V}$), cảnh báo mất điện lưới khi $< 3.3\text{V}$. |
| **8** | Cảm biến từ tính Hall (x2) | 2x `wokwi-slide-switch` | Công tắc gạt 3 chân (SPDT) giả lập trạng thái đóng (`LOW`) / mở (`HIGH`) cho cửa chính và cửa sổ. |
| **9** | Keypad 3x4 SMD | `wokwi-membrane-keypad` | Wokwi dùng bàn phím ma trận chuẩn 4x4 (`R1..R4`, `C1..C4`). Nối 7 chân `R1..R4` và `C1..C3`, **bỏ trống `C4`** để chạy đúng cấu hình 3x4 (`1-9, *, 0, #`). |
| **10** | Module Relay mini 1 kênh | `wokwi-relay-module` | Đóng ngắt tiếp điểm ảo kèm LED báo trạng thái tải (mắc thêm `wokwi-led` + `wokwi-resistor` 220Ω ở chân `NO` để quan sát tải). |
| **11** | Cảm biến Khí Gas / Khói MQ2 *(Mở rộng Phase A)* | `wokwi-gas-sensor` | Xuất tín hiệu Analog (`AOUT`) vào `ADC1_CH0` (`VP / GPIO 36`), cảnh báo `GAS_LEAK` khi vượt `600 ppm`. |
| **12** | Đèn chiếu sáng RGB thông minh *(Mở rộng Phase A)* | `wokwi-neopixel` | LED WS2812B điều khiển qua 1 chân Data (`GPIO 2`): Bật/Tắt, Dimming `0–100%` và 3 sắc độ màu (`WARM`, `NEUTRAL`, `COOL`). |
| **13** | Động cơ Rèm / Cổng tự động *(Mở rộng Phase A)* | `wokwi-servo` | Servo góc quay `0°–180°` (`GPIO 15`) ánh xạ tuyến tính từ độ mở `0–100%`. |

---

## 2.2. Quy hoạch sơ đồ chân GPIO trên ESP32

| Chân ESP32 | Chức năng phần cứng | Module & Chân trên Wokwi (`diagram.json`) | Giao thức / Chế độ | Ghi chú thiết kế |
| :--- | :--- | :--- | :--- | :--- |
| **GPIO 21** | `I2C_SDA` | `oled:SDA` | I2C Data | Chân SDA mặc định của ESP32 |
| **GPIO 22** | `I2C_SCL` | `oled:SCL` | I2C Clock | Chân SCL mặc định của ESP32 |
| **GPIO 26** | `DHT_DATA` | `dht:SDA` | 1-Wire Digital | Tương thích IoT Shield, chu kỳ đọc $\ge 2000\text{ ms}$ |
| **GPIO 19** | `US_TRIG` | `ultrasonic:TRIG` | `OUTPUT` | Phát xung kích hoạt 10µs |
| **GPIO 18** | `US_ECHO` | `ultrasonic:ECHO` | `INPUT` | Đo thời gian xung phản hồi |
| **GPIO 34** | `ADC1_CH6` | `pot_soil:SIG` (Độ ẩm đất) | Analog Input | Input-only, thuộc **ADC1** (an toàn khi bật Wi-Fi) |
| **GPIO 35** | `ADC1_CH7` | `pot_pm25:SIG` (Bụi PM2.5) | Analog Input | Input-only, thuộc **ADC1** |
| **GPIO 32** | `ADC1_CH4` | `pot_ups:SIG` (Điện áp UPS) | Analog Input | Thuộc **ADC1**, giám sát pin dự phòng |
| **GPIO 25** | `DOOR_1_IN` | `sw_door1:2` | `INPUT_PULLUP` | `LOW` = Đóng cửa chính, `HIGH` = Mở cửa chính |
| **GPIO 27** | `DOOR_2_IN` | `sw_door2:2` | `INPUT_PULLUP` | `LOW` = Đóng cửa sổ, `HIGH` = Mở cửa sổ |
| **GPIO 23** | `RELAY_OUT` | `relay:IN` | `OUTPUT` | `HIGH` = Kích hoạt đóng Relay, `LOW` = Ngắt |
| **GPIO 13, 14, 16, 17** | `KEYPAD_ROWS` | `keypad:R1..R4` | Matrix Scan | 4 chân hàng bàn phím |
| **GPIO 33, 4, 5** | `KEYPAD_COLS` | `keypad:C1..C3` | Matrix Scan | 3 chân cột bàn phím (`keypad:C4` để trống) |
| **GPIO 36 (`VP`)** | `ADC1_CH0` *(Phase A)* | `gas_mq2:AOUT` | Analog Input | Input-only thuộc **ADC1** (đọc khí Gas/Khói an toàn Wi-Fi) |
| **GPIO 2** | `NEOPIXEL_DIN` *(Phase A)* | `led_rgb:DIN` | Output 1-Wire | Đèn RGB thông minh (Dimming & Nhiệt độ màu) |
| **GPIO 15** | `SERVO_PWM` *(Phase A)* | `servo_shade:PWM` | PWM `50Hz` | Kéo Rèm/Cổng (`0–100%` $\leftrightarrow$ `0°–180°`) |

> [!IMPORTANT] **Quy tắc bắt buộc về ADC1 khi dùng Wi-Fi:** Khi ESP32 bật Wi-Fi (`Wokwi-GUEST`) để kết nối EMQX Cloud, bộ **ADC2** (`GPIO 0, 2, 4, 12–15, 25–27`) bị driver Wi-Fi chiếm dụng và không đọc được tín hiệu Analog. Toàn bộ biến trở giả lập cảm biến Analog bắt buộc phải đấu vào **ADC1** (`GPIO 32, 34, 35`).

> [!WARNING] **Tránh xung đột chân Strapping:** Không nối công tắc kéo mức cao cố định vào `GPIO 0`, `GPIO 2`, `GPIO 12`, `GPIO 15`. `GPIO 4` và `GPIO 5` dùng làm chân quét cột Keypad (`C2`, `C3`) nên không giữ mức cố định khi boot.

---

## 2.3. Lộ trình tích hợp chức năng theo 4 mốc Lab

1. **Giai đoạn 1 – GPIO & ADC1 (Lab 1):** Điều khiển đóng/ngắt `wokwi-relay-module` (`GPIO 23`) và đọc giá trị 12-bit từ 3 kênh `ADC1` (`GPIO 32, 34, 35`).
2. **Giai đoạn 2 – Cảm biến số & Lọc nhiễu (Lab 2):** Tích hợp thư viện `DHT.h` (`GPIO 26`, chu kỳ $2000\text{ ms}$) kèm kiểm tra `isnan()`, kết hợp đo khoảng cách `HC-SR04` (`GPIO 19/18`).
3. **Giai đoạn 3 – OLED I2C & Keypad tại chỗ (Lab 3):** Hiển thị thông số lên `board-ssd1306` (`0x3C`), tích hợp quét phím `Keypad` không nghẽn và che dấu `*` khi nhập PIN.
4. **Giai đoạn 4 – FreeRTOS Dual-Core & MQTTS TLS (Lab 4):** Tách toàn bộ ngoại vi vào 3 Task trên Core 1, đưa `TaskCloudSync` dùng `WiFiClientSecure` + `PubSubClient` lên Core 0 (stack `16384` bytes + cấu hình `esp_task_wdt` 30s tránh Watchdog reset khi chạy TLS trên Wokwi), đồng bộ an toàn qua `xSensorMutex`, `xAlertQueue` và `xPinQueue`.

---

## 2.4. Kiến trúc đa nhiệm FreeRTOS Dual-Core & MQTTS TLS

```mermaid
flowchart TD
    subgraph Core1["APP_CPU (Core 1) - Thời gian thực & Ngoại vi"]
        T1["TaskFastIO (Priority: 3, 50ms)\nQuét Keypad 3x4 + Kiểm tra Door1/Door2 + Khóa 30s"]
        T2["TaskSensors (Priority: 2, 2000ms)\nĐọc DHT22, HC-SR04, 3x ADC1 + Tự động tưới (Hysteresis)"]
        T3["TaskOLED (Priority: 1, 500ms)\nHiển thị SSD1306 (Thông số, PIN mask, Trạng thái MQTTS)"]
    end

    subgraph Sync["Đồng bộ Bộ nhớ An toàn"]
        Mutex[["xSensorMutex\n(Bảo vệ g_state)"]]
        AlertQ[("xAlertQueue\n(Hàng đợi sự kiện khẩn)")]
        PinQ[("xPinQueue\n(Hàng đợi xác thực PIN)")]
    end

    subgraph Core0["PRO_CPU (Core 0) - Wi-Fi & EMQX Cloud MQTTS (:8883)"]
        T4["TaskCloudSync (Priority: 2, Stack: 16384B)\nWiFiClientSecure + PubSubClient Auto-Reconnect\nPub Telemetry (5s), Alerts, Keypad Req\nSub cmd/relay, cmd/security, keypad/response"]
    end

    T1 <-->|Take/Give| Mutex
    T2 <-->|Take/Give| Mutex
    T3 -->|Read Only| Mutex
    T1 -->|Send| AlertQ
    T1 -->|Send| PinQ
    T2 -->|Send UPS Low / PM25| AlertQ
    AlertQ -->|Receive| T4
    PinQ -->|Receive| T4
    Mutex <-->|Apply Commands| T4
```

### Khung mã nguồn kiến trúc cốt lõi (`firmware/sketch.ino`)

```cpp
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
#include <esp_task_wdt.h>
#include <esp_idf_version.h>

const char* WIFI_SSID     = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";
const char* MQTT_BROKER   = "yfdc22a2.ala.asia-southeast1.emqxsl.com";
const int   MQTT_PORT     = 8883; // MQTTS TLS bắt buộc trên EMQX Cloud Serverless
const char* DEVICE_CODE   = "ESP32_SH_01";
const char* MQTT_USER     = "esp32_sh_01";
const char* MQTT_PASS     = "REPLACE_WITH_EMQX_ESP32_PASSWORD";

#define PIN_DHT       26
#define PIN_TRIG      19
#define PIN_ECHO      18
#define PIN_SOIL_ADC  34
#define PIN_PM25_ADC  35
#define PIN_UPS_ADC   32
#define PIN_DOOR_1    25
#define PIN_DOOR_2    27
#define PIN_RELAY     23

const byte ROWS = 4, COLS = 3;
char keys[ROWS][COLS] = {{'1','2','3'},{'4','5','6'},{'7','8','9'},{'*','0','#'}};
byte rowPins[ROWS] = {13, 14, 16, 17};
byte colPins[COLS] = {33, 4, 5}; // C4 của wokwi-membrane-keypad bỏ trống
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

DHT dht(PIN_DHT, DHT22);
Adafruit_SSD1306 display(128, 64, &Wire, -1);
WiFiClientSecure espClient;
PubSubClient mqtt(espClient);

void TaskCloudSync(void* pvParameters) {
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  // Kích hoạt TLS cho EMQX Cloud Serverless (:8883) + nới timeout handshake trên Wokwi
  espClient.setInsecure(); // Hoặc espClient.setCACert(EMQX_ROOT_CA) từ emqxsl-ca.crt
  espClient.setHandshakeTimeout(30);
  espClient.setTimeout(15);
  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(512);
  // ... Loop kết nối, Publish Birth/LWT, Telemetry 5s, Alerts & Keypad
}

// Lưu ý 1: Nới Task Watchdog 30s (idle_core_mask = 0) trước khi tạo TaskCloudSync để tránh WDT reset IDLE0 khi Wokwi bắt tay TLS
// Lưu ý 2: TaskCloudSync cấp stack 16384 bytes để tránh tràn ngăn xếp mbedTLS khi handshake TLS
// xTaskCreatePinnedToCore(TaskCloudSync, "CloudSync", 16384, NULL, 2, NULL, 0);
```

> [!NOTE] **Lý do dùng `WiFiClientSecure` + `setInsecure()` + Stack `16384` bytes + Nới `esp_task_wdt`:** EMQX Cloud Serverless chỉ chấp nhận kết nối mã hóa TLS trên cổng `8883` (`MQTTS`). Trong mô phỏng WebAssembly trên Wokwi, phép toán bắt tay `mbedTLS` trên Core 0 có thể kéo dài quá ngưỡng mặc định 5 giây của `IDLE0` Task Watchdog; do đó bắt buộc phải nới `esp_task_wdt` lên `30s` (`idle_core_mask = 0`, `trigger_panic = false`), đặt `setHandshakeTimeout(30)` và cấp stack `16384` bytes để kết nối TLS ổn định 100%.

> [!NOTE] **Hysteresis & Bảo vệ lệnh tay:** `TaskSensors` chỉ tự động bật Relay khi `soilMoisture < 30%` và tắt khi `soilMoisture >= 45%` nếu `manualRelayOverride == false`, tránh việc ghi đè lệnh bật/tắt Relay từ xa của ứng dụng React Native mỗi chu kỳ 2 giây.

---

[← Chương trước](./01-system-overview.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./03-broker-backend-api.md)
