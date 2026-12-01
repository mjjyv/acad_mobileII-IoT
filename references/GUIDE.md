# I. Kế hoạch Xuất Hệ thống Tài liệu (`/docs`) cho AI Agent

Để AI Agent chuyển hóa 6 chương trong [TECHNICAL.md](./TECHNICAL.md) thành hệ thống tài liệu chuẩn mực, đồng bộ trực tiếp với mã nguồn Monorepo và đáp ứng đầy đủ tiêu chí của [phieu-cham.md](./phieu-cham.md), cần thiết lập cấu trúc thư mục và bộ quy tắc thực thi sau:

## 1. Kiến trúc Cây thư mục Tài liệu (`/docs`) & Monorepo

Tách tài liệu thành 7 tệp độc lập trong `/docs` (1 trang mục lục đối chiếu Rubric + 6 chương nội dung), liên kết với tệp điều hướng trung tâm `README.md` ở thư mục gốc:

```plaintext
smarthome-iot-project/
├── README.md                          # Trang chủ dự án: Kiến trúc rút gọn & Bảng 06 Link bàn giao (theo phieu-cham.md)
├── docker-compose.yml                 # Khởi chạy đồng bộ: Mosquitto Broker, Node.js API, PostgreSQL, Redis
├── firmware/                          # Bài Lab 1 (20%): Mã nguồn ESP32 FreeRTOS (PubSubClient MQTT) & diagram.json
├── server/                            # Bài Lab 2 (20%): Cấu hình Mosquitto (mosquitto.conf, acl) & Backend Node.js/TS
├── mobile/                            # Bài Lab 3 (60%): Ứng dụng React Native (TypeScript, Clean Architecture + MVVM)
└── docs/                              # Hồ sơ kỹ thuật đồng bộ 100% với mã nguồn
    ├── 00-INDEX.md                    # Mục lục tổng thể, Bảng đối chiếu Phiếu chấm (Rubric Mapping) & Lịch sử phiên bản
    ├── 01-system-overview.md          # Chương 1: Mục tiêu, phạm vi 100% Wokwi, kiến trúc 3 tầng Hybrid MQTT/REST
    ├── 02-hardware-wokwi.md           # Chương 2: Ánh xạ chuẩn Wokwi, Pinout ADC1/GPIO, lộ trình 4 Lab & FreeRTOS
    ├── 03-broker-backend-api.md       # Chương 3: MQTT Broker (Topics, QoS, Retain, LWT, ACL), ERD & REST API
    ├── 04-push-notification.md        # Chương 4: Kiến trúc FCM/APNs, BullMQ/Redis & xử lý 3 trạng thái React Native
    ├── 05-uml-react-native-arch.md    # Chương 5: Sơ đồ Use Case, Activity, Class & cấu trúc React Native (src/)
    └── 06-testing-handover.md         # Chương 6: 08 kịch bản Test E2E (MQTT + Push + Reconnect) & Checklist 06 sản phẩm nộp
```

## 2. Quy tắc Thực thi & Đồng bộ hóa cho Agent (Agent Generation Rules)

Khi sinh hoặc cập nhật thư mục `/docs` và mã nguồn, áp dụng 5 ràng buộc kỹ thuật sau để đảm bảo **Single Source of Truth**:

- **Chuẩn hóa điều hướng liên tệp (Cross-File Navigation):** Mỗi tệp trong `/docs` phải có thanh điều hướng ở đầu và cuối trang theo định dạng `[← Chương trước](./0x-prev.md) | [Mục lục](./00-INDEX.md) | [Chương tiếp theo →](./0x-next.md)`.
- **Đồng bộ hóa tham số giữa Tài liệu và Mã nguồn (Code-Doc Parity):**
  - Tên linh kiện (`board-esp32-devkit-c-v4`, `board-ssd1306`, `wokwi-dht22`, `wokwi-hc-sr04`, `wokwi-potentiometer`, `wokwi-slide-switch`, `wokwi-membrane-keypad`, `wokwi-relay-module`) và chân GPIO trong `02-hardware-wokwi.md` phải khớp 100% với `firmware/diagram.json` và `firmware/sketch.ino`.
  - Topic Tree (`smarthome/{code}/...`), QoS, Retain, LWT và quyền `acl` trong `03-broker-backend-api.md` phải khớp 100% với `server/mosquitto/config/mosquitto.conf`, `server/mosquitto/config/acl`, `firmware/sketch.ino` và `mobile/src/core/network/MqttService.ts`.
  - Các Endpoint RESTful, HTTP Method và Schema Zod trong `03-broker-backend-api.md` phải khớp với router và Swagger UI trong `/server`.
