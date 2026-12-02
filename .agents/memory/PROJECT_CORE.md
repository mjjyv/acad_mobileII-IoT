# PROJECT_CORE — Nhận thức Cốt lõi Dự án (Living Core Awareness)

> **Cập nhật lần cuối:** 2026-12-02 | **Trạng thái:** Phase 0, Phase 1 và mã nguồn **Phase 2 (`server/`)** đã hoàn tất & kiểm thử E2E thành công với EMQX Cloud + Supabase + Upstash + Firebase; sẵn sàng deploy Render và bước sang **Phase 3 (`mobile/` — React Native 60% điểm)**.

---

## 1. Danh tính & Mục tiêu Sống còn của Dự án

- **Tên repository:** `acad_mobileII-IoT` (`git@github.com:mjjyv/acad_mobileII-IoT.git`)
- **Học phần:** Lập trình Di động 2 — **Đồ án SmartHome IoT (100% Mô phỏng Wokwi)**
- **Chuẩn đánh giá bất biến (`references/phieu-cham.md`):**
  - **A. Ứng dụng Di động (`mobile/` — React Native TypeScript):** **60% (`6,0` điểm)**
  - **B. Server / MQTT Broker (`server/` — EMQX Cloud Serverless + Node.js/TS):** **20% (`2,0` điểm)**
  - **C. Thiết bị biên (`firmware/` — ESP32 Wokwi):** **20% (`2,0` điểm)**
  - **Đầu ra bắt buộc:** 06 đường dẫn Public (Source React Native, Source/Config Broker & Backend, Source ESP32 & Wokwi Link, Báo cáo PDF/Word, Slide thuyết trình, Video demo).

---

## 2. Kiến trúc Chuẩn Hiện hành — Hướng 1 (Fully Managed Free Cloud)

Dự án vận hành theo mô hình **Contract-First Hybrid (EMQX MQTTS/WSS + HTTPS REST API + FCM)**:

| Thành phần | Nền tảng / Công nghệ | Giao thức & Cổng | Ghi chú Ràng buộc |
| :--- | :--- | :--- | :--- |
| **Edge Simulator (`firmware/`)** | Wokwi Web (`board-esp32-devkit-c-v4`), FreeRTOS Dual-Core, `PubSubClient`, `ArduinoJson` v7 | Wi-Fi `Wokwi-GUEST` $\rightarrow$ **MQTTS TLS `:8883`** (`WiFiClientSecure`) | Stack `TaskCloudSync` $\ge 16384$ bytes + `esp_task_wdt` `30s` (`idle_core_mask = 0`) + `setHandshakeTimeout(30)` để chống WDT reset khi bắt tay TLS trên Wokwi; 3 biến trở bắt buộc dùng **ADC1** (`32, 34, 35`); OLED dùng `board-ssd1306`; Keypad 4x4 nối 7 chân `R1..R4`, `C1..C3` bỏ trống `C4`. |
| **MQTT Broker** | **EMQX Cloud Serverless v5** (`brokerbro`: `yfdc22a2.ala.asia-southeast1.emqxsl.com`) | **MQTTS `:8883`** (ESP32/Backend), **WSS `:8084` (`/mqtt`)** (React Native) | Chuyển từ HiveMQ Cloud sang EMQX Cloud do HiveMQ ngừng cấp gói Serverless Free. Cần tạo 3 user trong *Authentication* và thêm rule *Allow* + fallback `Deny` (`smarthome/#`) trong *Default Authorization* (mặc định là Blacklist mode). |
| **Cloud Backend (`server/`)** | Node.js v20+ / TypeScript, Express/Fastify, Prisma, Zod, BullMQ, `firebase-admin` trên **Render** | HTTPS REST API + Swagger `/api-docs` + `GET /health` | Render Free chỉ mở HTTP/HTTPS (không chạy raw TCP Mosquitto `:1883`) và ngủ đông sau 15 phút không request $\rightarrow$ cần ping `/health` mỗi 10 phút. |
| **Database & Queue** | **Supabase** (PostgreSQL 16) + **Upstash** (Redis) | `postgresql://...?sslmode=require` (Session Pooler IPv4 `:5432`), `rediss://...` | 6 bảng ERD (`USERS`, `DEVICES`, `SENSOR_LOGS` có index `(device_id, recorded_at DESC)`, `ACCESS_LOGS`, `AUTOMATION_RULES`, `USER_FCM_TOKENS`). |
| **Mobile App (`mobile/`)** | **React Native (TypeScript)** — Clean Architecture + MVVM (Expo Go / CLI) | MQTT over **WSS `:8084`**, HTTPS REST (`axios`), **FCM + Notifee** | `setBackgroundMessageHandler` ở top-level `index.js`; `zod.safeParse()` cho payload MQTT & validation input; auto-reconnect exponential backoff. |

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
- **Chưa cài:** `docker`, `java`, `adb` $\rightarrow$ **Ưu tiên phương án nhẹ:** dùng `mosquitto-clients` (`mosquitto_pub`/`mosquitto_sub`) để test TLS EMQX Cloud từ terminal và dùng **Expo Go** trên điện thoại thật (hoặc cài `openjdk-17-jdk` + `adb` nếu build APK).

---

## 4. Trạng thái Triển khai Theo Phase

| Phase | Phạm vi | Trạng thái | Ghi chú |
| :---: | :--- | :---: | :--- |
| **Phase 0** | Monorepo Scaffolding (`.gitignore`, `.env.example`, `docker-compose.yml`, thư mục gốc) | **Hoàn tất** | Đã cập nhật địa chỉ EMQX Cloud Serverless. |
| **Phase 1** | Edge Firmware (`firmware/sketch.ino`, `diagram.json`, `libraries.txt`, `README.md`) | **Hoàn tất 100% (Public)** | Wokwi Public URL: `https://wokwi.com/projects/482193135723911169`. Đã chạy ổn định với EMQX TLS `:8883`. |
| **Phase 2** | Server & Backend (`server/`: Prisma 6 bảng, MQTT Subscriber, Rule Engine, BullMQ, REST/Swagger) | **Hoàn tất & Sẵn sàng Render** | Đã `db push` + `seed` Supabase, pass E2E với EMQX `:8883`, Upstash `rediss://`, Firebase Admin. Đã chuyển `prisma`, `typescript`, `@types/*` sang `dependencies` và cố định `engines.node` (`>=20 <23`) trong `server/package.json` để build `NODE_ENV=production` trên Render. |
| **Phase 3** | Mobile App (`mobile/`: Expo React Native TypeScript, Clean Arch + MVVM, `paho-mqtt` WSS `:8084`, Push 3 trạng thái) | **Hoàn tất (Pass Typecheck)** | Đã dựng đầy đủ Login, Dashboard Real-time + LWT, Điều khiển Relay/Armed QoS 1, Biểu đồ SVG lịch sử, Đổi PIN 4 số, Automation Rules, Nhật ký & AlertDetail Deep Link (`tsc --noEmit` 0 lỗi). |
| **Phase 4–5** | Tài liệu, Slide, Video & Kiểm thử E2E (`TC-01..TC-08`) | **Tài liệu `/docs` đã đồng bộ v2.2** | Cần cập nhật 06 URL Public sau khi hoàn tất code & deploy. |
