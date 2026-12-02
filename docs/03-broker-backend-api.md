[← Chương trước](./02-hardware-wokwi.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./04-push-notification.md)

# CHƯƠNG 3: THIẾT KẾ CLOUD BROKER (EMQX SERVERLESS), CSDL NEON & RENDER REST API (BÀI LAB 2 – 20%)

## 3.1. Kiến trúc Cloud Broker (EMQX Cloud Serverless) & Backend trên Render

Để đáp ứng đầy đủ các tiêu chí của **Phần Server – Bài lab 2 (20%)** trên [phieu-cham.md](../references/phieu-cham.md#L37-L43) với chi phí `$0` ổn định lâu dài, hệ thống triển khai theo **Hướng 1 — Cloud Phân tán Miễn phí Toàn phần**:

1. **EMQX Cloud Serverless v5 (Managed MQTT Broker):**
   - Deployment thực tế: **`brokerbro`** (`yfdc22a2.ala.asia-southeast1.emqxsl.com`, Region *Asia-Pacific | Google Cloud*, Free Tier: 1,000 Sessions / 1M Session Minutes & 1GB Traffic mỗi tháng, Spend Limit `$0.00`).
   - Hỗ trợ **bắt buộc TLS** trên 2 cổng chuẩn:
     - Cổng **`8883` (MQTTS over TLS):** Dành cho ESP32 (`WiFiClientSecure` + `PubSubClient`) và Backend Node.js (`mqtts://`).
     - Cổng **`8084` (WebSockets Secure – WSS `/mqtt`):** Dành cho ứng dụng **React Native** (`wss://.../mqtt`).
   - Chứng chỉ Root CA: `emqxsl-ca.crt` (nếu cấu hình verify CA chặt).
   - Hỗ trợ đầy đủ MQTT v3.1.1 / v5.0, **QoS 1**, cờ **Retain**, **Last Will & Testament (LWT)**, đa client đồng thời và quản trị phân quyền qua **Access Control (Authentication & Authorization)**.
2. **Backend Node.js (v20+ LTS) + TypeScript trên Render:**
   - Đóng vai trò **Privileged MQTT Client** (`backend_service`) kết nối tới EMQX Cloud qua `mqtts://...:8883`: lắng nghe `smarthome/+/telemetry`, `alerts`, `status`, `keypad/request` để ghi log PostgreSQL, chạy `RuleEngine` và đẩy job vào BullMQ.
   - Cung cấp **HTTPS RESTful API + Swagger UI** (`/api-docs`) + endpoint `GET /health` để duy trì uptime.
3. **Lưu trữ & Hàng đợi Cloud SSL:**
   - **Neon / Supabase (PostgreSQL 16):** Chuỗi kết nối bắt buộc `?sslmode=require`.
   - **Upstash (Redis + BullMQ):** Chuỗi kết nối bảo mật `rediss://`.

```mermaid
flowchart TD
    subgraph Clients["Client & Thiết bị"]
        ESP["ESP32 Wokwi\n(User: esp32_sh_01)"]
        RN["React Native App\n(User: homeowner_01)"]
    end

    subgraph BrokerLayer["EMQX Cloud Serverless v5 (TLS Managed Broker)"]
        Auth["Default Authentication\n(Username + Password)"]
        ACL["Default Authorization (ACL)\n(Allow / Deny Topic Rules)"]
        Router["Pub/Sub Router\n(QoS 0/1, Retain, LWT)"]
        Auth --> ACL --> Router
    end

    subgraph BackendLayer["Backend Service on Render (Node.js + TypeScript)"]
        Sub["Privileged MQTT Client\n(User: backend_service)"]
        Rule["Automation & Alert Engine"]
        REST["HTTPS REST API + Swagger UI\n(JWT Guard + Zod + GET /health)"]
        PG[("Neon / Supabase PostgreSQL\n(6 bảng ERD, ?sslmode=require)")]
        Redis[("Upstash Redis + BullMQ\n(Cache & Queue, rediss://)")]

        Sub --> Rule
        Sub -->|"SSL"| PG
        Sub -->|"rediss://"| Redis
        REST <-->|"SSL"| PG
        REST <-->|"rediss://"| Redis
        Rule -->|"Publish cmd / keypad response"| Sub
        Rule -->|"Push Job"| Redis
    end

    ESP <-->|"MQTTS TLS :8883"| Auth
    RN <-->|"WSS TLS :8084 (/mqtt)"| Auth
    Router <-->|"MQTTS TLS :8883"| Sub
    RN <-->|"HTTPS REST API"| REST
```

---

## 3.2. Quy hoạch MQTT Topic Tree, QoS, Retain, LWT & Access Control

### A. Bảng Quy hoạch Topic Chuẩn (Single Source of Truth)

| Topic (`{code}` = `ESP32_SH_01`) | Chiều truyền | QoS | Retain | Mô tả & Schema JSON |
| :--- | :--- | :---: | :---: | :--- |
| `smarthome/{code}/status` | ESP32 $\rightarrow$ Broker | `1` | `true` | LWT (`"offline"`) và Birth message (`"online"`). Client mới biết ngay trạng thái sống của ESP32. |
| `smarthome/{code}/telemetry` | ESP32 $\rightarrow$ Broker | `0` / `1` | `false` | Gửi mỗi 5s: `temperature`, `humidity`, `pm25`, `soilMoisture`, `distanceCm`, `upsVoltage`, `gasPpm`, `door1Open`, `door2Open`, `securityArmed`, `relayState`, `light`, `shadePercent`. |
| `smarthome/{code}/alerts` | ESP32 $\rightarrow$ Broker | `1` | `false` | Sự kiện khẩn từ `xAlertQueue` (`INTRUSION`, `POWER_LOSS`, `HIGH_PM25`, `GAS_LEAK`). |
| `smarthome/{code}/state/relay` | ESP32 $\rightarrow$ Broker | `1` | `true` | Trạng thái thực tế của Relay (`{"relayState": true}`). |
| `smarthome/{code}/state/security` | ESP32 $\rightarrow$ Broker | `1` | `true` | Trạng thái thực tế chế độ An ninh (`{"securityArmed": true}`). |
| `smarthome/{code}/state/light` | ESP32 $\rightarrow$ Broker | `1` | `true` | Trạng thái đèn NeoPixel (`{"lightOn": true, "brightness": 80, "mode": "WARM"}`). |
| `smarthome/{code}/state/shade` | ESP32 $\rightarrow$ Broker | `1` | `true` | Trạng thái góc mở Rèm/Cổng Servo (`{"shadePercent": 100}`). |
| `smarthome/{code}/cmd/relay` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh đóng/ngắt Relay (`{"relayState": true, "manualOverride": true}`). |
| `smarthome/{code}/cmd/security` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh bật/tắt chế độ chống trộm (`{"securityArmed": false}`). |
| `smarthome/{code}/cmd/light` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh đèn RGB (`{"lightOn": true, "brightness": 80, "mode": "WARM"|"NEUTRAL"|"COOL"}`). |
| `smarthome/{code}/cmd/shade` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh kéo Rèm/Cổng Servo (`{"shadePercent": 0..100}`). |
| `smarthome/{code}/keypad/request` | ESP32 $\rightarrow$ Server | `1` | `false` | Gửi mã PIN 4 số từ Keypad (`{"deviceCode": "ESP32_SH_01", "pinCode": "2580"}`). |
| `smarthome/{code}/keypad/response` | Server $\rightarrow$ ESP32 | `1` | `false` | Kết quả xác thực PIN (`{"authenticated": true, "locked": false, "message": "..."}`). |

### B. Xác thực & Phân quyền trên EMQX Cloud Console (Access Control)

Thiết lập tại **Access Control $\rightarrow$ Authentication** (tạo 3 tài khoản) và **Access Control $\rightarrow$ Authorization $\rightarrow$ Default Authorization (Username)**:

> [!WARNING] **Lưu ý chế độ mặc định của EMQX Cloud Authorization:** Mặc định EMQX Cloud bật **Blacklist mode** (*các yêu cầu không khớp rule sẽ được Allow*). Do đó, để phân quyền chặt chẽ (`B3`), sau khi thêm các rule **Allow** bên dưới cho từng `Username`, **BẮT BUỘC thêm rule `Deny` cho `All` trên `smarthome/#`** ở cuối danh sách (hoặc chuyển sang **Whitelist mode** nếu dùng) để chặn mọi hành vi Publish/Subscribe ngoài phạm vi cho phép.

| Username | Action / Permission | Topic Filter | Vai trò bảo mật |
| :--- | :--- | :--- | :--- |
| **`esp32_sh_01`** | `Publish` (`Allow`) | `smarthome/ESP32_SH_01/status`<br>`smarthome/ESP32_SH_01/telemetry`<br>`smarthome/ESP32_SH_01/alerts`<br>`smarthome/ESP32_SH_01/state/#`<br>`smarthome/ESP32_SH_01/keypad/request` | Thiết bị biên chỉ gửi dữ liệu cảm biến, trạng thái LWT/Relay/Security và yêu cầu xác thực PIN của chính mình. |
| **`esp32_sh_01`** | `Subscribe` (`Allow`) | `smarthome/ESP32_SH_01/cmd/#`<br>`smarthome/ESP32_SH_01/keypad/response` | Thiết bị biên chỉ nhận lệnh điều khiển và kết quả xác thực PIN từ Server/App. |
| **`homeowner_01`** | `Subscribe` (`Allow`) | `smarthome/ESP32_SH_01/status`<br>`smarthome/ESP32_SH_01/telemetry`<br>`smarthome/ESP32_SH_01/alerts`<br>`smarthome/ESP32_SH_01/state/#` | Ứng dụng React Native đọc cảm biến, cảnh báo và trạng thái thực từ ESP32. |
| **`homeowner_01`** | `Publish` (`Allow`) | `smarthome/ESP32_SH_01/cmd/#` | Chỉ được gửi lệnh điều khiển (`cmd/relay`, `cmd/security`); **bị chặn (`Deny`)** giả mạo gói `telemetry` hoặc `keypad/response`. |
| **`backend_service`** | `All` (`Allow`) | `smarthome/#` | Tài khoản đặc quyền cho Backend trên Render lưu log, chạy Rule Engine và phản hồi PIN. |
| **`All Users`** *(Fallback)* | `All` (`Deny`) | `smarthome/#` | Luật chặn cuối cùng (Whitelist enforcement) đảm bảo mọi topic không khai báo `Allow` đều bị từ chối. |

> [!IMPORTANT] **Chuỗi kết nối SSL bắt buộc cho Backend trên Render:**
> - MQTT Broker (EMQX Cloud): `mqtts://yfdc22a2.ala.asia-southeast1.emqxsl.com:8883`
> - PostgreSQL (Neon/Supabase): `postgresql://user:pass@ep-xxx.aws.neon.tech/smarthome_iot?sslmode=require`
> - Redis (Upstash): `rediss://default:pass@xxx.upstash.io:6379` (cần cấu hình `tls: {}` trong `ioredis` / `BullMQ`).

---

## 3.3. Thiết kế lược đồ cơ sở dữ liệu (PostgreSQL ERD – 6 bảng)

```mermaid
erDiagram
    USERS ||--o{ DEVICES : "sở hữu"
    USERS ||--o{ USER_FCM_TOKENS : "đăng ký"
    DEVICES ||--o{ SENSOR_LOGS : "ghi nhận"
    DEVICES ||--o{ ACCESS_LOGS : "lưu vết ra vào"
    DEVICES ||--o{ AUTOMATION_RULES : "áp dụng"

    USERS {
        uuid id PK
        string email UK
        string password_hash
        string full_name
        timestamp created_at
    }

    DEVICES {
        uuid id PK
        uuid user_id FK
        string device_code UK "ESP32_SH_01"
        string mqtt_username UK
        string keypad_pin_hash
        boolean relay_state
        boolean security_armed
        boolean light_on
        int light_brightness
        string light_mode "WARM | NEUTRAL | COOL"
        int shade_percent
        boolean is_online
        timestamp last_seen_at
    }

    SENSOR_LOGS {
        bigserial id PK
        uuid device_id FK
        float temperature
        float humidity
        int pm25
        int soil_moisture
        float distance_cm
        float ups_voltage
        int gas_ppm
        boolean door1_open
        boolean door2_open
        timestamp recorded_at
    }

    ACCESS_LOGS {
        bigserial id PK
        uuid device_id FK
        string event_type "KEYPAD_UNLOCK | KEYPAD_FAIL | INTRUSION | REMOTE_CTRL | SCENE_RUN"
        boolean is_success
        string description
        timestamp created_at
    }

    AUTOMATION_RULES {
        uuid id PK
        uuid device_id FK
        string metric "pm25 | soil_moisture | temperature | ups_voltage | gas_ppm"
        string operator "GT | LT | EQ"
        float threshold_value
        string action_type "RELAY_ON | RELAY_OFF | PUSH_ALERT"
        boolean is_active
    }

    USER_FCM_TOKENS {
        uuid id PK
        uuid user_id FK
        string token UK
        string platform "ANDROID | IOS"
        boolean is_active
        timestamp updated_at
    }
```

> [!NOTE] **Chỉ mục chuỗi thời gian:** Bảng `SENSOR_LOGS` đánh Composite Index `(device_id, recorded_at DESC)` để tối ưu truy vấn biểu đồ lịch sử trên React Native ($< 20\text{ ms}$).

---

## 3.4. Đặc tả Cloud RESTful API Endpoints (Swagger UI tại `/api-docs`)

| Nhóm | Method | Endpoint URL | Xác thực | Mô tả nghiệp vụ |
| :--- | :---: | :--- | :--- | :--- |
| **Health** | `GET` | `/` & `/health` | Public | Trả trạng thái dịch vụ và dùng cho UptimeRobot ping mỗi 10 phút giữ Render Free luôn thức. |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Đăng nhập lấy `accessToken` (JWT) và thông số WSS (`:8084`) kết nối EMQX Cloud cho React Native. |
| **Monitor** | `GET` | `/api/v1/devices/:code/latest` | `Bearer JWT` | Lấy snapshot cảm biến & trạng thái thiết bị gần nhất từ Upstash Redis / Neon PostgreSQL. |
| **History** | `GET` | `/api/v1/sensors/history` | `Bearer JWT` | Truy vấn lịch sử theo `?deviceCode=...&from=...&to=...&limit=100` để vẽ biểu đồ. |
| **Access Log** | `GET` | `/api/v1/devices/:code/access-logs` | `Bearer JWT` | Lấy nhật ký mở khóa Keypad, đột nhập, kích hoạt kịch bản và điều khiển từ xa. |
| **Control** | `POST` | `/api/v1/devices/:code/control` | `Bearer JWT` | Endpoint dự phòng (Backend đồng thời Publish `cmd/relay` / `cmd/security` và xóa cache). |
| **Scenes** | `POST` | `/api/v1/devices/:code/scenes/:sceneId` | `Bearer JWT` | Kích hoạt kịch bản sống 1 chạm (`HOME` / `AWAY` / `NIGHT`), đồng bộ Relay + Armed + AccessLog. |
| **Rules** | `GET/POST/PUT/DELETE` | `/api/v1/devices/:code/rules` | `Bearer JWT` | Quản trị (thêm, sửa, bật/tắt, xóa) ngưỡng tự động hóa (Rule Engine). |
| **Security** | `PUT` | `/api/v1/devices/:code/pin` | `Bearer JWT` | Đổi mật khẩu 4 số cho Keypad 3x4 từ xa (validate Zod `^\d{4}$`). |
| **Push Token** | `POST` | `/api/v1/notifications/token` | `Bearer JWT` | Đăng ký hoặc làm mới `fcmToken` của thiết bị React Native vào `USER_FCM_TOKENS`. |

---

[← Chương trước](./02-hardware-wokwi.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./04-push-notification.md)
