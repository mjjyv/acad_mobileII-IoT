# TÀI LIỆU TRIỂN KHAI TỔNG QUAN

Để chuyển hóa các ghi chú bài Lab, yêu cầu đồ án tại [phieu-cham.md](./phieu-cham.md) và đặc tả công cụ mô phỏng tại [WOKWI...SPEC.md](./WOKWI%20ONLINE%20ESP32%20SIMULATOR%20%E2%80%94%20TECHNICAL%20SPECIFICATION%20DOCUMENT.md) thành một **Tài liệu Triển khai Dự án SmartHome (Mô phỏng 100% Wokwi)** thống nhất (Single Source of Truth), bộ tài liệu kỹ thuật được tổ chức theo 4 trụ cột MECE: **Chiến lược ánh xạ nội dung – Khung cấu trúc chuẩn – Quy chuẩn trình bày kỹ thuật – Lộ trình đóng gói bàn giao**.

## 1. Chiến lược Hợp nhất & Ánh xạ Nội dung (Content Alignment)

Toàn bộ yêu cầu của học phần *Lập trình Di động 2* được chuẩn hóa theo kiến trúc 3 tầng **Hybrid MQTT + REST API**, gắn trực tiếp với **06 sản phẩm nộp bài** và tỷ trọng điểm trên phiếu chấm (**React Native 60% – Server/Broker 20% – ESP32 20%**):

| Nguồn dữ liệu đầu vào | Nội dung cốt lõi trích xuất | Vị trí & Cách thức tích hợp vào Tài liệu Dự án |
| :--- | :--- | :--- |
| **Phiếu chấm đồ án (`phieu-cham.md`)** | Trọng số **60% React Native – 20% Broker/Server – 20% ESP32**; yêu cầu Pub/Sub, QoS, Retain, ACL, đa client, auto-reconnect, validation và 6 link nộp bài. | **Chương 1, 3, 5 & 6:** Là chuẩn nghiệm thu bắt buộc; định hướng mọi thiết kế về MQTT Broker, React Native và bảng 06 tài nguyên bàn giao. |
| **Bộ Kit ESP32 BLK & `WOKWI...SPEC.md`** | ESP32-WROOM-32, OLED SSD1306, DHT22 (DHT11), HC-SR04, 3x Potentiometer (PM2.5, Độ ẩm đất, UPS), 2x Slide Switch (Hall), Membrane Keypad 4x4 (dùng 3x4), Relay 1 kênh. | **Chương 2 (Tầng Thiết bị):** Chuẩn hóa tên `type` linh kiện trong `diagram.json` khớp 100% từ điển Wokwi; quy hoạch chân **ADC1** tránh xung đột Wi-Fi; dùng FreeRTOS Dual-Core + `PubSubClient`. |
| **Kiến trúc Server & Push Notification** | Mosquitto MQTT Broker (TCP `1883` + WebSocket `9001`), Backend Node.js/TypeScript, PostgreSQL, Redis/BullMQ, FCM/APNs xử lý 3 trạng thái App. | **Chương 3 & Chương 4 (Tầng Broker, Backend & Push):** Chương 3 đặc tả MQTT Topic Tree, QoS, Retain, LWT, ACL, ERD 6 bảng & REST API; Chương 4 đặc tả luồng đẩy cảnh báo khẩn cấp tới React Native. |
| **Ứng dụng Di động & UML** | Biểu đồ UML (Use Case, Activity, Class), Clean Architecture + MVVM trên **React Native (TypeScript)**, MQTT Client & Push Handler. | **Chương 5 (Tầng Ứng dụng React Native):** Chuẩn hóa toàn bộ biểu đồ UML và cấu trúc `src/` cho React Native kèm cơ chế auto-reconnect và kiểm tra dữ liệu đầu vào. |

## 2. Khung Cấu trúc Tài liệu Triển khai Chuẩn (Master Blueprint)

Tài liệu sử dụng hệ thống đánh số thập phân (**Decimal Outline**) đồng nhất gồm 6 chương không chồng chéo:

```plaintext
TÀI LIỆU TRIỂN KHAI KỸ THUẬT: HỆ THỐNG SMARTHOME IOT (WOKWI SIMULATION)
├── Trang bìa & Bảng kiểm soát 06 Tài nguyên Bàn giao (theo phieu-cham.md)
│
├── CHƯƠNG 1: TỔNG QUAN DỰ ÁN & KIẾN TRÚC HỆ THỐNG (SYSTEM OVERVIEW)
│   ├── 1.1. Mục tiêu bài toán & Phạm vi mô phỏng (100% Wokwi Environment)
│   ├── 1.2. Kiến trúc tổng thể 3 tầng Hybrid MQTT + REST API
│   └── 1.3. Ma trận công nghệ & Giao thức truyền thông (Technology Stack)
│
├── CHƯƠNG 2: THIẾT KẾ MÔ PHỎNG PHẦN CỨNG & FIRMWARE (BÀI LAB 1 - 20%)
│   ├── 2.1. Bảng ánh xạ phần cứng thực tế sang linh kiện chuẩn Wokwi
│   ├── 2.2. Quy hoạch sơ đồ chân GPIO trên ESP32 (ADC1 & Tránh Strapping)
│   ├── 2.3. Lộ trình tích hợp chức năng theo 4 mốc Lab (Lab 1 -> Lab 4)
│   └── 2.4. Kiến trúc đa nhiệm FreeRTOS Dual-Core & MQTT PubSubClient
│
├── CHƯƠNG 3: THIẾT KẾ MQTT BROKER, BACKEND & CLOUD API (BÀI LAB 2 - 20%)
│   ├── 3.1. Kiến trúc MQTT Broker (Mosquitto/EMQX) & Máy chủ Node.js/TypeScript
│   ├── 3.2. Quy hoạch MQTT Topic Tree, QoS, Flag Retain, LWT & Phân quyền ACL
│   ├── 3.3. Thiết kế lược đồ cơ sở dữ liệu (PostgreSQL ERD - 6 bảng)
│   └── 3.4. Đặc tả Cloud RESTful API Endpoints (Swagger / OpenAPI)
│
├── CHƯƠNG 4: HỆ THỐNG CẢNH BÁO THỜI GIAN THỰC – PUSH NOTIFICATION
│   ├── 4.1. Kiến trúc phân tầng qua Cloud Push Gateway (FCM / APNs)
│   ├── 4.2. Cơ chế hàng đợi & Xử lý bất đồng bộ phía Server (BullMQ & Redis)
│   ├── 4.3. Quản trị vòng đời Device Token (Registration, Refresh, Pruning)
│   └── 4.4. Xử lý phân nhánh 3 trạng thái trên React Native (Notifee + FCM)
│
├── CHƯƠNG 5: PHÂN TÍCH THIẾT KẾ UML & KIẾN TRÚC REACT NATIVE (BÀI LAB 3 - 60%)
│   ├── 5.1. Biểu đồ Use Case tổng quát & Đặc tả tác nhân
│   ├── 5.2. Biểu đồ Hoạt động các luồng nghiệp vụ chính (Activity Diagrams)
│   ├── 5.3. Biểu đồ Lớp & Cấu trúc dữ liệu (Class Diagram)
│   └── 5.4. Kiến trúc mã nguồn React Native TypeScript (Clean Arch + MVVM)
│
└── CHƯƠNG 6: KỊCH BẢN KIỂM THỬ & BÀN GIAO TÀI NGUYÊN (TESTING & HANDOVER)
    ├── 6.1. Bảng kịch bản kiểm thử E2E (ESP32 Wokwi <-> Broker <-> React Native)
    ├── 6.2. Kiểm thử độ trễ cảnh báo, LWT & Trạng thái ngắt kết nối mạng
    └── 6.3. Danh mục 06 tài nguyên bàn giao & Checklist đối chiếu Phiếu chấm
```

## 3. Quy chuẩn Format & Trình bày Kỹ thuật (Formatting Standards)

### A. Khối Metadata đầu tài liệu (Document Header Block)

Đặt ngay đầu tài liệu để giảng viên truy cập trực tiếp **06 hạng mục nộp bài** theo đúng `phieu-cham.md`:

- **Tên dự án:** Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT.
- **Môi trường triển khai:** Mô phỏng 100% Wokwi + MQTT Broker + Node.js Cloud Backend + React Native App.
- **06 Tài nguyên bàn giao:**
  1. `Mobile Source (React Native - 60%)`: `[Link Repository / Thư mục mobile/]`
  2. `Broker & Backend Source (20%)`: `[Link Repository / Thư mục server/]`
  3. `ESP32 Source & Circuit (20%)`: `[Link Wokwi Public Project & Thư mục firmware/]`
  4. `Báo cáo đồ án (Word/PDF)`: `[Link tải Báo cáo & Thư mục docs/]`
  5. `Slide thuyết trình`: `[Link Slide thuyết trình]`
  6. `Video demo sản phẩm`: `[Link Video Demo]`

### B. Chuẩn hóa Sơ đồ bằng Mermaid.js

