# PROJECT_CORE — Nhận thức Cốt lõi Dự án (Living Core Awareness)

> **Cập nhật lần cuối:** 2026-12-01 | **Trạng thái:** Phase 0 & Phase 1 hoàn tất; Tài liệu đồng bộ sang **Hướng 1 (Cloud Miễn phí Toàn phần)**; Chuẩn bị triển khai **Phase 2 (`server/`)** & **Phase 3 (`mobile/`)**.

---

## 1. Danh tính & Mục tiêu Sống còn của Dự án

- **Tên repository:** `acad_mobileII-IoT` (`git@github.com:mjjyv/acad_mobileII-IoT.git`)
- **Học phần:** Lập trình Di động 2 — **Đồ án SmartHome IoT (100% Mô phỏng Wokwi)**
- **Chuẩn đánh giá bất biến (`references/phieu-cham.md`):**
  - **A. Ứng dụng Di động (`mobile/` — React Native TypeScript):** **60% (`6,0` điểm)**
  - **B. Server / MQTT Broker (`server/` — HiveMQ Cloud + Node.js/TS):** **20% (`2,0` điểm)**
  - **C. Thiết bị biên (`firmware/` — ESP32 Wokwi):** **20% (`2,0` điểm)**
  - **Đầu ra bắt buộc:** 06 đường dẫn Public (Source React Native, Source/Config Broker & Backend, Source ESP32 & Wokwi Link, Báo cáo PDF/Word, Slide thuyết trình, Video demo).

---

## 2. Kiến trúc Chuẩn Hiện hành — Hướng 1 (Fully Managed Free Cloud)

Dự án vận hành theo mô hình **Contract-First Hybrid (MQTT TLS + HTTPS REST API + FCM)**:

| Thành phần | Nền tảng / Công nghệ | Giao thức & Cổng | Ghi chú Ràng buộc |
| :--- | :--- | :--- | :--- |
| **Edge Simulator (`firmware/`)** | Wokwi Web (`board-esp32-devkit-c-v4`), FreeRTOS Dual-Core, `PubSubClient`, `ArduinoJson` v7 | Wi-Fi `Wokwi-GUEST` $\rightarrow$ **MQTTS TLS `:8883`** (`WiFiClientSecure`) | Stack `TaskCloudSync` $\ge 16384$ bytes cho mbedTLS; 3 biến trở bắt buộc dùng **ADC1** (`32, 34, 35`); OLED dùng `board-ssd1306`; Keypad 4x4 nối 7 chân `R1..R4`, `C1..C3` bỏ trống `C4`. |
| **MQTT Broker** | **HiveMQ Cloud Serverless (Free)** | **MQTTS `:8883`** (ESP32/Backend), **WSS `:8884`** (React Native) | Bắt buộc TLS; phân tách 3 tài khoản trong *Access Management* (`esp32_sh_01`, `homeowner_01`, `backend_service`). |
| **Cloud Backend (`server/`)** | Node.js v20+ / TypeScript, Express/Fastify, Prisma, Zod, BullMQ, `firebase-admin` trên **Render** | HTTPS REST API + Swagger `/api-docs` + `GET /health` | Render Free chỉ mở HTTP/HTTPS (không chạy raw TCP Mosquitto `:1883`) và ngủ đông sau 15 phút không request $\rightarrow$ cần ping `/health` mỗi 10 phút. |
| **Database & Queue** | **Neon / Supabase** (PostgreSQL 16) + **Upstash** (Redis) | `postgresql://...?sslmode=require`, `rediss://...` | 6 bảng ERD (`USERS`, `DEVICES`, `SENSOR_LOGS` có index `(device_id, recorded_at DESC)`, `ACCESS_LOGS`, `AUTOMATION_RULES`, `USER_FCM_TOKENS`). |
| **Mobile App (`mobile/`)** | **React Native (TypeScript)** — Clean Architecture + MVVM (Expo Go / CLI) | MQTT over **WSS `:8884`**, HTTPS REST (`axios`), **FCM + Notifee** | `setBackgroundMessageHandler` ở top-level `index.js`; `zod.safeParse()` cho payload MQTT & validation input; auto-reconnect exponential backoff. |

