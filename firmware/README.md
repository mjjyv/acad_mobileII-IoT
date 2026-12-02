# Firmware ESP32 SmartHome IoT (Bài Lab 1 – Wokwi Simulation)

Thư mục này được tổ chức theo cấu trúc **Wokwi Web** để nạp trực tiếp lên trình duyệt tại [wokwi.com](https://wokwi.com), lấy **Public Project Link** phục vụ nộp bài và chấm điểm theo [phieu-cham.md](../references/phieu-cham.md).

## 1. Danh sách tệp

- [`sketch.ino`](./sketch.ino): Mã nguồn chính chạy **FreeRTOS Dual-Core** (`Core 1`: `TaskFastIO`, `TaskSensors`, `TaskOLED`; `Core 0`: `TaskCloudSync` stack `16384B` + cấu hình nới Task Watchdog `30s` cho bắt tay TLS) kết nối Wi-Fi `Wokwi-GUEST` và **EMQX Cloud Serverless (`MQTTS :8883`)** qua `WiFiClientSecure` + `PubSubClient`.
- [`diagram.json`](./diagram.json): Sơ đồ nguyên lý 10 linh kiện lõi + 3 linh kiện mở rộng Phase A (`wokwi-neopixel`, `wokwi-servo`, `wokwi-gas-sensor`) và LED tải Relay.
- [`libraries.txt`](./libraries.txt): Danh sách thư viện Arduino (`PubSubClient`, `ArduinoJson`, `DHT`, `Keypad`, `Adafruit NeoPixel`, `ESP32Servo`, ...) để Wokwi tự động cài đặt khi nhấn `Start Simulation`.

## 2. Hướng dẫn chạy nhanh trên Wokwi Web (Hướng 1: EMQX Cloud Serverless)

1. Truy cập `https://wokwi.com/projects/new/esp32`.
2. Dán nội dung từng tệp tương ứng vào các tab **`sketch.ino`**, **`diagram.json`** và **`libraries.txt`** (hoặc thêm thư viện qua tab *Library Manager*).
3. Mở [`sketch.ino`](./sketch.ino) dòng 18–22 và cập nhật:
   - `MQTT_BROKER`: đã trỏ sẵn tới `yfdc22a2.ala.asia-southeast1.emqxsl.com`, giữ nguyên `MQTT_PORT = 8883` (`MQTTS TLS`).
   - `MQTT_USER` (`esp32_sh_01`) và `MQTT_PASS`: điền đúng mật khẩu vừa tạo trong **Access Control $\rightarrow$ Authentication** trên EMQX Cloud Console.
   - *(Khi chạy test cục bộ chưa tạo user trên EMQX, có thể đổi `#define ENABLE_OFFLINE_PIN_FALLBACK 1` để thử mở khóa Keypad với mã mặc định `2580`).*
4. Nhấn **Start Simulation (`F5`)** và theo dõi thông số trên màn hình OLED `128x64` cùng cửa sổ **Serial Monitor (`115200` baud)**.
   - Nếu Serial Monitor in `Connect failed, rc=5`: đã qua TLS thành công, chỉ cần kiểm tra lại tài khoản/mật khẩu `esp32_sh_01` trong **EMQX Authentication**.
5. Chuyển trạng thái dự án trên Wokwi sang **Public** và gắn đường dẫn vào [README.md](../README.md).

## 3. Bảng Pinout tham chiếu nhanh

| Ngoại vi Wokwi | Chân ESP32 | Ghi chú |
| :--- | :--- | :--- |
| `board-ssd1306` (`SDA`, `SCL`) | `GPIO 21`, `GPIO 22` | Bus I2C địa chỉ `0x3C` |
| `wokwi-dht22` (`SDA`) | `GPIO 26` | Chu kỳ đọc `2000ms` |
| `wokwi-hc-sr04` (`TRIG`, `ECHO`) | `GPIO 19`, `GPIO 18` | Đo khoảng cách `2–400cm` |
| `pot_soil`, `pot_pm25`, `pot_ups` | `GPIO 34`, `GPIO 35`, `GPIO 32` | Toàn bộ thuộc **ADC1** (không xung đột Wi-Fi) |
| `sw_door1`, `sw_door2` | `GPIO 25`, `GPIO 27` | `INPUT_PULLUP` (`LOW` = Đóng, `HIGH` = Mở) |
| `wokwi-relay-module` (`IN`) | `GPIO 23` | Active `HIGH` (kèm LED tải xanh ở chân `NO`) |
| `wokwi-membrane-keypad` (`R1..R4`, `C1..C3`) | `13, 14, 16, 17` & `33, 4, 5` | Chân `C4` bỏ trống để dùng chuẩn 3x4 |
| `wokwi-gas-sensor` (`AOUT`) | `GPIO 36 (VP)` | Thuộc **ADC1_CH0** — giám sát rò rỉ Khí Gas/Khói (`> 600 ppm`) |
| `wokwi-neopixel` (`DIN`) | `GPIO 2` | LED RGB WS2812B — Dimming `0–100%` & 3 sắc độ (`WARM`/`NEUTRAL`/`COOL`) |
| `wokwi-servo` (`PWM`) | `GPIO 15` | Động cơ Servo `0°–180°` mô phỏng Rèm/Cổng `0–100%` |