- **Sơ đồ khối kiến trúc (Chương 1, 3, 4):** Sử dụng `flowchart TD` hoặc `flowchart LR` với `subgraph` tách rõ ranh giới mạng.
- **Sơ đồ luồng giao tiếp (Chương 3, 4):** Sử dụng `sequenceDiagram` (có `autonumber` và khối `alt/else`).
- **Sơ đồ vòng đời (Chương 4):** Sử dụng `stateDiagram-v2`.
- **Sơ đồ phân tích thiết kế (Chương 5):** Sử dụng `flowchart` cho Use Case / Activity và `classDiagram` cho Class Diagram.

### C. Chuẩn hóa Bảng biểu, Mã nguồn & Callout

- **Bảng ánh xạ & Pinout:** Luôn có đủ cột `Linh kiện gốc` | `Type chuẩn Wokwi (diagram.json)` | `Chân ESP32` | `Giao thức & Ghi chú kỹ thuật`.
- **Bảng quy hoạch MQTT Topic:** Ghi rõ `Topic Pattern`, `Hướng truyền`, `QoS`, `Retain`, `Quyền ACL` và `Schema JSON`.
- **Khối mã nguồn:** Chỉ trích dẫn khối lõi, gắn nhãn chuẩn (`cpp`, `conf`, `typescript`, `tsx`, `json`).
- **Callout:** Dùng `> [!IMPORTANT]`, `> [!WARNING]`, `> [!NOTE]` chuẩn GitHub Flavored Markdown.

---

# TÀI LIỆU TRIỂN KHAI KỸ THUẬT: HỆ THỐNG SMARTHOME IOT (WOKWI SIMULATION)

| Thuộc tính | Thông tin chi tiết |
| :--- | :--- |
| **Tên dự án** | Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT |
| **Môi trường triển khai** | Mô phỏng 100% trên Wokwi + Mosquitto MQTT Broker + Node.js API + React Native |
| **1. React Native App (60%)** | `[Chèn Link GitHub / thư mục mobile/]` |
| **2. Broker & Backend (20%)** | `[Chèn Link GitHub / thư mục server/ + Cloud Swagger URL]` |
| **3. ESP32 & Sơ đồ mạch (20%)** | `[Chèn Link Wokwi Public Project + thư mục firmware/]` |
| **4. Báo cáo đồ án (Word/PDF)** | `[Chèn Link Báo cáo PDF/Word + thư mục docs/]` |
| **5. Slide thuyết trình** | `[Chèn Link Slide thuyết trình]` |
| **6. Video demo sản phẩm** | `[Chèn Link Video Demo (nếu có)]` |

---

## CHƯƠNG 1: TỔNG QUAN DỰ ÁN & KIẾN TRÚC HỆ THỐNG (SYSTEM OVERVIEW)

### 1.1. Mục tiêu bài toán & Phạm vi mô phỏng

Hệ thống giải quyết bài toán giám sát vi khí hậu trong nhà và kiểm soát an ninh đa lớp theo thời gian thực. Toàn bộ tầng thiết bị biên được triển khai **100% trên nền tảng mô phỏng Wokwi** dựa trên danh mục linh kiện của bộ kit **ESP32 IoT cơ bản BLK**, kết nối Internet qua cổng Wi-Fi ảo `Wokwi-GUEST` tới **MQTT Broker** và **Cloud Backend**, cho phép **Ứng dụng React Native** giám sát và điều khiển tức thì.

Phạm vi triển khai tập trung vào 4 mục tiêu kỹ thuật cốt lõi:

- **Truyền thông Pub/Sub thời gian thực (Real-time MQTT Telemetry):** ESP32 thu thập nhiệt độ, độ ẩm không khí, bụi mịn PM2.5, độ ẩm đất, khoảng cách siêu âm, điện áp pin UPS và trạng thái đóng/mở 2 cửa; xuất bản qua MQTT Broker (`QoS 1`) tới đồng thời Backend và React Native App.
- **Xử lý đa nhiệm không nghẽn (FreeRTOS Dual-Core):** Tách biệt tác vụ quét Keypad/công tắc cửa (`Core 1`), đọc cảm biến/hiển thị OLED (`Core 1`) và xử lý mạng Wi-Fi/MQTT (`Core 0`) để giao diện tại chỗ không bị treo ngay cả khi mất mạng.
- **Bảo mật & Điều khiển hai chiều (Secure Bidirectional Control):** Broker áp dụng xác thực tài khoản và phân quyền **ACL theo Topic**, sử dụng **Retain Flag** và **Last Will & Testament (LWT)** để React Native luôn biết chính xác trạng thái Relay, chế độ An ninh và tình trạng Online/Offline của ESP32.
- **Cảnh báo khẩn cấp đa trạng thái (Multi-state Push Notification):** Kết hợp hàng đợi BullMQ/Redis và FCM/APNs để đánh thức ứng dụng React Native ngay cả khi đang ở trạng thái Background hoặc bị tắt hoàn toàn (Killed/Terminated).

### 1.2. Kiến trúc tổng thể 3 tầng Hybrid MQTT + REST API

```mermaid
flowchart LR
    subgraph Tier1["TẦNG 1: THIẾT BỊ BIÊN MÔ PHỎNG (WOKWI EDGE - 20%)"]
        direction TB
        Sensors["Cụm Cảm biến Ảo\n(DHT22/11, HC-SR04, 3x Potentiometer, 2x Switch)"]
        Keypad["Membrane Keypad\n(Nối 3x4: R1..R4, C1..C3)"]
        ESP32["ESP32 DevKit\n(FreeRTOS Dual-Core + PubSubClient)"]
        Actuators["Chấp hành & Hiển thị\n(OLED SSD1306 I2C, Relay 1 Kênh)"]

        Sensors -->|GPIO / ADC1 / 1-Wire| ESP32
        Keypad -->|Matrix Scan| ESP32
        ESP32 -->|I2C / Digital Out| Actuators
    end

    subgraph Tier2["TẦNG 2: BROKER & CLOUD BACKEND (SERVER - 20%)"]
        direction TB
        Broker["MQTT Broker (Mosquitto / EMQX)\nTCP :1883 | WS :9001 | TLS :8883\nAuth + Topic ACL + QoS 1 + Retain + LWT"]
        Backend["Node.js / TypeScript Server\n(Privileged MQTT Subscriber + REST API)"]
        RuleEngine["Automation & Alert Engine"]
        Queue["BullMQ & Redis\n(Cache & Push Queue)"]
        DB[("PostgreSQL Database\n(Users, Devices, Logs, Rules, Tokens)")]
        PushGW["Cloud Push Gateway\n(FCM v1 / APNs)"]

        Broker <-->|"MQTT Sub/Pub"| Backend
        Backend <--> RuleEngine
        Backend <--> DB
        RuleEngine -->|"Enqueue Job"| Queue
        Queue -->|"Dispatch"| PushGW
    end

    subgraph Tier3["TẦNG 3: ỨNG DỤNG DI ĐỘNG (REACT NATIVE - 60%)"]
        direction TB
        RNApp["React Native App (TypeScript)\nClean Architecture + MVVM"]
        MQTTClient["MQTT over WebSocket / TLS\n(Real-time Dashboard & Control)"]
        NotifyTray["FCM + Notifee Handler\n(Foreground / Background / Killed)"]

        RNApp --- MQTTClient
        RNApp --- NotifyTray
    end

    ESP32 <-->|"MQTT over TCP/TLS\n(Wi-Fi Wokwi-GUEST)"| Broker
    MQTTClient <-->|"MQTT Pub/Sub\n(ws/wss :9001)"| Broker
    RNApp <-->|"HTTPS REST API\n(Auth, History, Rules, PIN, Token)"| Backend
    PushGW -->|"OS Persistent Socket"| NotifyTray
```

- **Vì sao dùng Kiến trúc Lai (Hybrid MQTT + REST API)?**
  - **MQTT Broker** đảm nhiệm luồng *Telemetry tốc độ cao*, *Điều khiển Relay/Security tức thì*, *Trạng thái thiết bị (`Retain`, `LWT`)* và đáp ứng trọn vẹn trọng số **20% Server Broker** + **kết nối Broker của React Native & ESP32**.
  - **RESTful API (Node.js/TS)** đảm nhiệm các nghiệp vụ truy vấn nặng và quản trị: đăng nhập JWT, truy vấn biểu đồ lịch sử chuỗi thời gian (`GET /api/v1/sensors/history`), nhật ký ra vào (`ACCESS_LOGS`), quản trị luật tự động hóa, đổi mã PIN từ xa và quản lý vòng đời FCM Token.

### 1.3. Ma trận công nghệ & Giao thức truyền thông

| Tầng hệ thống | Thành phần chức năng | Công nghệ / Nền tảng | Giao thức & Chuẩn dữ liệu |
| :--- | :--- | :--- | :--- |
| **Edge Firmware (20%)** | Vi điều khiển & RTOS | ESP32 (`board-esp32-devkit-c-v4` trên Wokwi), Arduino Core + FreeRTOS | C/C++, `PubSubClient`, I2C, 1-Wire, ADC1 12-bit, GPIO Matrix |
| **Mạng Wokwi** | Kết nối Edge $\leftrightarrow$ Broker | Wokwi Virtual Wi-Fi Gateway (`Wokwi-GUEST`) | MQTT over TCP (`1883`) / TLS (`8883`), JSON UTF-8 |
| **MQTT Broker (20%)** | Định tuyến Pub/Sub, Bảo mật | Eclipse Mosquitto v2.x (hoặc EMQX) qua Docker | MQTT v3.1.1 / v5.0, QoS 0/1, Retain, LWT, Password + ACL |
| **Backend Server** | Subscriber, Rule Engine, REST API | Node.js v20 LTS, TypeScript v5.x, Express/Fastify, Prisma, Zod | RESTful HTTPS JSON, Swagger/OpenAPI, BullMQ + Redis |
| **Cơ sở dữ liệu** | Lưu trữ dài hạn & Cache | PostgreSQL 16 + Redis 7 | SQL (Indexed Time-series) + In-memory Cache |
| **Mobile App (60%)** | Ứng dụng giám sát & điều khiển | **React Native (TypeScript)**, Clean Arch + MVVM | MQTT over WebSockets (`ws`/`wss`), HTTPS (`axios`), `@react-native-firebase/messaging`, `@notifee/react-native` |

