[← Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./02-hardware-wokwi.md)

# CHƯƠNG 1: TỔNG QUAN DỰ ÁN & KIẾN TRÚC HỆ THỐNG

## 1.1. Mục tiêu bài toán & Phạm vi mô phỏng (100% Wokwi)

Hệ thống giải quyết bài toán **giám sát môi trường vi khí hậu** và **kiểm soát an ninh nhà thông minh** theo thời gian thực. Toàn bộ tầng thiết bị biên được triển khai **100% trên nền tảng mô phỏng Wokwi** dựa trên cấu hình bộ kit thực hành **ESP32 IoT cơ bản BLK**, kết nối Internet qua cổng Wi-Fi ảo `Wokwi-GUEST` tới **HiveMQ Cloud Serverless (Managed MQTT Broker)** và **Cloud Backend trên Render**, đồng bộ hai chiều với ứng dụng di động **React Native**.

Phạm vi triển khai tập trung vào 4 mục tiêu kỹ thuật:

- **Truyền thông Pub/Sub bảo mật TLS thời gian thực (Real-time MQTTS Telemetry):** ESP32 thu thập nhiệt độ, độ ẩm không khí, bụi mịn PM2.5, độ ẩm đất, khoảng cách siêu âm, điện áp pin UPS và trạng thái đóng/mở 2 cửa; xuất bản qua **HiveMQ Cloud** (`:8883` MQTTS TLS) tới đồng thời Backend và React Native App (`:8884` WSS).
- **Xử lý đa nhiệm thời gian thực (FreeRTOS Dual-Core):** Tách biệt tác vụ quét Keypad 3x4/công tắc cửa và đọc cảm biến/vẽ OLED trên **Core 1** khỏi tác vụ mạng Wi-Fi/MQTTS trên **Core 0**, đảm bảo thao tác tại chỗ không bị treo khi mất mạng.
- **Bảo mật & Điều khiển hai chiều (Secure Bidirectional Control):** Broker áp dụng xác thực tài khoản và phân quyền **Access Management theo Topic**, dùng cờ **Retain** và **Last Will & Testament (LWT)** để React Native luôn nắm chính xác trạng thái Relay, chế độ An ninh và tình trạng Online/Offline của ESP32.
- **Cảnh báo tức thì đa trạng thái (Multi-state Push Notification):** Kết hợp hàng đợi BullMQ (trên **Upstash Redis**) và FCM/APNs để đánh thức ứng dụng React Native ngay cả khi đang ở trạng thái *Background* hoặc bị tắt khỏi RAM (*Terminated/Killed*).

---

## 1.2. Kiến trúc tổng thể 3 tầng (Hướng 1 — Cloud Miễn phí Toàn phần)

```mermaid
flowchart LR
    subgraph Tier1["TẦNG 1: THIẾT BỊ BIÊN MÔ PHỎNG (WOKWI EDGE - 20%)"]
        direction TB
        Sensors["Cụm Cảm biến Ảo\n(DHT22, HC-SR04, 3x Potentiometer, 2x Switch)"]
        Keypad["Membrane Keypad\n(Nối 3x4: R1..R4, C1..C3)"]
        ESP32["ESP32 DevKit\n(FreeRTOS Dual-Core + WiFiClientSecure + PubSubClient)"]
        Actuators["Chấp hành & Hiển thị\n(OLED SSD1306 I2C, Relay 1 Kênh)"]

        Sensors -->|GPIO / ADC1 / 1-Wire| ESP32
        Keypad -->|Matrix Scan| ESP32
        ESP32 -->|I2C / Digital Out| Actuators
    end

    subgraph Tier2["TẦNG 2: MANAGED CLOUD BROKER & BACKEND (SERVER - 20%)"]
        direction TB
        Broker["HiveMQ Cloud Serverless (Managed Broker)\nMQTTS TLS :8883 | WSS :8884\nAccess Mgmt + QoS 1 + Retain + LWT"]
        Backend["Render Web Service\n(Node.js / TypeScript: MQTT Sub + Rule Engine + REST API)"]
        Queue[("Upstash Redis\n(Cache & BullMQ Queue - rediss://)")]
        DB[("Neon / Supabase PostgreSQL\n(6 bảng ERD - ?sslmode=require)")]
        PushGW["Cloud Push Gateway\n(FCM v1 / APNs)"]

        Broker <-->|"MQTTS :8883"| Backend
        Backend <-->|"TLS"| DB
        Backend <-->|"rediss://"| Queue
        Queue -->|"Push Worker"| PushGW
    end

    subgraph Tier3["TẦNG 3: ỨNG DỤNG DI ĐỘNG (REACT NATIVE - 60%)"]
        direction TB
        RNApp["React Native App (TypeScript)\nClean Architecture + MVVM"]
        MQTTClient["MQTT over WSS (:8884)\n(Real-time Dashboard & Control)"]
        NotifyTray["FCM + Notifee Handler\n(Foreground / Background / Killed)"]

        RNApp --- MQTTClient
        RNApp --- NotifyTray
    end

    ESP32 <-->|"MQTTS over TLS :8883\n(Wi-Fi Wokwi-GUEST)"| Broker
    MQTTClient <-->|"MQTT over WSS :8884"| Broker
    RNApp <-->|"HTTPS REST API\n(Auth, History, Rules, PIN, Token)"| Backend
    PushGW -->|"OS Persistent Socket"| NotifyTray
```