- **Chuẩn hóa cú pháp Mermaid.js:** Giữ nguyên toàn bộ sơ đồ kiến trúc, sơ đồ tuần tự và UML dưới dạng khối mã ````mermaid` chuẩn GitHub Flavored Markdown; tuyệt đối không chèn link ảnh ngoài dễ lỗi hiển thị.
- **Loại bỏ thông tin nhạy cảm (Secret Sanitization):** Mọi ví dụ về mật khẩu MQTT, `JWT_SECRET`, `FIREBASE_PRIVATE_KEY` hoặc chuỗi kết nối DB trong tài liệu phải dùng giá trị giả lập rõ ràng (ví dụ: `esp32_secret_password`, `sk_example_jwt_secret`).
- **Khởi tạo khối Metadata 06 Link bàn giao:** Đặt bảng chứa đủ **06 đường dẫn nộp bài** theo [phieu-cham.md](./phieu-cham.md) ngay ở phần đầu của `README.md` gốc, `docs/00-INDEX.md` và `docs/06-testing-handover.md`.

---

# II. Checklist Toàn diện cho Agent Build Dự án từ A–Z

Danh sách công việc dưới đây được thiết kế tuần tự theo đúng trọng số **ESP32 (20%) – Broker/Backend (20%) – React Native (60%)**:

## Giai đoạn 0: Khởi tạo Cấu trúc Repository (Monorepo Scaffolding)

- [x] Tạo thư mục gốc dự án với 4 phân vùng độc lập: `/firmware` (Wokwi & ESP32), `/server` (Mosquitto Broker & Node.js Backend), `/mobile` (React Native App) và `/docs` (Tài liệu kỹ thuật).
- [x] Khởi tạo `.gitignore` chuẩn cho cả 3 môi trường (loại bỏ `node_modules/`, `.env`, `.pio/`, `build/`, `android/app/build/`, `ios/Pods/`, `server/mosquitto/data/`, `server/mosquitto/log/`).
- [x] Tạo tệp `.env.example` tại thư mục gốc và `/server` liệt kê đầy đủ biến môi trường (`PORT`, `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `MQTT_BROKER_URL`, `MQTT_BACKEND_USER`, `MQTT_BACKEND_PASS`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`).
- [x] Tạo `docker-compose.yml` ở thư mục gốc gồm 4 service: `mosquitto`, `postgres`, `redis` và `backend`.

## Giai đoạn 1: Xây dựng Tầng Thiết bị Biên Mô phỏng (`/firmware` – Bài Lab 1, 20%)

- [x] **Tạo cấu hình mạch ảo (`firmware/diagram.json`):** Khai báo đầy đủ 10 linh kiện theo chuẩn `WOKWI...SPEC.md` (`board-esp32-devkit-c-v4`, `board-ssd1306`, `wokwi-dht22`, `wokwi-hc-sr04`, 3x `wokwi-potentiometer`, 2x `wokwi-slide-switch`, `wokwi-membrane-keypad`, `wokwi-relay-module`) kèm đèn LED tải kiểm chứng Relay và nối dây khớp 100% bảng Pinout Chương 2 (`SDA: 21`, `SCL: 22`, `DHT: 26`, `TRIG: 19`, `ECHO: 18`, `ADC1: 32, 34, 35`, `Doors: 25, 27`, `Relay: 23`, `Keypad 3x4: R1..R4 -> 13, 14, 16, 17; C1..C3 -> 33, 4, 5; bỏ trống C4`).
- [x] **Cấu hình thư viện Wokwi (`firmware/libraries.txt`):** Khai báo đầy đủ thư viện (`PubSubClient`, `ArduinoJson`, `Adafruit GFX Library`, `Adafruit SSD1306`, `DHT sensor library`, `Adafruit Unified Sensor`, `Keypad`).
- [x] **Lập trình lõi FreeRTOS + MQTT (`firmware/sketch.ino`):**
  - [x] Khởi tạo `xSensorMutex`, `xAlertQueue` và `xPinQueue` trước khi tạo Task.
  - [x] Cài đặt `TaskFastIO` (Core 1, chu kỳ `50ms`): Quét Keypad 3x4, đọc trạng thái cả 2 công tắc cửa (`door1`, `door2`), đẩy sự kiện `INTRUSION` vào `xAlertQueue` nếu đang bật `securityArmed` và đẩy PIN 4 số vào `xPinQueue` khi bấm `#`.
  - [x] Cài đặt `TaskSensors` (Core 1, chu kỳ `2000ms`): Đọc DHT (lọc `isnan`), đo HC-SR04, đọc 3 kênh `ADC1` quy đổi sang độ ẩm đất, PM2.5 và điện áp UPS; tự động kích hoạt Relay tưới cây có hysteresis (`< 30%` bật, `>= 45%` tắt) khi không bật `manualRelayOverride`; phát cảnh báo `POWER_LOSS` khi UPS `< 3.3V`.
  - [x] Cài đặt `TaskOLED` (Core 1, chu kỳ `500ms`): Hiển thị thông số môi trường, trạng thái MQTT, 2 cửa, Relay, chế độ Armed và dấu `*` khi nhập PIN / thông báo khóa 30s.
  - [x] Cài đặt `TaskCloudSync` (Core 0): Kết nối Wi-Fi `Wokwi-GUEST` và MQTT Broker (non-blocking reconnect mỗi 3s); cấu hình LWT `"offline"` (`retain: true`) và gửi Birth `"online"` (`retain: true`) vào `smarthome/ESP32_SH_01/status`; subscribe `cmd/#` và `keypad/response`; gửi `telemetry` mỗi `5000ms` và ưu tiên đẩy `alerts`, `keypad/request` ngay khi có dữ liệu trong Queue.