---

## CHƯƠNG 2: THIẾT KẾ MÔ PHỎNG PHẦN CỨNG & FIRMWARE (BÀI LAB 1 – 20%)

### 2.1. Bảng ánh xạ phần cứng thực tế sang linh kiện chuẩn Wokwi

Mọi tên linh kiện trong cột *Type chuẩn Wokwi* dưới đây được đối chiếu trực tiếp với từ điển đặc tả của [WOKWI...SPEC.md](./WOKWI%20ONLINE%20ESP32%20SIMULATOR%20%E2%80%94%20TECHNICAL%20SPECIFICATION%20DOCUMENT.md) và mẫu dự án [new-esp32-project/diagram.json](./new-esp32-project/diagram.json):

| STT | Linh kiện gốc (Kit ESP32 BLK) | Type chuẩn trên Wokwi (`diagram.json`) | Lý do kỹ thuật & Cơ chế giả lập tín hiệu |
| :---: | :--- | :--- | :--- |
| **1** | KIT WiFi ESP-32 + IoT Shield | `board-esp32-devkit-c-v4` | Khớp starter project của Wokwi (`new-esp32-project/diagram.json`); kiến trúc lõi kép Xtensa LX6 hỗ trợ đầy đủ FreeRTOS, ADC1 và Wi-Fi. |
| **2** | Màn hình OLED 1.3" SH110x | `board-ssd1306` | Màn hình OLED 128x64 đơn sắc giao tiếp I2C (địa chỉ `0x3C`), tương thích hoàn toàn thư viện `Adafruit_SSD1306` + `Adafruit_GFX`. |
| **3** | Cảm biến nhiệt độ, độ ẩm DHT11 | `wokwi-dht22` *(hoặc DHT11 model)* | Cảm biến giao tiếp 1-Wire chuẩn thư viện `DHT.h`, có thanh trượt thay đổi nhiệt độ/độ ẩm trực tiếp khi mô phỏng. *(Lưu ý: dùng `DHT22` trong code nếu giữ `wokwi-dht22` mặc định để tránh sai số frame bit).* |
| **4** | Cảm biến siêu âm SR04T | `wokwi-hc-sr04` | Cùng nguyên lý phát xung `TRIG` (10µs) và đo độ rộng xung `ECHO` (tầm đo ảo 2cm–400cm). |
| **5** | Cảm biến bụi PM2.5 | `wokwi-potentiometer` | Xuất điện áp $0 - 3.3\text{V}$ vào `ADC1`, quy đổi tuyến tính giá trị 12-bit ($0 - 4095$) sang dải $0 - 500\ \mu\text{g/m}^3$. |
| **6** | Cảm biến độ ẩm đất | `wokwi-potentiometer` | Mô phỏng độ ẩm đất qua `ADC1` ($0 - 4095 \rightarrow 0 - 100\%$). |
| **7** | Mạch nguồn dự phòng UPS 5V1A + Pin | `wokwi-potentiometer` | Mô phỏng điện áp pin dự phòng qua `ADC1` ($0 - 4095 \rightarrow 0.0 - 4.2\text{V}$), kích hoạt cảnh báo mất điện lưới khi $< 3.3\text{V}$. |
| **8** | Cảm biến từ tính Hall (x2) | 2x `wokwi-slide-switch` | Công tắc gạt 3 chân (SPDT) giả lập trạng thái đóng (`LOW`) / mở (`HIGH`) cho cửa chính và cửa sổ. |
| **9** | Keypad 3x4 SMD | `wokwi-membrane-keypad` | Wokwi cung cấp ma trận chuẩn 4x4 (`R1..R4`, `C1..C4`). Nối 7 chân `R1..R4` và `C1..C3` vào ESP32, **bỏ trống chân `C4`** để vận hành như Keypad 3x4 (`1-9, *, 0, #`). |
| **10** | Module Relay mini 1 kênh | `wokwi-relay-module` | Đóng ngắt tiếp điểm ảo kèm LED báo trạng thái tải (máy bơm/đèn/khóa cửa). |

### 2.2. Quy hoạch sơ đồ chân GPIO trên ESP32

| Chân ESP32 | Chức năng phần cứng | Module & Chân trên Wokwi | Giao thức / Chế độ | Ghi chú thiết kế |
| :--- | :--- | :--- | :--- | :--- |
| **GPIO 21** | `I2C_SDA` | `board-ssd1306:SDA` | I2C Data | Chân SDA mặc định của ESP32 |
| **GPIO 22** | `I2C_SCL` | `board-ssd1306:SCL` | I2C Clock | Chân SCL mặc định của ESP32 |
| **GPIO 26** | `DHT_DATA` | `wokwi-dht22:SDA` | 1-Wire Digital | Tương thích IoT Shield, chu kỳ đọc $\ge 2000\text{ ms}$ |
| **GPIO 19** | `US_TRIG` | `wokwi-hc-sr04:TRIG` | `OUTPUT` | Phát xung kích hoạt 10µs |
| **GPIO 18** | `US_ECHO` | `wokwi-hc-sr04:ECHO` | `INPUT` | Đo thời gian xung phản hồi |
| **GPIO 34** | `ADC1_CH6` | `pot_soil:SIG` (Độ ẩm đất) | Analog Input | Input-only, thuộc **ADC1** (an toàn khi bật Wi-Fi) |
| **GPIO 35** | `ADC1_CH7` | `pot_pm25:SIG` (Bụi PM2.5) | Analog Input | Input-only, thuộc **ADC1** |
| **GPIO 32** | `ADC1_CH4` | `pot_ups:SIG` (Điện áp UPS) | Analog Input | Thuộc **ADC1**, giám sát pin dự phòng |
| **GPIO 25** | `DOOR_1_IN` | `sw_door1:2` (chân `1` nối GND, `3` thả hoặc VCC) | `INPUT_PULLUP` | `LOW` = Đóng cửa chính, `HIGH` = Mở cửa chính |
| **GPIO 27** | `DOOR_2_IN` | `sw_door2:2` | `INPUT_PULLUP` | `LOW` = Đóng cửa sổ, `HIGH` = Mở cửa sổ |
| **GPIO 23** | `RELAY_OUT` | `wokwi-relay-module:IN` | `OUTPUT` | `HIGH` = Kích hoạt đóng Relay, `LOW` = Ngắt |
| **GPIO 13, 14, 16, 17** | `KEYPAD_ROWS` | `keypad:R1..R4` | Matrix Scan | 4 chân hàng bàn phím |
| **GPIO 33, 4, 5** | `KEYPAD_COLS` | `keypad:C1..C3` | Matrix Scan | 3 chân cột bàn phím (`keypad:C4` để trống) |

> [!IMPORTANT] **Quy tắc bắt buộc về ADC1 khi dùng Wi-Fi:** Khi ESP32 kích hoạt Wi-Fi (`Wokwi-GUEST`) để kết nối MQTT Broker, toàn bộ kênh **ADC2** (`GPIO 0, 2, 4, 12–15, 25–27`) sẽ bị Wi-Fi driver chiếm dụng và trả về lỗi khi gọi `analogRead()`. Vì vậy, 100% cảm biến Analog bắt buộc gắn vào **ADC1** (`GPIO 32, 34, 35`).

> [!WARNING] **Tránh xung đột chân Strapping:** Không nối công tắc kéo mức cao cố định vào `GPIO 0`, `GPIO 2`, `GPIO 12`, `GPIO 15`. Chân `GPIO 4` và `GPIO 5` dùng làm cột Keypad (`C2`, `C3`) ở trạng thái quét phím nên an toàn khi khởi động.

### 2.3. Lộ trình tích hợp chức năng theo 4 mốc Lab

1. **Giai đoạn 1 – GPIO & ADC1 (Lab 1):** Điều khiển `wokwi-relay-module` qua `GPIO 23` và đọc 3 kênh `ADC1` (`GPIO 32, 34, 35`).
2. **Giai đoạn 2 – Cảm biến số & Chống nhiễu (Lab 2):** Đọc DHT trên `GPIO 26` với chu kỳ $2000\text{ ms}$ kèm lọc `isnan()`, đo khoảng cách HC-SR04 (`GPIO 19/18`).
3. **Giai đoạn 3 – OLED I2C & Keypad cục bộ (Lab 3):** Hiển thị thông số lên `board-ssd1306` (`0x3C`), tích hợp quét phím `Keypad` không nghẽn và che dấu `*` khi nhập PIN.
4. **Giai đoạn 4 – FreeRTOS Dual-Core & MQTT (Lab 4):** Đưa toàn bộ ngoại vi vào 3 Task trên Core 1, tách `TaskCloudSync` dùng `PubSubClient` lên Core 0, bảo vệ tài nguyên dùng chung bằng `xSensorMutex` và hàng đợi `xAlertQueue`.