*(Lưu ý: `docker-compose.yml` tại gốc repo được giữ lại chỉ làm phương án dự phòng chạy cục bộ theo Hướng 2/3, không phải hạ tầng chính của Hướng 1).*

---

## 3. Hợp đồng Giao diện Bất biến (Interface Contract)

### 9 Nhánh Topic MQTT Chuẩn (`{code}` = `ESP32_SH_01`)
1. `smarthome/{code}/status` (ESP32 $\rightarrow$ Broker, QoS `1`, **Retain `true`**, LWT `"offline"` / Birth `"online"`)
2. `smarthome/{code}/telemetry` (ESP32 $\rightarrow$ Broker, mỗi `5000ms`, Retain `false`)
3. `smarthome/{code}/alerts` (ESP32 $\rightarrow$ Broker, event-driven qua `xAlertQueue`, Retain `false`)
4. `smarthome/{code}/state/relay` (ESP32 $\rightarrow$ Broker, **Retain `true`**)
5. `smarthome/{code}/state/security` (ESP32 $\rightarrow$ Broker, **Retain `true`**)
6. `smarthome/{code}/cmd/relay` (App/Server $\rightarrow$ ESP32, QoS `1`, Retain `false`)
7. `smarthome/{code}/cmd/security` (App/Server $\rightarrow$ ESP32, QoS `1`, Retain `false`)
8. `smarthome/{code}/keypad/request` (ESP32 $\rightarrow$ Server)
9. `smarthome/{code}/keypad/response` (Server $\rightarrow$ ESP32, QoS `1`)

### Giới hạn Môi trường Phát triển (Debian 13 Trixie Xfce)
- **Đã có sẵn:** `git 2.47.3`, `node v22.23.4`, `npm 10.9.9`, `python3 3.13.5`, `curl`, `openssl 3.5.7`.
- **Chưa cài:** `docker`, `java`, `adb` $\rightarrow$ **Ưu tiên phương án nhẹ:** dùng `mosquitto-clients` (`mosquitto_pub`/`mosquitto_sub`) để test TLS HiveMQ Cloud từ terminal và dùng **Expo Go** trên điện thoại thật (hoặc cài `openjdk-17-jdk` + `adb` nếu build APK).

---

## 4. Trạng thái Triển khai Theo Phase

| Phase | Phạm vi | Trạng thái | Ghi chú |
| :---: | :--- | :---: | :--- |
| **Phase 0** | Monorepo Scaffolding (`.gitignore`, `.env.example`, `docker-compose.yml`, thư mục gốc) | **Hoàn tất** | Đã đồng bộ chú thích Hướng 1. |
| **Phase 1** | Edge Firmware (`firmware/sketch.ino`, `diagram.json`, `libraries.txt`, `README.md`) | **Hoàn tất (TLS Ready)** | Đã nâng cấp `WiFiClientSecure` + `:8883` + stack `16384`. Chờ nạp URL HiveMQ Cloud thật để test Wokwi Web. |
| **Phase 2** | Server & Backend (`server/`: Prisma 6 bảng, MQTT Subscriber, Rule Engine, BullMQ, REST/Swagger) | **Chờ triển khai** | Phụ thuộc thông tin Cluster HiveMQ Cloud, Neon/Supabase, Upstash, Firebase Admin. |
| **Phase 3** | Mobile App (`mobile/`: React Native TypeScript, Clean Arch + MVVM, WSS `:8884`, FCM + Notifee) | **Chờ triển khai** | Có thể phát triển song song với Wokwi ngay sau khi có HiveMQ Cloud (test qua MQTTX). |
| **Phase 4–5** | Tài liệu, Slide, Video & Kiểm thử E2E (`TC-01..TC-08`) | **Tài liệu `/docs` đã sẵn sàng** | Cần cập nhật 06 URL Public sau khi hoàn tất code & deploy. |