- [ ] **Kiểm tra biên dịch & chạy Wokwi:** Nạp 3 tệp lên Wokwi Web, đảm bảo 0 lỗi biên dịch và chuyển dự án sang chế độ **Public**.

## Giai đoạn 2: Xây dựng Tầng MQTT Broker & Cloud Backend (`/server` – Bài Lab 2, 20%)

- [ ] **Cấu hình Mosquitto Broker (`server/mosquitto/config/`):**
  - [ ] Viết `mosquitto.conf` mở listener TCP `1883` (ESP32/Backend) và WebSockets `9001` (React Native), tắt `allow_anonymous false`, bật persistence và ghi log chi tiết.
  - [ ] Tạo `pwfile` cho 3 tài khoản (`esp32_sh_01`, `homeowner_01`, `backend_service`) và viết file `acl` phân quyền đọc/ghi chặt chẽ theo từng topic prefix.
  - [ ] Chuẩn bị script/kịch bản kiểm thử Broker (`mosquitto_pub`/`mosquitto_sub`) chứng minh hoạt động Pub/Sub, QoS 1, Retain, LWT, đa client và chặn truy cập trái phép ACL.
- [ ] **Khởi tạo Backend Node.js + TypeScript & CSDL:**
  - [ ] Cài đặt Express/Fastify, `mqtt`, Prisma ORM, `ioredis`, `bullmq`, `firebase-admin`, `zod`, `jsonwebtoken`, `bcryptjs`, `swagger-ui-express`.
  - [ ] Viết `prisma/schema.prisma` gồm 6 bảng (`USERS`, `DEVICES`, `SENSOR_LOGS`, `ACCESS_LOGS`, `AUTOMATION_RULES`, `USER_FCM_TOKENS`) kèm Composite Index `(device_id, recorded_at DESC)`.
  - [ ] Viết `prisma/seed.ts` tạo sẵn chủ nhà mẫu, thiết bị `ESP32_SH_01` với mã PIN mặc định `2580` (đã băm) và các Rule mẫu.
- [ ] **Hoàn thiện MQTT Subscriber, Worker & REST API:**
  - [ ] Viết `MqttSubscriberService` lắng nghe `smarthome/+/telemetry`, `alerts`, `status`, `keypad/request` để lưu PostgreSQL, cập nhật Redis, xác thực PIN (khóa 30s nếu sai $\ge 3$ lần) và chạy `RuleEngine`.
  - [ ] Viết `PushNotificationWorker` (BullMQ): Chia lô 500 tokens, gửi payload lưỡng tính (`notification` + `data`) qua `firebase-admin` và tự hủy kích hoạt token lỗi (`UNREGISTERED`).
  - [ ] Implement RESTful API (`/auth/login`, `/devices/:code/latest`, `/sensors/history`, `/devices/:code/access-logs`, `/devices/:code/control`, `/devices/:code/rules`, `/devices/:code/pin`, `/notifications/token`) kèm **Swagger UI** tại `/api-docs`.

## Giai đoạn 3: Xây dựng Ứng dụng Di động React Native (`/mobile` – Bài Lab 3, 60%)