### 2.4. Kiến trúc đa nhiệm FreeRTOS Dual-Core & MQTT PubSubClient

```mermaid
flowchart TD
    subgraph Core1["APP_CPU (Core 1) - Thời gian thực & Ngoại vi"]
        T1["TaskFastIO (Priority: 3, 50ms)\nQuét Keypad 3x4 + Kiểm tra Door1/Door2 + Timeout khóa 30s"]
        T2["TaskSensors (Priority: 2, 2000ms)\nĐọc DHT, HC-SR04, 3x ADC1 + Tự động tưới (Hysteresis)"]
        T3["TaskOLED (Priority: 1, 500ms)\nHiển thị SSD1306 (Thông số, PIN mask, Trạng thái MQTT)"]
    end

    subgraph Sync["Đồng bộ Bộ nhớ An toàn"]
        Mutex[["xSensorMutex\n(Bảo vệ g_state)"]]
        AlertQ[("xAlertQueue\n(Hàng đợi sự kiện khẩn)")]
        PinQ[("xPinVerifyQueue\n(Hàng đợi gửi PIN xác thực)")]
    end

    subgraph Core0["PRO_CPU (Core 0) - Wi-Fi & MQTT PubSubClient"]
        T4["TaskCloudSync (Priority: 2)\nMQTT Loop + Auto-Reconnect (Non-blocking)\nPub Telemetry (5s), Alerts, Keypad Req\nSub cmd/relay, cmd/security, keypad/response"]
    end

    T1 <-->|Take/Give| Mutex
    T2 <-->|Take/Give| Mutex
    T3 -->|Read Only| Mutex
    T1 -->|Send| AlertQ
    T1 -->|Send| PinQ
    T2 -->|Send UPS Low| AlertQ
    AlertQ -->|Receive| T4
    PinQ -->|Receive| T4
    Mutex <-->|Apply Commands| T4
```

#### Khung mã nguồn kiến trúc FreeRTOS + MQTT cốt lõi (`firmware/sketch.ino`)

> [!NOTE] Đoạn mã dưới đây đã khắc phục các lỗi ở phiên bản nháp trước: bổ sung đọc **cả 2 cửa (`door1`, `door2`)**, đọc **điện áp UPS (`GPIO 32`)** có chống gửi lặp, tách **cờ `manualOverride` / hysteresis** để tránh `TaskSensors` ghi đè lệnh Relay từ xa của người dùng, và dùng **`PubSubClient` MQTT** với **LWT + Retain**.

