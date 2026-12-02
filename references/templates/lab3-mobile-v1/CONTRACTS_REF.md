# Bản Lưu trữ Tham chiếu Lab 3 (`lab3-mobile-v1`) — Snapshot Tại Commit `40ec5b4`

Thư mục `mobile/` bên cạnh chứa toàn bộ mã nguồn sạch (31 tệp, đã loại trừ `node_modules/`, `.expo/`, `.env`, `google-services.json`, `package-lock.json`) của Phase 3 tại thời điểm hoàn thiện giao diện 2.5D Isometric, Smart Scenes, Rule Builder và kiểm thử Web thành công.

## 1. Hợp đồng Kết nối Cloud (Lab 1 & Lab 2 Hiện hữu)
- **Wokwi Edge Node (`firmware/`):** `https://wokwi.com/projects/482193135723911169` (`ESP32_SH_01`)
  - Cảm biến: `DHT22` (`GPIO 26`), `pot_soil` (`GPIO 34`), `pot_pm25` (`GPIO 35`), `pot_ups` (`GPIO 32` dải `0..4.2V`, cảnh báo `< 3.3V`), `HC-SR04` (`TRIG 19`, `ECHO 18`), `sw_door1` (`GPIO 25`), `sw_door2` (`GPIO 27`), `Keypad 3x4` (`13,14,16,17` & `33,4,5`), `Relay + LED` (`GPIO 23`), `OLED SSD1306` (`0x3C`, `SDA 21`, `SCL 22`).
- **MQTT Broker (EMQX Cloud Serverless v5):**
  - Host: `yfdc22a2.ala.asia-southeast1.emqxsl.com`
  - ESP32 & Backend: `MQTTS :8883` (`esp32_sh_01`, `backend_service`)
  - Mobile App: `wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt` (`homeowner_01`)
- **9 Nhánh MQTT Topic chuẩn (`smarthome/ESP32_SH_01/...`):**
  1. `status` (Retain + LWT `"online"` / `"offline"`)
  2. `telemetry` (ESP32 $\rightarrow$ Server/App mỗi `5s`)
  3. `alerts` (ESP32 $\rightarrow$ Server/App tức thì)
  4. `state/relay` (Retain `{ "relayState": boolean }`)
  5. `state/security` (Retain `{ "securityArmed": boolean }`)
  6. `cmd/relay` (App/Server $\rightarrow$ ESP32 `{ "relayState": boolean, "manualOverride": boolean }`)
  7. `cmd/security` (App/Server $\rightarrow$ ESP32 `{ "securityArmed": boolean }`)
  8. `keypad/request` (ESP32 $\rightarrow$ Server `{ "deviceCode": string, "pinCode": "^\d{4}$" }`)
  9. `keypad/response` (Server $\rightarrow$ ESP32 `{ "authenticated": boolean, "locked": boolean, "message": string }`)

## 2. Hợp đồng REST API (`server/` — Local `:3100` / Render HTTPS)
- `GET /` & `GET /health`: Kiểm tra trạng thái server & MQTT connection.
- `POST /api/v1/auth/login`: Đăng nhập (`admin@smarthome.local` / `Admin123!` khi seed) trả JWT + metadata MQTT.
- `GET /api/v1/devices/:code/latest`: Snapshot mới nhất (Redis Cache / Supabase PostgreSQL).
- `GET /api/v1/sensors/history`: Lịch sử cảm biến (`?deviceCode=ESP32_SH_01&limit=...`).
- `GET /api/v1/devices/:code/access-logs`: Nhật ký ra vào, điều khiển, kịch bản & cảnh báo.
- `POST /api/v1/devices/:code/control`: Điều khiển `relayState` / `securityArmed` + xóa Redis cache.
- `POST /api/v1/devices/:code/scenes/:sceneId`: Kịch bản `HOME | AWAY | NIGHT`.
- `GET/POST/PUT/DELETE /api/v1/devices/:code/rules(/:ruleId)`: Quản trị Automation Rules (`pm25`, `soil_moisture`, `temperature`, `ups_voltage`).
- `PUT /api/v1/devices/:code/pin`: Đổi mã PIN 4 số Keypad 3x4.
- `POST/DELETE /api/v1/notifications/token`: Đăng ký / hủy FCM device token.
