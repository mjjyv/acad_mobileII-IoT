[← Chương trước](./04-push-notification.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./06-testing-handover.md)

# CHƯƠNG 5: PHÂN TÍCH THIẾT KẾ UML & KIẾN TRÚC REACT NATIVE (BÀI LAB 3 – 60%)

Phần ứng dụng di động **React Native (TypeScript)** chiếm **60% tổng điểm đồ án (`6,0/10`)** theo [phieu-cham.md](../references/phieu-cham.md#L29-L36), tập trung vào 5 tiêu chí kỹ thuật: *UI/UX*, *Kết nối Broker Pub/Sub*, *Hiển thị & Điều khiển thời gian thực*, *Chất lượng mã nguồn* và *Xử lý lỗi/độ ổn định*.

## 5.1. Biểu đồ Use Case tổng quát & Đặc tả tác nhân

```mermaid
flowchart LR
    User(["Chủ nhà\n(React Native App)"])
    ESP(["Thiết bị biên\n(ESP32 Wokwi)"])
    PushGW(["Cloud Push Gateway\n(FCM / APNs)"])

    subgraph System["HỆ THỐNG SMARTHOME IOT"]
        UC1("UC01: Đăng nhập & Cấu hình kết nối Broker")
        UC2("UC02: Giám sát cảm biến Real-time qua MQTT")
        UC3("UC03: Xem biểu đồ lịch sử cảm biến (REST API)")
        UC4("UC04: Điều khiển Relay & Chế độ An ninh qua MQTT")
        UC5("UC05: Đổi mã PIN Keypad & Cài đặt ngưỡng Rule")
        UC6("UC06: Xuất bản Telemetry, LWT & Xác thực PIN tại chỗ")
        UC7("UC07: Phát hiện đột nhập / Mất điện & Đẩy cảnh báo")
        UC8("UC08: Nhận Push Notification (Foreground/BG/Killed)")
    end

    User --- UC1
    User --- UC2
    User --- UC3
    User --- UC4
    User --- UC5
    User --- UC8

    ESP --- UC6
    ESP --- UC7

    UC7 -.->|"«include»"| PushGW
    PushGW --- UC8
```

---

## 5.2. Biểu đồ Hoạt động luồng Kiểm soát vào ra Keypad 3x4 (qua MQTT)

```mermaid
flowchart TD
    Start([Người dùng bấm phím trên Keypad Wokwi]) --> InputPIN[Nhập 4 chữ số + '#' trên Keypad]
    InputPIN --> DisplayMask[OLED hiển thị dấu '*' che mật khẩu]
    DisplayMask --> PubReq[ESP32 Publish tới smarthome/ESP32_SH_01/keypad/request]
    PubReq --> BackendCheck{Backend đối chiếu\nmã PIN hash trong PostgreSQL?}

    BackendCheck -->|Hợp lệ| LogOK[Ghi ACCESS_LOGS is_success=true + Reset failCount=0]
    LogOK --> PubOK[Backend Publish authenticated=true tới keypad/response]
    PubOK --> Unlock[ESP32 tắt Armed, mở Relay 5s, OLED báo ACCESS GRANTED]
    Unlock --> End([Kết thúc])

    BackendCheck -->|Sai PIN| IncFail[Tăng biến đếm failCount + 1 & Ghi ACCESS_LOGS]
    IncFail --> Check3{failCount >= 3?}
    Check3 -->|Chưa đủ 3 lần| PubRetry[Publish authenticated=false, locked=false]
    PubRetry --> OLEDWrong[OLED báo WRONG PIN -> Thử lại]
    OLEDWrong --> InputPIN

    Check3 -->|Đủ 3 lần| PubLock[Publish authenticated=false, locked=true]
    PubLock --> EnqueuePush[Backend đẩy Job BullMQ -> Gửi FCM Push]
    EnqueuePush --> Lock30s[ESP32 khóa Keypad 30s & App nhận cảnh báo]
    Lock30s --> End
```

---

## 5.3. Biểu đồ Lớp (Class Diagram)

```mermaid
classDiagram
    class SmartHomeDevice {
        +string deviceCode
        +string deviceName
        +boolean isOnline
        +boolean relayState
        +boolean securityArmed
        +Date lastSeenAt
    }

    class SensorTelemetry {
        +number temperature
        +number humidity
        +number pm25
        +number soilMoisture
        +number distanceCm
        +number upsVoltage
        +boolean door1Open
        +boolean door2Open
        +Date recordedAt
        +isAirPolluted() boolean
        +isSoilDry() boolean
        +isUpsLow() boolean
    }

    class SecurityAlert {
        +number id
        +string alertType
        +string severity
        +string message
        +boolean isRead
        +Date createdAt
    }

    class MqttService {
        -client: MqttClient
        -connectionStatus: ConnectionStatus
        +connect(config: MqttConfig) Promise~void~
        +subscribeDeviceTopics(deviceCode: string) void
        +publishCommand(topic: string, payload: object, qos: 0 | 1) void
        +reconnectWithBackoff() void
        +disconnect() void
    }

    class DeviceRepository {
        <<interface>>
        +getLatestTelemetry(code: string) Promise~SensorTelemetry~
        +getHistory(code: string, from: Date, to: Date) Promise~SensorTelemetry[]~
        +updateKeypadPin(code: string, newPin: string) Promise~void~
        +getAccessLogs(code: string) Promise~SecurityAlert[]~
    }

    SmartHomeDevice "1" *-- "1..*" SensorTelemetry : nhận từ MQTT
    SmartHomeDevice "1" *-- "0..*" SecurityAlert : phát sinh
    DeviceRepository ..> SmartHomeDevice : quản lý
    MqttService ..> SensorTelemetry : parse & validate JSON
```

---

## 5.4. Kiến trúc mã nguồn React Native TypeScript (Clean Arch + MVVM)

```plaintext
mobile/
├── index.js                         # Đăng ký messaging().setBackgroundMessageHandler() ở top-level
├── package.json                     # mqtt/react-native-mqtt, @react-native-firebase/messaging, @notifee/react-native, axios, zustand, zod
└── src/
    ├── core/
    │   ├── components/              # GlobalAlertToast.tsx (Thông báo nổi đa tab kèm mở AlertDetail)
    │   ├── config/                  # EMQX WSS URL (wss://...:8084/mqtt), Render REST Base URL, Topic builder
    │   ├── network/                 # Axios Client (JWT Interceptor) & MqttService (Auto-reconnect + Status)
    │   ├── services/                # pushNotificationService.ts (2 kênh safety_critical / rule_warning, Local/Expo/Web Push & Deep Link)
    │   ├── utils/                   # Zod validators (PIN 4 số, ngưỡng Rule, Broker Host/Port)
    │   └── theme/                   # Design tokens, Colors, Typography nhất quán
    │
    ├── features/
    │   ├── auth/                    # Đăng nhập JWT, cấu hình Broker & hủy FCM Token khi logout
    │   ├── controls/                # Phase 3: Ngôi nhà 2.5D SVG, Đèn NeoPixel (Nhóm 1), Rèm Servo (Nhóm 4), Smart Scenes (Nhóm 6)
    │   │   └── presentation/
    │   │       ├── components/      # SmartHome25DView.tsx, SmartScenesBar.tsx, SmartLightingCard.tsx, SmartShadeCard.tsx
    │   │       └── screens/         # ControlsScreen.tsx (width 90%, chia 6/4 phân nền vùng)
    │   ├── dashboard/               # Giám sát cảm biến Real-time, Biểu đồ lịch sử & Điều khiển Relay/Armed
    │   │   ├── data/                # deviceRepository.ts (latest, history, rules CRUD, control, scenes, access-logs, pin)
    │   │   ├── domain/              # Entities + resolveMetricRuleThresholds (ngưỡng động DB), Rule metadata, sensorSimulator.ts
    │   │   └── presentation/
    │   │       ├── viewmodels/      # useDashboardStore.ts (Mặc định Wokwi LIVE_ONLY + Persistence + Controls/Scenes + Toast/MQTT)
    │   │       ├── screens/         # DashboardScreen.tsx (width 90%, chia 6/4 phân nền vùng), SensorChartScreen.tsx (7 kênh + ngưỡng động)
    │   │       └── components/      # ConnectionBanner.tsx, SimulationControlBar.tsx, SafetyAlertBanner.tsx, SensorCard.tsx, SensorHoverPreview.tsx, DoorSecurityCard.tsx (LWT Lock)
    │   │
    │   └── security/                # Luật tự động hóa, Nhật ký ra vào (đánh dấu kiểm tra), Đổi mã PIN Keypad 3x4 & Chi tiết cảnh báo
    │       ├── data/
    │       ├── domain/
    │       └── presentation/
    │           ├── components/      # KeypadPinSection.tsx, AccessLogsSection.tsx, AutomationRulesSection.tsx
    │           └── screens/         # SecurityScreen.tsx (chia 6/4), AlertDetailScreen.tsx, SettingsScreen.tsx
    │
    └── navigation/                  # AppNavigator.tsx (5 BottomTabs + Navbar Sự kiện + GlobalAlertToast + AlertDetail + Push Listeners)
```

### Quy chuẩn Thực thi Bắt buộc trên React Native

1. **Giao diện & UX (`1,0đ`):** Tuân thủ chuẩn **Editorial Taste UI** (`.agents/skills/editorial-taste-ui/SKILL.md`: nền `#FAF9F6`/`#FFFFFF`, viền hairline `1px` `#E6E4DD`, chữ `#191919`, xanh `#1A8917`, cam `#FF6719`). Banner trạng thái kép ở đầu Dashboard (`EMQX Broker WSS` + `ESP32 LWT`), `SafetyAlertBanner`, lưới thẻ `SensorCard` 7 chỉ số đổi màu theo ngưỡng (`Gas > 600 ppm`, `PM2.5 > 150 µg/m³`, `UPS < 3.30 V`, `Đất < 30 %`, `Nhiệt độ > 38 °C`, `HC-SR04 < 50 cm`); `DoorSecurityCard` giám sát 2 cửa + công tắc `Armed/Relay` `QoS 1`; tab **`Điều khiển`** (Phase 3) trực quan hóa **Ngôi nhà 2.5D SVG**, **Đèn NeoPixel (Dimming + Color Mode)**, **Rèm Servo (0–100%)** và **3 Kịch bản 1 chạm (`HOME`/`AWAY`/`NIGHT`)**; `SensorChartScreen` SVG 7 kênh; **Đổi PIN 4 số**, **Nhật ký ra vào (3 bộ lọc + đánh dấu kiểm tra)** & **Automation Rules** trên tab `An ninh`.
2. **Kết nối Broker & Pub/Sub (`1,0đ`):** `MqttService` kết nối tới **EMQX Cloud Serverless** qua giao thức **`wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt`** (bắt buộc bật TLS và gửi kèm tài khoản `homeowner_01`), tự động subscribe `smarthome/ESP32_SH_01/#` ngay sau khi `connect` thành công và đọc ngay thông điệp `Retain` lúc mới mở app.
3. **Hiển thị & Điều khiển ESP32 (`1,5đ`):** Publish lệnh JSON vào `.../cmd/relay` và `.../cmd/security` với `QoS 1`, hiển thị trạng thái chờ đồng bộ cho tới khi nhận xác nhận từ `.../state/relay` hoặc `.../state/security`.
4. **Xử lý lỗi & Độ ổn định (`0,5đ`):**
   - Tự động kết nối lại MQTT theo exponential backoff khi mất mạng hoặc chuyển đổi Wi-Fi/4G.
   - Bọc `zod.safeParse()` cho mọi gói JSON từ MQTT Broker để tránh crash ứng dụng nếu có gói tin lỗi định dạng.
   - Kiểm tra dữ liệu đầu vào trước khi gửi (PIN 4 chữ số `^\d{4}$`, ngưỡng PM2.5 `[0..500]`, độ ẩm đất `[0..100]`).

---

[← Chương trước](./04-push-notification.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./06-testing-handover.md)