```cpp
#include <Arduino.h>
#include <WiFi.h>
#include <PubSubClient.h>
#include <ArduinoJson.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <DHT.h>
#include <Keypad.h>

// --- CẤU HÌNH MẠNG & MQTT ---
const char* WIFI_SSID     = "Wokwi-GUEST";
const char* WIFI_PASSWORD = "";
const char* MQTT_BROKER   = "broker.example.com"; // Thay bằng host/IP Broker thực tế
const int   MQTT_PORT     = 1883;
const char* DEVICE_CODE   = "ESP32_SH_01";
const char* MQTT_USER     = "esp32_sh_01";
const char* MQTT_PASS     = "esp32_secret_password";

// --- ĐỊNH NGHĨA CHÂN KẾT NỐI (PINOUT) ---
#define PIN_DHT       26
#define PIN_TRIG      19
#define PIN_ECHO      18
#define PIN_SOIL_ADC  34
#define PIN_PM25_ADC  35
#define PIN_UPS_ADC   32
#define PIN_DOOR_1    25
#define PIN_DOOR_2    27
#define PIN_RELAY     23

// --- KEYPAD 3x4 TRÊN WOKWI MEMBRANE KEYPAD 4x4 (BỎ TRỐNG C4) ---
const byte ROWS = 4, COLS = 3;
char keys[ROWS][COLS] = {
  {'1','2','3'},
  {'4','5','6'},
  {'7','8','9'},
  {'*','0','#'}
};
byte rowPins[ROWS] = {13, 14, 16, 17};
byte colPins[COLS] = {33, 4, 5};
Keypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);

// --- TRẠNG THÁI DÙNG CHUNG ---
struct SystemState {
  float temperature;
  float humidity;
  int   pm25;
  int   soilMoisture;
  float distanceCm;
  float upsVoltage;
  bool  door1Open;
  bool  door2Open;
  bool  relayState;
  bool  manualRelayOverride; // Tránh tự động tưới ghi đè lệnh từ xa
  bool  securityArmed;
  bool  mqttConnected;
  char  pinBuffer[5];
  uint8_t pinLen;
  unsigned long keypadLockedUntil;
};

struct AlertEvent {
  char type[24];
  char severity[12];
  char message[96];
};

struct PinVerifyReq {
  char pinCode[8];
};

SystemState g_state = {0, 0, 0, 50, 0, 4.1f, false, false, false, false, true, false, "", 0, 0};
SemaphoreHandle_t xSensorMutex;
QueueHandle_t xAlertQueue;
QueueHandle_t xPinQueue;

DHT dht(PIN_DHT, DHT22); // Khớp wokwi-dht22 mặc định (đổi DHT11 nếu cấu hình attrs model="DHT11")
Adafruit_SSD1306 display(128, 64, &Wire, -1);
WiFiClient espClient;
PubSubClient mqtt(espClient);

// --- XỬ LÝ TIN NHẮN MQTT ĐẾN TỪ BROKER ---
void onMqttMessage(char* topic, byte* payload, unsigned int length) {
  JsonDocument doc;
  if (deserializeJson(doc, payload, length)) return;

  String t(topic);
  if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
    if (t.endsWith("/cmd/relay")) {
      bool target = doc["relayState"] | false;
      g_state.relayState = target;
      g_state.manualRelayOverride = doc["manualOverride"] | true;
      digitalWrite(PIN_RELAY, target ? HIGH : LOW);
    } else if (t.endsWith("/cmd/security")) {
      g_state.securityArmed = doc["securityArmed"] | true;
    } else if (t.endsWith("/keypad/response")) {
      bool ok = doc["authenticated"] | false;
      if (ok) {
        g_state.securityArmed = false;
        g_state.relayState = true;
        digitalWrite(PIN_RELAY, HIGH);
      } else if (doc["locked"] | false) {
        g_state.keypadLockedUntil = millis() + 30000;
      }
    }
    xSemaphoreGive(xSensorMutex);
  }
}

// --- TASK 1: QUÉT KEYPAD 3x4 & GIÁM SÁT 2 CỬA (CORE 1) ---
void TaskFastIO(void *pvParameters) {
  bool lastDoor1 = false, lastDoor2 = false;
  for (;;) {
    bool d1 = digitalRead(PIN_DOOR_1) == HIGH;
    bool d2 = digitalRead(PIN_DOOR_2) == HIGH;
    char key = keypad.getKey();

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(10)) == pdTRUE) {
      g_state.door1Open = d1;
      g_state.door2Open = d2;

      if (g_state.securityArmed && d1 && !lastDoor1) {
        AlertEvent ev = {"INTRUSION", "CRITICAL", "Cua chinh (Hall 1) mo trai phep!"};
        xQueueSendToBack(xAlertQueue, &ev, 0);
      }
      if (g_state.securityArmed && d2 && !lastDoor2) {
        AlertEvent ev = {"INTRUSION", "CRITICAL", "Cua so (Hall 2) mo trai phep!"};
        xQueueSendToBack(xAlertQueue, &ev, 0);
      }

      if (key && millis() >= g_state.keypadLockedUntil) {
        if (key == '*') {
          g_state.pinLen = 0;
          g_state.pinBuffer[0] = '\0';
        } else if (key == '#' && g_state.pinLen == 4) {
          PinVerifyReq req;
          strncpy(req.pinCode, g_state.pinBuffer, sizeof(req.pinCode));
          xQueueSendToBack(xPinQueue, &req, 0);
          g_state.pinLen = 0;
          g_state.pinBuffer[0] = '\0';
        } else if (isdigit(key) && g_state.pinLen < 4) {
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

// --- TASK 2: ĐỌC CẢM BIẾN MÔI TRƯỜNG, SIÊU ÂM & UPS (CORE 1) ---
void TaskSensors(void *pvParameters) {
  bool upsAlertSent = false;
  for (;;) {
    float t = dht.readTemperature();
    float h = dht.readHumidity();
    int rawSoil = analogRead(PIN_SOIL_ADC);
    int rawPM25 = analogRead(PIN_PM25_ADC);
    int rawUPS  = analogRead(PIN_UPS_ADC);

    digitalWrite(PIN_TRIG, LOW);
    delayMicroseconds(2);
    digitalWrite(PIN_TRIG, HIGH);
    delayMicroseconds(10);
    digitalWrite(PIN_TRIG, LOW);
    long duration = pulseIn(PIN_ECHO, HIGH, 25000);
    float dist = (duration * 0.0343f) / 2.0f;
    float upsV = (rawUPS / 4095.0f) * 4.2f;

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(50)) == pdTRUE) {
      if (!isnan(t)) g_state.temperature = t;
      if (!isnan(h)) g_state.humidity = h;
      g_state.soilMoisture = map(rawSoil, 0, 4095, 0, 100);
      g_state.pm25 = map(rawPM25, 0, 4095, 0, 500);
      g_state.upsVoltage = upsV;
      if (duration > 0) g_state.distanceCm = dist;

      // Tự động tưới với Hysteresis (< 30% bật, >= 45% tắt) khi không bị ép tay
      if (!g_state.manualRelayOverride) {
        if (g_state.soilMoisture < 30 && !g_state.relayState) {
          g_state.relayState = true;
          digitalWrite(PIN_RELAY, HIGH);
        } else if (g_state.soilMoisture >= 45 && g_state.relayState) {
          g_state.relayState = false;
          digitalWrite(PIN_RELAY, LOW);
        }
      }

      if (upsV < 3.3f && !upsAlertSent) {
        AlertEvent ev = {"POWER_LOSS", "HIGH", "Mat dien luoi! Dang chay nguon du phong UPS."};
        xQueueSendToBack(xAlertQueue, &ev, 0);
        upsAlertSent = true;
      } else if (upsV >= 3.6f) {
        upsAlertSent = false;
      }
      xSemaphoreGive(xSensorMutex);
    }
    vTaskDelay(pdMS_TO_TICKS(2000));
  }
}

// --- TASK 3: HIỂN THỊ OLED SSD1306 (CORE 1) ---
void TaskOLED(void *pvParameters) {
  SystemState snap;
  for (;;) {
    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
      snap = g_state;
      xSemaphoreGive(xSensorMutex);
    }
    display.clearDisplay();
    display.setTextSize(1);
    display.setTextColor(SSD1306_WHITE);
    display.setCursor(0, 0);
    display.printf("T:%.1fC H:%.0f%% %s\n", snap.temperature, snap.humidity, snap.mqttConnected ? "MQTT" : "OFF");
    display.printf("PM25:%d Soil:%d%%\n", snap.pm25, snap.soilMoisture);
    display.printf("Dist:%.0fcm UPS:%.2fV\n", snap.distanceCm, snap.upsVoltage);
    display.printf("D1:%s D2:%s R:%s\n",
                   snap.door1Open ? "OPN" : "CLS",
                   snap.door2Open ? "OPN" : "CLS",
                   snap.relayState ? "ON" : "OFF");
    if (millis() < snap.keypadLockedUntil) {
      display.println("KEYPAD LOCKED 30S!");
    } else if (snap.pinLen > 0) {
      display.print("PIN: ");
      for (uint8_t i = 0; i < snap.pinLen; i++) display.print('*');
      display.println();
    } else {
      display.printf("SEC: %s\n", snap.securityArmed ? "ARMED" : "DISARMED");
    }
    display.display();
    vTaskDelay(pdMS_TO_TICKS(500));
  }
}

// --- TASK 4: ĐỒNG BỘ MQTT BROKER (CORE 0) ---
void TaskCloudSync(void *pvParameters) {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  mqtt.setServer(MQTT_BROKER, MQTT_PORT);
  mqtt.setCallback(onMqttMessage);
  mqtt.setBufferSize(512);

  unsigned long lastReconnect = 0;
  unsigned long lastTelemetry = 0;
  AlertEvent ev;
  PinVerifyReq pinReq;

  for (;;) {
    if (WiFi.status() == WL_CONNECTED) {
      if (!mqtt.connected() && millis() - lastReconnect > 3000) {
        lastReconnect = millis();
        String statusTopic = String("smarthome/") + DEVICE_CODE + "/status";
        if (mqtt.connect(DEVICE_CODE, MQTT_USER, MQTT_PASS, statusTopic.c_str(), 1, true, "offline")) {
          mqtt.publish(statusTopic.c_str(), "online", true); // Birth message (Retain)
          mqtt.subscribe((String("smarthome/") + DEVICE_CODE + "/cmd/#").c_str(), 1);
          mqtt.subscribe((String("smarthome/") + DEVICE_CODE + "/keypad/response").c_str(), 1);
        }
      }
      mqtt.loop();
    }

    if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(10)) == pdTRUE) {
      g_state.mqttConnected = mqtt.connected();
      xSemaphoreGive(xSensorMutex);
    }

    if (mqtt.connected()) {
      while (xQueueReceive(xAlertQueue, &ev, 0) == pdTRUE) {
        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        doc["alertType"]  = ev.type;
        doc["severity"]   = ev.severity;
        doc["message"]    = ev.message;
        char buf[256];
        serializeJson(doc, buf);
        mqtt.publish((String("smarthome/") + DEVICE_CODE + "/alerts").c_str(), buf, false);
      }

      while (xQueueReceive(xPinQueue, &pinReq, 0) == pdTRUE) {
        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        doc["pinCode"]    = pinReq.pinCode;
        char buf[128];
        serializeJson(doc, buf);
        mqtt.publish((String("smarthome/") + DEVICE_CODE + "/keypad/request").c_str(), buf, false);
      }

      if (millis() - lastTelemetry >= 5000) {
        lastTelemetry = millis();
        SystemState snap;
        if (xSemaphoreTake(xSensorMutex, pdMS_TO_TICKS(20)) == pdTRUE) {
          snap = g_state;
          xSemaphoreGive(xSensorMutex);
        }
        JsonDocument doc;
        doc["deviceCode"] = DEVICE_CODE;
        JsonObject sensors = doc["sensors"].to<JsonObject>();
        sensors["temperature"]  = snap.temperature;
        sensors["humidity"]     = snap.humidity;
        sensors["pm25"]         = snap.pm25;
        sensors["soilMoisture"] = snap.soilMoisture;
        sensors["distanceCm"]   = snap.distanceCm;
        sensors["upsVoltage"]   = snap.upsVoltage;
        JsonObject sec = doc["security"].to<JsonObject>();
        sec["door1Open"]     = snap.door1Open;
        sec["door2Open"]     = snap.door2Open;
        sec["securityArmed"] = snap.securityArmed;
        doc["relayState"] = snap.relayState;
        char buf[384];
        serializeJson(doc, buf);
        mqtt.publish((String("smarthome/") + DEVICE_CODE + "/telemetry").c_str(), buf, false);
      }
    }
    vTaskDelay(pdMS_TO_TICKS(50));
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(PIN_TRIG, OUTPUT);
  pinMode(PIN_ECHO, INPUT);
  pinMode(PIN_DOOR_1, INPUT_PULLUP);
  pinMode(PIN_DOOR_2, INPUT_PULLUP);
  pinMode(PIN_RELAY, OUTPUT);
  digitalWrite(PIN_RELAY, LOW);

  dht.begin();
  display.begin(SSD1306_SWITCHCAPVCC, 0x3C);
  xSensorMutex = xSemaphoreCreateMutex();
  xAlertQueue  = xQueueCreate(10, sizeof(AlertEvent));
  xPinQueue    = xQueueCreate(5, sizeof(PinVerifyReq));

  xTaskCreatePinnedToCore(TaskFastIO,    "FastIO",    4096, NULL, 3, NULL, 1);
  xTaskCreatePinnedToCore(TaskSensors,   "Sensors",   4096, NULL, 2, NULL, 1);
  xTaskCreatePinnedToCore(TaskOLED,      "OLED",      4096, NULL, 1, NULL, 1);
  xTaskCreatePinnedToCore(TaskCloudSync, "CloudSync", 8192, NULL, 2, NULL, 0);
}

void loop() {
  vTaskDelete(NULL);
}
```

---

## CHƯƠNG 3: THIẾT KẾ MQTT BROKER, BACKEND & CLOUD API (BÀI LAB 2 – 20%)

### 3.1. Kiến trúc MQTT Broker (Mosquitto) & Máy chủ Node.js/TypeScript

Để đáp ứng đầy đủ các tiêu chí chấm điểm của **Phần Server – Bài lab 2 (20%)**, tầng máy chủ gồm 2 khối chạy đồng bộ qua Docker Compose:

1. **Eclipse Mosquitto Broker (v2.0+):**
   - **Cổng kết nối đa giao thức:**
     - `1883` (TCP) / `8883` (TLS): Dành cho ESP32 (`PubSubClient`) và Backend Node.js (`mqtt.js`).
     - `9001` (WebSockets `ws`) / `9443` (`wss`): Dành cho ứng dụng **React Native** (tránh xung đột native socket khi chạy trên Android/iOS) và công cụ kiểm thử Web Client.
   - **Bảo mật & Phân quyền (`mosquitto.conf` + `password_file` + `acl_file`):**
     - Tắt kết nối ẩn danh (`allow_anonymous false`).
     - Bắt buộc đăng nhập bằng username/password được băm qua `mosquitto_passwd`.
     - Kiểm soát quyền đọc/ghi (`read`/`write`/`readwrite`) chi tiết theo từng Topic Prefix bằng file `acl`.

2. **Backend Node.js (v20 LTS) + TypeScript (v5.x):**
   - Kết nối tới Broker với tư cách **MQTT Subscriber đặc quyền** (`backend_service`): lắng nghe toàn bộ `smarthome/+/telemetry`, `smarthome/+/alerts`, `smarthome/+/status`, `smarthome/+/keypad/request`.
   - Cung cấp **RESTful API (Express/Fastify + Zod + Swagger UI)** tại `/api-docs` cho xác thực JWT, truy vấn biểu đồ lịch sử, đổi PIN Keypad, quản trị Rule và đăng ký Push Token.