- [ ] **Khởi tạo dự án React Native (TypeScript) theo Clean Architecture + MVVM:**
  - [ ] Thiết lập `src/core/`, `src/navigation/` và các feature `auth/`, `dashboard/`, `security/`.
  - [ ] Cài đặt `mqtt` (hoặc `react-native-mqtt`), `axios`, `zustand`, `zod`, `@react-native-firebase/messaging`, `@notifee/react-native`, `@react-navigation/native`, thư viện biểu đồ (`react-native-gifted-charts` hoặc `victory-native`).
- [ ] **Xây dựng MQTT Service & Xử lý lỗi/độ ổn định:**
  - [ ] Viết `MqttService` kết nối tới Broker (`ws/wss`), tự động subscribe `smarthome/ESP32_SH_01/#`, xử lý cờ `Retain` và trạng thái `LWT` (`online`/`offline`).
  - [ ] Cài đặt auto-reconnect (exponential backoff) khi mất kết nối mạng và hiển thị banner trạng thái kết nối trực quan trên app.
  - [ ] Áp dụng `zod` validate toàn bộ JSON nhận từ Broker và validate form nhập liệu phía người dùng (PIN đúng 4 số, ngưỡng Rule hợp lệ).
- [ ] **Xây dựng Giao diện & Điều khiển (UI/UX):**
  - [ ] `DashboardScreen`: Hiển thị real-time nhiệt độ, độ ẩm, PM2.5, độ ẩm đất, khoảng cách, điện áp UPS, trạng thái 2 cửa; nút gạt điều khiển Relay và chế độ An ninh (publish `QoS 1`).
  - [ ] `SensorChartScreen`: Vẽ biểu đồ biến thiên thông số lịch sử từ REST API `/api/v1/sensors/history`.
  - [ ] `SecurityScreen` & `AlertDetailScreen`: Xem `ACCESS_LOGS`, đổi mã PIN Keypad 3x4 từ xa và quản trị ngưỡng `AUTOMATION_RULES`.
- [ ] **Tích hợp Push Notification 3 trạng thái:**
  - [ ] Đăng ký `messaging().setBackgroundMessageHandler(...)` ở top-level trong `index.js`.
  - [ ] Tạo Android Notification Channel mức `AndroidImportance.HIGH` và gọi `notifee.displayNotification()` trong `onMessage` cho trạng thái **Foreground**.
  - [ ] Cài đặt `onNotificationOpenedApp` (**Background**) và `getInitialNotification` (**Terminated Cold Start**) để điều hướng Deep Link tới `AlertDetailScreen`.

## Giai đoạn 4: Xuất Hệ thống Tài liệu (`/docs`), Báo cáo & Slide

- [ ] Tạo `README.md` gốc và đầy đủ 7 tệp trong `/docs` (`00-INDEX.md` đến `06-testing-handover.md`) theo đúng kế hoạch ở Mục I.
- [ ] Kiểm tra chéo toàn bộ sơ đồ Mermaid trong `/docs` đảm bảo không có lỗi cú pháp (syntax error).
- [ ] Biên soạn khung Slide thuyết trình (12–15 slides) phân bổ rõ 3 phần: ESP32 (20%), Server/Broker (20%) và React Native App (60%), kèm kịch bản Live Demo 3 màn hình và Video demo.

## Giai đoạn 5: Kiểm thử Tích hợp & Rà soát Bàn giao (QA & Handover)

- [ ] Chạy thử nghiệm và xác nhận đạt `PASS` toàn bộ 8 kịch bản E2E (`TC-01` đến `TC-08` trong Chương 6) giữa Wokwi, Mosquitto Broker và React Native App.
- [ ] Thực hiện kiểm thử ngắt Wi-Fi trên Wokwi (xác nhận Core 1 không treo và Broker phát LWT `"offline"`), cũng như kiểm thử ngắt Broker với React Native (xác nhận tự động reconnect).
- [ ] Lưu lại log Mosquitto Broker và ảnh chụp kiểm thử Pub/Sub, QoS, Retain, ACL cho mục minh chứng Bài Lab 2.
- [ ] Quét toàn bộ repository đảm bảo không rò rỉ thông tin nhạy cảm thật trong Git history.
- [ ] Cập nhật đầy đủ **06 đường dẫn bàn giao Public** theo [phieu-cham.md](./phieu-cham.md) vào `README.md`, `docs/00-INDEX.md` và `docs/06-testing-handover.md`.