### Vai trò bổ trợ của Hybrid MQTTS/WSS + REST API

1. **Kênh MQTT TLS (Thời gian thực):** Đáp ứng luồng *Telemetry 5 giây/lần*, *Điều khiển Relay/Security tức thì*, *Xác thực PIN Keypad*, *Trạng thái thiết bị (`Retain`, `LWT`)* qua **HiveMQ Cloud Serverless** — đáp ứng trọn vẹn tiêu chí **Server/Broker (20%)** và **Kết nối Broker (ESP32 & React Native)**.
2. **Kênh REST API (Nghiệp vụ nền & Lịch sử):** Chạy trên **Render**, kết nối **Neon/Supabase PostgreSQL** và **Upstash Redis** để xử lý đăng nhập JWT, truy vấn biểu đồ lịch sử chuỗi thời gian (`GET /api/v1/sensors/history`), nhật ký ra vào (`ACCESS_LOGS`), quản trị luật tự động hóa, đổi mã PIN từ xa và đăng ký Push Token.

---

## 1.3. Ma trận công nghệ & Giao thức truyền thông (Tech Stack — Hướng 1)

| Tầng hệ thống | Thành phần chức năng | Công nghệ / Nền tảng (Hướng 1) | Giao thức & Chuẩn dữ liệu |
| :--- | :--- | :--- | :--- |
| **Edge Firmware (20%)** | Vi điều khiển & RTOS | ESP32 (`board-esp32-devkit-c-v4` trên Wokwi), Arduino Core + FreeRTOS | C/C++, `WiFiClientSecure`, `PubSubClient`, `ArduinoJson` v7, I2C, ADC1 |
| **Mạng Wokwi** | Kết nối Edge $\leftrightarrow$ Broker | Wokwi Virtual Wi-Fi Gateway (`Wokwi-GUEST`) | **MQTTS over TLS (`:8883`)**, JSON UTF-8 |
| **MQTT Broker (20%)** | Định tuyến Pub/Sub, Bảo mật | **HiveMQ Cloud Serverless** (`*.s1.eu.hivemq.cloud`) | MQTT v3.1.1 / v5.0 over TLS (`:8883` TCP, `:8884` WSS), Access Management |
| **Backend Server** | Subscriber, Rule Engine, REST API | **Render** (Node.js v20+ LTS, TypeScript v5.x, Express/Fastify, Prisma, Zod) | RESTful HTTPS JSON, Swagger/OpenAPI (`/api-docs`), `GET /health` |
| **Database & Queue** | Lưu trữ & Hàng đợi Push | **Neon / Supabase** (PostgreSQL 16) + **Upstash** (Redis + BullMQ) | SQL SSL (`?sslmode=require`), Redis TLS (`rediss://`) |
| **Mobile App (60%)** | Ứng dụng giám sát & điều khiển | **React Native (TypeScript)**, Clean Arch + MVVM, Zustand (Expo / CLI) | MQTT over **WSS (`:8884`)**, HTTPS (`axios`), `@react-native-firebase/messaging`, `@notifee/react-native` |

---

[← Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./02-hardware-wokwi.md)