```mermaid
flowchart TD
    subgraph Clients["Tầng Client & Thiết bị"]
        ESP["ESP32 Wokwi\n(User: esp32_sh_01)"]
        RN["React Native App\n(User: homeowner_01)"]
    end

    subgraph BrokerLayer["MQTT Broker (Mosquitto - Docker)"]
        Auth["Password Auth\n(allow_anonymous false)"]
        ACL["Topic ACL Guard\n(read / write isolation)"]
        Router["Pub/Sub Router\n(QoS 0/1, Retain, LWT)"]
        Auth --> ACL --> Router
    end

    subgraph BackendLayer["Backend Service (Node.js / TypeScript)"]
        Sub["MQTT Privileged Client\n(User: backend_service)"]
        Rule["Automation & Alert Engine"]
        REST["RESTful API + Swagger UI\n(JWT Guard + Zod)"]
        PG[("PostgreSQL\n(6 bảng ERD)")]
        Redis[("Redis + BullMQ\n(Cache & Push Queue)")]

        Sub --> Rule
        Sub --> PG
        Sub --> Redis
        REST <--> PG
        REST <--> Redis
        Rule -->|"Publish cmd / Push Job"| Sub
        Rule -->|"Enqueue"| Redis
    end

    ESP <-->|"TCP :1883 / TLS :8883"| Auth
    RN <-->|"WS :9001 / WSS :9443"| Auth
    Router <-->|"TCP :1883"| Sub
    RN <-->|"HTTPS REST API"| REST
```

### 3.2. Quy hoạch MQTT Topic Tree, QoS, Retain, LWT & ACL

#### A. Bảng Quy hoạch Topic Chuẩn (Single Source of Truth)

| Topic (`{code}` = `ESP32_SH_01`) | Chiều truyền | QoS | Retain | Mô tả & Payload JSON |
| :--- | :--- | :---: | :---: | :--- |
| `smarthome/{code}/status` | ESP32 $\rightarrow$ Broker | `1` | `true` | LWT (`"offline"`) và Birth message (`"online"`). Client mới kết nối biết ngay tình trạng ESP32. |
| `smarthome/{code}/telemetry` | ESP32 $\rightarrow$ Broker | `0` / `1` | `false` | Gửi định kỳ 5s/lần: `temperature`, `humidity`, `pm25`, `soilMoisture`, `distanceCm`, `upsVoltage`, `door1Open`, `door2Open`, `securityArmed`, `relayState`. |
| `smarthome/{code}/alerts` | ESP32 $\rightarrow$ Broker | `1` | `false` | Sự kiện khẩn từ `xAlertQueue` (`INTRUSION`, `POWER_LOSS`, `HIGH_PM25`). |
| `smarthome/{code}/state/relay` | ESP32 $\rightarrow$ Broker | `1` | `true` | Xác nhận trạng thái thực tế của Relay (`{"relayState": true, "updatedAt": ...}`). |
| `smarthome/{code}/state/security` | ESP32 $\rightarrow$ Broker | `1` | `true` | Xác nhận trạng thái chế độ An ninh (`{"securityArmed": true}`). |
| `smarthome/{code}/cmd/relay` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh đóng/ngắt Relay từ React Native hoặc Rule Engine (`{"relayState": true, "manualOverride": true}`). |
| `smarthome/{code}/cmd/security` | App/Server $\rightarrow$ ESP32 | `1` | `false` | Lệnh bật/tắt chế độ chống trộm (`{"securityArmed": false}`). |
| `smarthome/{code}/keypad/request` | ESP32 $\rightarrow$ Server | `1` | `false` | Gửi mã PIN 4 số người dùng vừa nhập trên Keypad (`{"deviceCode": "...", "pinCode": "2580"}`). |
| `smarthome/{code}/keypad/response` | Server $\rightarrow$ ESP32 | `1` | `false` | Kết quả xác thực PIN (`{"authenticated": true, "locked": false, "message": "..."}`). |

#### B. Cấu hình Mosquitto (`mosquitto.conf`) & Phân quyền (`acl`)

```conf
# server/mosquitto/config/mosquitto.conf
persistence true
persistence_location /mosquitto/data/
log_dest file /mosquitto/log/mosquitto.log
log_dest stdout
log_type all

# Listener TCP cho ESP32 & Backend Node.js
listener 1883
protocol mqtt

# Listener WebSockets cho React Native App
listener 9001
protocol websockets

# Bảo mật xác thực & phân quyền
allow_anonymous false
password_file /mosquitto/config/pwfile
acl_file /mosquitto/config/acl
```

```conf
# server/mosquitto/config/acl
# 1. Thiết bị ESP32 chỉ được ghi dữ liệu của chính nó và đọc lệnh điều khiển
user esp32_sh_01
topic write smarthome/ESP32_SH_01/status
topic write smarthome/ESP32_SH_01/telemetry
topic write smarthome/ESP32_SH_01/alerts
topic write smarthome/ESP32_SH_01/state/#
topic write smarthome/ESP32_SH_01/keypad/request
topic read smarthome/ESP32_SH_01/cmd/#
topic read smarthome/ESP32_SH_01/keypad/response

# 2. Người dùng ứng dụng React Native chỉ được đọc dữ liệu và gửi lệnh cmd/*
user homeowner_01
topic read smarthome/ESP32_SH_01/status
topic read smarthome/ESP32_SH_01/telemetry
topic read smarthome/ESP32_SH_01/alerts
topic read smarthome/ESP32_SH_01/state/#
topic write smarthome/ESP32_SH_01/cmd/#

# 3. Backend Service có toàn quyền giám sát và trả lời xác thực PIN
user backend_service
topic readwrite smarthome/#
```

### 3.3. Thiết kế lược đồ cơ sở dữ liệu (PostgreSQL ERD – 6 bảng)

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
        boolean door1_open
        boolean door2_open
        timestamp recorded_at
    }

    ACCESS_LOGS {
        bigserial id PK
        uuid device_id FK
        string event_type "KEYPAD_UNLOCK | KEYPAD_FAIL | INTRUSION | REMOTE_CTRL"
        boolean is_success
        string description
        timestamp created_at
    }

    AUTOMATION_RULES {
        uuid id PK
        uuid device_id FK
        string metric "pm25 | soil_moisture | temperature | ups_voltage"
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

> [!NOTE] **Tối ưu hóa truy vấn chuỗi thời gian:** Bảng `SENSOR_LOGS` đánh Composite Index `(device_id, recorded_at DESC)` để truy vấn vẽ biểu đồ lịch sử trên React Native luôn phản hồi $< 20\text{ ms}$.

### 3.4. Đặc tả Cloud RESTful API Endpoints (Swagger UI tại `/api-docs`)

REST API bổ trợ cho luồng MQTT (lấy dữ liệu lịch sử, quản trị người dùng, quy tắc tự động hóa và đăng ký FCM Token):

| Nhóm | Method | Endpoint URL | Xác thực | Mô tả nghiệp vụ |
| :--- | :---: | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/v1/auth/login` | Public | Đăng nhập lấy `accessToken` (JWT) và thông tin kết nối MQTT Broker cho React Native. |
| **Monitor** | `GET` | `/api/v1/devices/:code/latest` | `Bearer JWT` | Lấy snapshot cảm biến & trạng thái thiết bị gần nhất từ Redis/PostgreSQL khi chưa kịp nhận MQTT. |
| **History** | `GET` | `/api/v1/sensors/history` | `Bearer JWT` | Truy vấn lịch sử theo `?deviceCode=...&from=...&to=...&limit=100` để vẽ biểu đồ trên App. |
| **Access Log** | `GET` | `/api/v1/devices/:code/access-logs` | `Bearer JWT` | Lấy danh sách sự kiện mở khóa Keypad, cảnh báo đột nhập và lịch sử điều khiển từ xa. |
| **Control** | `POST` | `/api/v1/devices/:code/control` | `Bearer JWT` | API dự phòng (cùng lúc Backend sẽ Publish xuống `smarthome/:code/cmd/relay` hoặc `cmd/security`). |
| **Rules** | `GET/POST/PUT` | `/api/v1/devices/:code/rules` | `Bearer JWT` | Quản trị ngưỡng tự động hóa (ví dụ `pm25 > 150` $\rightarrow$ `PUSH_ALERT`). |
| **Security** | `PUT` | `/api/v1/devices/:code/pin` | `Bearer JWT` | Đổi mật khẩu 4 số cho Keypad 3x4 từ xa trên React Native (kiểm tra Zod `^\d{4}$`). |
| **Push Token** | `POST` | `/api/v1/notifications/token` | `Bearer JWT` | Đăng ký/làm mới `fcmToken` của thiết bị React Native vào `USER_FCM_TOKENS`. |

---

## CHƯƠNG 4: HỆ THỐNG CẢNH BÁO THỜI GIAN THỰC – PUSH NOTIFICATION

### 4.1. Kiến trúc phân tầng qua Cloud Push Gateway (FCM / APNs)

Khi ứng dụng **React Native** chạy nền (*Background*) hoặc bị tắt hoàn toàn (*Terminated/Killed*), hệ điều hành (Android Doze Mode / iOS Jetsam) sẽ ngắt kết nối WebSocket MQTT của ứng dụng để tiết kiệm pin. Vì vậy, cảnh báo an ninh khẩn cấp (`INTRUSION`, sai PIN 3 lần, mất điện UPS, bụi PM2.5 vượt ngưỡng) được truyền qua **Cloud Push Gateway (FCM / APNs)** để đánh thức thiết bị ở tầng hệ điều hành:

```mermaid
flowchart LR
    subgraph Backend["Server (Node.js / TypeScript)"]
        Sub["MQTT Subscriber"]
        Rule["Rule Engine"]
        Queue["BullMQ & Redis"]
        Worker["Push Dispatcher Worker"]
        Sub --> Rule --> Queue --> Worker
    end

    subgraph Gateways["Cloud Push Gateways"]
        FCM["Google FCM v1 API\n(HTTPS + OAuth 2.0)"]
        APNs["Apple APNs Gateway\n(HTTP/2 + .p8 JWT)"]
    end

    subgraph Mobile["React Native Device"]
        OSDaemon["OS Persistent Daemon\n(Google Play Services / apsd)"]
        Tray["Notification Tray / Lockscreen"]
        RN["React Native App\n(@react-native-firebase/messaging + Notifee)"]
        OSDaemon -->|"Vẽ tự động khi Background / Killed"| Tray
        OSDaemon <-->|"Native Bridge / JSI"| RN
    end

    Worker -->|"Android Tokens"| FCM
    Worker -->|"iOS Tokens"| APNs
    FCM -->|"Persistent TLS Socket"| OSDaemon
    APNs -->|"Persistent TLS Socket"| OSDaemon
```

#### Đặc tả Hybrid JSON Payload (gửi qua `firebase-admin`)

```json
{
  "token": "fcm_device_token_example_react_native",
  "notification": {
    "title": "[CẢNH BÁO AN NINH] Phát hiện mở cửa trái phép!",
    "body": "Cửa chính (Hall 1) vừa mở khi hệ thống đang bật chế độ bảo vệ."
  },
  "data": {
    "alertType": "INTRUSION",
    "deviceCode": "ESP32_SH_01",
    "screen": "AlertDetail",
    "alertId": "9042",
    "timestamp": "1796110925"
  },
  "android": {
    "priority": "high",
    "notification": {
      "channelId": "smarthome_critical_alerts",
      "sound": "default"
    }
  },
  "apns": {
    "headers": { "apns-priority": "10" },
    "payload": { "aps": { "sound": "default", "badge": 1 } }
  }
}
```

### 4.2. Cơ chế hàng đợi & Xử lý bất đồng bộ (BullMQ & Redis)

1. **Job Enqueue (`< 2ms`):** Khi MQTT Subscriber nhận `smarthome/+/alerts` hoặc Rule Engine phát hiện vượt ngưỡng, Server đẩy Job vào queue `push-notifications` mà không làm trễ luồng xử lý MQTT.
2. **Batch Chunking:** Worker nhóm danh sách token active theo lô tối đa **500 tokens/lần** (`sendEachForMulticast`).
3. **Exponential Backoff Retry:** Tự động thử lại khi gặp lỗi `503` / `429` theo chu kỳ $2\text{s} \rightarrow 4\text{s} \rightarrow 8\text{s}$.

### 4.3. Quản trị vòng đời Device Token

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Unregistered: Cài đặt React Native App
    Unregistered --> Active: Cấp quyền & POST /notifications/token
    state Active {
        [*] --> Valid
        Valid --> Refreshed: messaging().onTokenRefresh()
        Refreshed --> Valid: Cập nhật Token lên Server
    }
    Active --> Inactive: Người dùng Đăng xuất (is_active = false)
    Active --> Pruned: FCM trả lỗi UNREGISTERED (404/410)
    Inactive --> [*]
    Pruned --> [*]
```

### 4.4. Xử lý phân nhánh 3 trạng thái trên React Native (`messaging` + `notifee`)

```mermaid
sequenceDiagram
    autonumber
    participant OSDaemon as OS Persistent Daemon
    participant Tray as System Notification Tray
    participant RN as React Native (JS/Native Thread)
    participant Nav as React Navigation

    OSDaemon->>Tray: Nhận gói tin cảnh báo từ FCM / APNs

    alt Trạng thái 1: Foreground (App đang mở)
        Note over Tray: OS không tự vẽ banner khi App ở Foreground
        OSDaemon->>RN: Kích hoạt messaging().onMessage(remoteMessage)
        RN->>RN: Gọi notifee.displayNotification() với AndroidImportance.HIGH
        RN-->>RN: Hiển thị Heads-up Banner ngay trên màn hình
    else Trạng thái 2: Background (App thu nhỏ)
        Tray-->>Tray: OS tự vẽ thông báo & chạy setBackgroundMessageHandler
        Tray->>RN: Người dùng chạm thông báo
        RN->>RN: Kích hoạt messaging().onNotificationOpenedApp(msg)
        RN->>Nav: navigationRef.navigate(msg.data.screen, params)
    else Trạng thái 3: Terminated / Killed (App tắt hoàn toàn)
        Tray-->>Tray: OS tự vẽ thông báo lên màn hình khóa
        Tray->>RN: Người dùng chạm thông báo -> OS Cold Start App
        RN->>RN: Gọi messaging().getInitialNotification() sau khi Nav sẵn sàng
        RN->>Nav: Điều hướng thẳng tới màn hình AlertDetail
    end
```

> [!IMPORTANT] **Quy tắc bắt buộc với React Native Background Handler:** Hàm `messaging().setBackgroundMessageHandler(async remoteMessage => { ... })` phải được đăng ký ở **top-level trong `index.js`** (bên ngoài React Component, trước `AppRegistry.registerComponent`) để Android/iOS có thể chạy tác vụ nền ngay cả khi UI chưa được mount.

---

## CHƯƠNG 5: PHÂN TÍCH THIẾT KẾ UML & KIẾN TRÚC REACT NATIVE (BÀI LAB 3 – 60%)

Đây là phần chiếm **60% tổng điểm đồ án** ([phieu-cham.md](./phieu-cham.md#L29-L36)), đòi hỏi sự chỉn chu cao ở cả giao diện, kết nối MQTT, hiển thị/điều khiển thiết bị, cấu trúc mã nguồn và xử lý lỗi.

### 5.1. Biểu đồ Use Case tổng quát & Đặc tả tác nhân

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

### 5.2. Biểu đồ Hoạt động luồng Kiểm soát vào ra Keypad 3x4 (qua MQTT)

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

### 5.3. Biểu đồ Lớp (Class Diagram – Domain & Services trong React Native)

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

### 5.4. Kiến trúc mã nguồn React Native TypeScript (Clean Architecture + MVVM)

Cấu trúc thư mục chuẩn `mobile/src/` được tách biệt rõ 3 lớp (`data`, `domain`, `presentation`) kết hợp `core/` dùng chung:

```plaintext
mobile/
├── index.js                         # Đăng ký messaging().setBackgroundMessageHandler() ở top-level
├── package.json                     # mqtt/react-native-mqtt, @react-native-firebase/messaging, @notifee/react-native, axios, zustand, zod
└── src/
    ├── core/
    │   ├── config/                  # Broker URL (ws/wss), REST Base URL, Topic builder
    │   ├── network/                 # Axios Client (JWT Interceptor) & MqttService (Auto-reconnect + Status)
    │   ├── services/                # PushNotificationService (FCM + Notifee Channels + Deep Link)
    │   ├── utils/                   # Zod input validators (PIN 4 số, ngưỡng Rule, Broker Host/Port)
    │   └── theme/                   # Design tokens, Colors, Typography nhất quán
    │
    ├── features/
    │   ├── auth/                    # Đăng nhập JWT & Cấu hình thông số Broker
    │   ├── dashboard/               # Giám sát cảm biến Real-time, Biểu đồ lịch sử & Điều khiển Relay/Armed
    │   │   ├── data/                # DeviceApiDataSource, TelemetryDto, DeviceRepositoryImpl
    │   │   ├── domain/              # Entities, DeviceRepository interface, UseCases
    │   │   └── presentation/
    │   │       ├── viewmodels/      # useDashboardViewModel.ts (Zustand/Hooks kết hợp MQTT stream)
    │   │       ├── screens/         # DashboardScreen.tsx, SensorChartScreen.tsx
    │   │       └── components/      # ConnectionBanner.tsx, SensorCard.tsx, RelayControlCard.tsx
    │   │
    │   └── security/                # Nhật ký ra vào, Đổi mã PIN Keypad 3x4 & Chi tiết cảnh báo
    │       ├── data/
    │       ├── domain/
    │       └── presentation/
    │           ├── viewmodels/      # useSecurityViewModel.ts (Validate PIN 4 chữ số)
    │           └── screens/         # SecurityScreen.tsx, AlertDetailScreen.tsx, RulesScreen.tsx
    │
    └── navigation/                  # AppNavigator.tsx (BottomTabs + Stack + navigationRef cho Deep Link)
```

#### Yêu cầu kỹ thuật bắt buộc cho React Native (bám sát tiêu chí 6,0 điểm của `phieu-cham.md`)
1. **Giao diện & UX (`1,0đ`):** Có thanh trạng thái kết nối Broker (`ONLINE` / `RECONNECTING` / `OFFLINE` + trạng thái LWT của ESP32), card chỉ số trực quan có ngưỡng màu cảnh báo (PM2.5, độ ẩm đất, điện áp UPS, cửa 1/2), điều hướng Bottom Tabs mượt mà.
2. **Kết nối Broker & Pub/Sub (`1,0đ`):** Tự động subscribe toàn bộ topic `smarthome/ESP32_SH_01/#` khi kết nối thành công; xử lý chuẩn thông điệp `Retain` để UI hiển thị đúng ngay khi vừa mở app.
3. **Hiển thị dữ liệu & Điều khiển (`1,5đ`):** Cập nhật số liệu theo luồng MQTT mà không cần pull-to-refresh; nút gạt Relay & Armed publish đúng JSON vào `cmd/relay` và `cmd/security` với `QoS 1`, chỉ chốt trạng thái UI hoặc hiển thị phản hồi đồng bộ khi nhận lại xác nhận từ ESP32.
4. **Xử lý lỗi & Độ ổn định (`0,5đ`):**
   - Tự động kết nối lại MQTT theo exponential backoff khi rớt mạng hoặc đổi Wi-Fi/4G.
   - Bắt lỗi và bỏ qua gói tin JSON sai cấu trúc từ Broker bằng `zod` (tránh crash JS thread).
   - Kiểm tra dữ liệu đầu vào trước khi gửi API/MQTT (ví dụ: mã PIN bắt buộc đúng 4 chữ số `^\d{4}$`, ngưỡng PM2.5 từ `0..500`, ngưỡng độ ẩm `0..100%`).

---

## CHƯƠNG 6: KỊCH BẢN KIỂM THỬ & BÀN GIAO TÀI NGUYÊN (TESTING & HANDOVER)

### 6.1. Bảng kịch bản kiểm thử End-to-End (ESP32 Wokwi $\leftrightarrow$ Mosquitto Broker $\leftrightarrow$ React Native)

| Mã TC | Phân hệ (Rubric) | Thao tác kiểm thử | Kết quả kỳ vọng (Wokwi, Broker Log, DB & React Native) | Trạng thái |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | **Telemetry MQTT** *(A2, A3, C3)* | Chỉnh DHT lên `35°C`, xoay biến trở PM2.5 lên `180 µg/m³` trên Wokwi. | OLED cập nhật sau `500ms`; ESP32 publish lên `.../telemetry`; Broker log ghi nhận bản tin; React Native Dashboard nhảy số sau `< 1s` và PostgreSQL lưu bản ghi mới. | `PASS` |
| **TC-02** | **Tự động hóa & Hysteresis** *(C2)* | Xoay biến trở Độ ẩm đất xuống `15%`, sau đó xoay lên `50%`. | `< 30%`: `GPIO 23` lên `HIGH`, Relay Wokwi sáng; `>= 45%`: Relay tự tắt (trừ khi đang bật `manualRelayOverride`). | `PASS` |
| **TC-03** | **Điều khiển từ xa QoS 1** *(A3, B2)* | Gạt công tắc Relay trên màn hình React Native. | App publish `{"relayState": true}` với `QoS 1` vào `.../cmd/relay`; LED Relay trên Wokwi sáng ngay lập tức (`< 1s`) và ESP32 cập nhật `state/relay`. | `PASS` |
| **TC-04** | **Retain Flag & Đa client** *(B2)* | Tắt hoàn toàn React Native App khi Relay đang `ON`, sau đó mở lại App (hoặc kết nối thêm client MQTT thứ 2). | Ngay khi subscribe, Broker trả về lập tức tin nhắn `Retain` của `.../status` (`"online"`) và `.../state/relay` (`true`). | `PASS` |
| **TC-05** | **Bảo mật & ACL Broker** *(B3)* | Dùng client `homeowner_01` thử publish vào `smarthome/ESP32_SH_01/telemetry`; hoặc thử kết nối không username/password. | Broker từ chối kết nối ẩn danh (`Connection Refused: not authorised`) và chặn `homeowner_01` ghi vào topic của ESP32 theo đúng file `acl`. | `PASS` |
| **TC-06** | **An ninh & Push 3 trạng thái** *(A3, C2)* | Bật `Armed` trên React Native, tắt App khỏi RAM (Killed), rồi gạt công tắc Cửa chính/Cửa sổ trên Wokwi. | `TaskFastIO` đẩy vào `xAlertQueue` $\rightarrow$ MQTT `.../alerts` $\rightarrow$ BullMQ/FCM đẩy thông báo lên màn hình khóa `< 2s`; chạm vào mở thẳng `AlertDetailScreen`. | `PASS` |
| **TC-07** | **Xác thực Keypad & Anti-Brute-force** *(C2, B1)* | Nhập `2580#` trên Keypad Wokwi; sau đó test nhập sai `1111#` 3 lần liên tiếp. | Đúng PIN: Relay mở 5s, OLED báo `ACCESS GRANTED`. Sai 3 lần: OLED khóa 30s (`KEYPAD LOCKED 30S!`), ghi `ACCESS_LOGS` và gửi Push cảnh báo. | `PASS` |
| **TC-08** | **Validation & Reconnect trên RN** *(A5)* | Nhập PIN `12a` (không hợp lệ) trong form đổi PIN; sau đó tắt tạm container Mosquitto 5s rồi bật lại. | Form báo lỗi validation ngay tại client, không gửi request rác. Khi Broker chạy lại, React Native tự `RECONNECTING` $\rightarrow$ `CONNECTED` và resubscribe topic. | `PASS` |

### 6.2. Kiểm thử cách ly lỗi mạng & Chỉ số LWT (Resilience Testing)

```mermaid
flowchart LR
    subgraph Fault["Giả lập Sự cố Mạng"]
        F1["Ngắt Wi-Fi trên Wokwi\nhoặc dừng ESP32 đột ngột"]
        F2["Mất mạng tạm thời\ntrên điện thoại React Native"]
    end

    subgraph Behavior["Phản ứng Hệ thống"]
        B1["Core 1 ESP32 vẫn đọc cảm biến,\nquét Keypad & vẽ OLED bình thường"]
        B2["Broker kích hoạt LWT sau keepalive:\nPublish 'offline' (Retain) vào .../status"]
        B3["React Native hiển thị trạng thái thiết bị OFFLINE\nvà tự reconnect khi có mạng lại"]
    end

    F1 --> B1
    F1 --> B2 --> B3
    F2 --> B3
```

- **Độ trễ mục tiêu:**
  - Luồng giám sát cảm biến định kỳ (Wokwi $\rightarrow$ Broker $\rightarrow$ React Native): **$0.2\text{s} – 5.0\text{s}$** (truyền tức thời ngay khi ESP32 đến chu kỳ gửi `5000ms`).
  - Luồng điều khiển Relay từ React Native xuống Wokwi: **$< 500\text{ms}$**.
  - Luồng cảnh báo khẩn cấp (Wokwi $\rightarrow$ Broker $\rightarrow$ BullMQ $\rightarrow$ FCM $\rightarrow$ Điện thoại): **$0.8\text{s} – 1.8\text{s}$**.

### 6.3. Danh mục 06 Tài nguyên Bàn giao (Khớp 100% `phieu-cham.md`)

| STT | Sản phẩm nộp (theo `phieu-cham.md`) | Định dạng / Vị trí | Đường dẫn nộp bài (Sinh viên điền URL Public) | Điểm tối đa |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | GitHub Repo (`mobile/`) | `[https://github.com/USER/smarthome-iot/tree/main/mobile]` | **6,0** |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | GitHub Repo (`server/`) + Swagger URL | `[https://github.com/USER/smarthome-iot/tree/main/server]` | **2,0** |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | Wokwi Public Project + GitHub (`firmware/`) | `[https://wokwi.com/projects/PROJECT_ID]` | **2,0** |
| **4** | **Báo cáo đồ án (Word/PDF)** | Google Drive / GitHub (`docs/`) | `[Link file Báo cáo Word/PDF]` | *Gồm trong A,B,C* |
| **5** | **Slide thuyết trình** | Google Drive / GitHub | `[Link file Slide thuyết trình]` | *Gồm trong A,B,C* |
| **6** | **Video demo sản phẩm (nếu có)** | YouTube / Google Drive | `[Link Video Demo]` | *Minh chứng* |

#### Checklist rà soát trước khi nộp bài
- [ ] Dự án Wokwi ở chế độ **Public**, mở được ở chế độ ẩn danh và `diagram.json` khớp 100% bảng Pinout Chương 2.
- [ ] Mosquitto Broker chạy ổn định trên Cloud/VPS (hoặc kèm hướng dẫn `docker-compose up -d` + ảnh/log minh chứng QoS, Retain, ACL, đa client).
- [ ] Ứng dụng React Native kết nối thành công vào Broker, điều khiển được Relay/Armed, tự reconnect khi mất mạng và có validate form đổi PIN/Rule.
- [ ] Toàn bộ 6 link chia sẻ đã bật quyền *"Bất kỳ ai có liên kết đều xem được"* và không lộ mật khẩu thật / `FIREBASE_PRIVATE_KEY` trong Git history.
