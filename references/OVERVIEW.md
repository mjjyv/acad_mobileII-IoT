Dựa trên danh sách linh kiện từ bộ kit thực hành **ESP32 IoT cơ bản BLK** và bộ tiêu chí đánh giá của học phần **Lập trình Di động 2** ([phieu-cham.md](./phieu-cham.md)), dự án **SmartHome IoT** được chốt triển khai **100% mô phỏng phần cứng trên Wokwi** theo mô hình kiến trúc 3 tầng chuẩn công nghiệp: **Thiết bị biên mô phỏng (Wokwi Edge) – Máy chủ & MQTT Broker (Server) – Ứng dụng di động (React Native)**.

Dưới đây là tổng quan kiến trúc đã đồng bộ và chi tiết các sản phẩm bàn giao tương ứng với 6 hạng mục trong phiếu chấm đồ án.

---

### 1. Kiến trúc tổng thể & Phân bổ phần cứng

Hệ thống sử dụng vi điều khiển **ESP32 (ESP-WROOM-32)** chạy trên nền tảng **Wokwi** làm nút xử lý trung tâm, chia thành 4 phân hệ chức năng độc lập (MECE):

- **Phân hệ Giám sát môi trường:**
    - **Cảm biến DHT11 (mô phỏng bằng `wokwi-dht22`):** Đo nhiệt độ và độ ẩm không khí trong nhà.
    - **Cảm biến bụi PM2.5:** Theo dõi chỉ số chất lượng không khí (AQI) thông qua biến trở Analog (ADC1).
    - **Cảm biến độ ẩm đất:** Theo dõi độ ẩm khu vực sân vườn/ban công để tự động hóa tưới tiêu.

- **Phân hệ An ninh & Kiểm soát vào ra:**
    - **Keypad 3x4 (sử dụng `wokwi-membrane-keypad` nối 7 chân `R1..R4`, `C1..C3`, bỏ trống `C4`):** Nhập mã PIN mở cửa/tắt cảnh báo trực tiếp tại cửa.
    - **Cảm biến từ tính Hall (x2, mô phỏng bằng `wokwi-slide-switch`):** Gắn ở cửa chính và cửa sổ để phát hiện trạng thái đóng/mở trái phép.
    - **Cảm biến siêu âm SR04T (mô phỏng bằng `wokwi-hc-sr04`):** Phát hiện vật cản/người tiếp cận ở khoảng cách gần tại cổng hoặc hành lang.

- **Phân hệ Chấp hành & Hiển thị tại chỗ:**
    - **Module Relay 1 kênh (`wokwi-relay-module`):** Đóng/ngắt thiết bị điện công suất (đèn, quạt, máy bơm tưới cây hoặc chốt khóa điện từ).
    - **Màn hình OLED 1.3" (`board-ssd1306` 128x64 I2C):** Hiển thị trực quan thông số nhiệt độ, độ ẩm, bụi PM2.5, trạng thái cửa, kết nối Wi-Fi/MQTT và dấu `*` khi nhập mật khẩu.

- **Phân hệ Nguồn dự phòng:**
    - **Mạch UPS 5V1A + Pin 2500mAh (giả lập mức điện áp bằng `wokwi-potentiometer` trên ADC1):** Giám sát điện áp pin dự phòng và phát cảnh báo mất điện lưới tức thì lên Broker/Server.

---

### 2. Kiến trúc Giao tiếp Lai (Hybrid MQTT + REST API)

Để vừa đáp ứng tiêu chí **Xây dựng Broker (20% điểm)** và **Kết nối Broker từ React Native (60% điểm)**, vừa hỗ trợ lưu lịch sử và đẩy thông báo khi App tắt (Killed), hệ thống sử dụng hai kênh giao tiếp bổ trợ nhau:

1. **Kênh thời gian thực (MQTT Broker – Mosquitto / EMQX):**
   - **ESP32 (Wokwi)** sử dụng thư viện `PubSubClient` kết nối vào MQTT Broker qua Wi-Fi ảo `Wokwi-GUEST`: Publish dữ liệu cảm biến (`telemetry`), cảnh báo khẩn cấp (`alerts`), trạng thái sống (`status` dùng Last Will & Testament), xác thực mã PIN (`keypad/request`) và Subscribe các topic lệnh điều khiển (`cmd/relay`, `cmd/security`, `keypad/response`).
   - **Ứng dụng React Native** kết nối trực tiếp tới MQTT Broker qua WebSockets/MQTT (`mqtt` / `react-native-mqtt`) để nhận dữ liệu cảm biến theo thời gian thực (QoS 1, cờ Retain cho trạng thái thiết bị) và Publish lệnh điều khiển Relay/An ninh xuống ESP32.
   - **Backend Node.js/TypeScript** đóng vai trò là *MQTT Subscriber đặc quyền* (kèm quyền publish phản hồi xác thực PIN), nhận dữ liệu từ Broker để lưu vào PostgreSQL, đánh giá luật tự động hóa (Rule Engine) và đẩy Job thông báo vào hàng đợi BullMQ/Redis.
2. **Kênh nghiệp vụ nền & Lịch sử (RESTful API + Push Notification):**
   - **Cloud REST API (Express/Fastify + Swagger UI):** Cung cấp xác thực người dùng (JWT), truy vấn biểu đồ lịch sử cảm biến (`/api/v1/sensors/history`), nhật ký ra vào (`ACCESS_LOGS`), quản trị luật tự động hóa, đổi mã PIN từ xa và đăng ký FCM Token.
   - **Cloud Push Gateway (FCM / APNs):** Đẩy cảnh báo khẩn cấp tới React Native App thông qua `@react-native-firebase/messaging` và `@notifee/react-native` ở cả 3 trạng thái (*Foreground*, *Background*, *Terminated/Killed*).

---

### 3. Danh mục 06 Sản phẩm Bàn giao (Khớp 100% Phiếu chấm Đồ án)

Theo [phieu-cham.md](./phieu-cham.md), toàn bộ hồ sơ nộp bài được chuẩn hóa thành **06 hạng mục bắt buộc** (đặt ở chế độ Public):

| STT | Hạng mục nộp bài (theo Phiếu chấm) | Trọng số | Nội dung & Tài nguyên bàn giao |
| :---: | :--- | :---: | :--- |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | **60% (6,0đ)** | Repo/thư mục `mobile/` viết bằng **React Native (TypeScript)** theo Clean Architecture + MVVM; kết nối MQTT Broker real-time (Pub/Sub, auto-reconnect), hiển thị dashboard/biểu đồ, điều khiển ESP32, xử lý lỗi & Push Notification 3 trạng thái. |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | **20% (2,0đ)** | Repo/thư mục `server/` chứa cấu hình **Mosquitto Broker** (`mosquitto.conf`, `acl`, file password, Docker Compose), kịch bản test QoS/Retain/ACL/đa client kèm **Backend Node.js/TS** (PostgreSQL, Redis/BullMQ, Swagger UI). |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | **20% (2,0đ)** | Link dự án **Wokwi Public** + thư mục `firmware/` chứa `diagram.json` chuẩn hóa linh kiện Wokwi, `libraries.txt` và `sketch.ino` chạy **FreeRTOS Dual-Core** kết nối Wi-Fi `Wokwi-GUEST` & MQTT Broker. |
| **4** | **Báo cáo đồ án (Word/PDF)** | *Tính trong A, B, C* | Trọn bộ hệ thống tài liệu kỹ thuật trong thư mục `/docs` (`00-INDEX.md` $\rightarrow$ `06-testing-handover.md`) được xuất bản sang định dạng PDF/Word hoàn chỉnh. |
| **5** | **Slide thuyết trình** | *Tính trong A, B, C* | Bộ slide thuyết trình (12–15 slide, 10–15 phút) bao phủ đủ 3 phần: ESP32 (20%), Server/Broker (20%) và React Native App (60%). |
| **6** | **Video demo sản phẩm (nếu có)** | *Minh chứng bổ sung* | Video quay màn hình Live Demo phối hợp giữa **Wokwi ESP32**, **MQTT Broker Logs**, **Swagger/DB** và **Ứng dụng React Native**. |

---

### 4. Khung Tài liệu Nền tảng & Tài liệu Thuyết trình (100% Mô phỏng Wokwi)

#### I. Tài liệu Nền tảng Dự án (Báo cáo kỹ thuật / Hệ thống `/docs`)

Do triển khai **100% trên mô phỏng Wokwi** và chấm điểm theo 3 phân hệ rõ rệt (React Native 60%, Server/Broker 20%, ESP32 20%), tài liệu nền tảng bao quát 6 trụ cột đồng bộ:

1. **Tổng quan & Kiến trúc 3 tầng (`01-system-overview.md`):** Mục tiêu bài toán SmartHome, lý do chọn mô phỏng 100% Wokwi, sơ đồ kiến trúc Hybrid MQTT + REST API và ma trận công nghệ.
2. **Thiết kế Phần cứng Ảo & Firmware ESP32 (`02-hardware-wokwi.md`):** Bảng quy đổi 10 linh kiện kit BLK sang `type` chuẩn của Wokwi (`board-ssd1306`, `wokwi-dht22`, `wokwi-hc-sr04`, `wokwi-potentiometer`, `wokwi-slide-switch`, `wokwi-membrane-keypad`, `wokwi-relay-module`), bảng phân chân GPIO tránh xung đột **ADC2** & chân strapping, lộ trình 4 Lab và kiến trúc **FreeRTOS Dual-Core** kết nối `PubSubClient`.
3. **Thiết kế MQTT Broker & Cloud Backend (`03-broker-backend-api.md`):** Cấu hình Mosquitto (`mosquitto.conf`, TLS/WebSockets), **MQTT Topic Tree**, chính sách **QoS**, cờ **Retain**, **Last Will & Testament (LWT)**, bảng phân quyền **ACL**, lược đồ **ERD PostgreSQL (6 bảng)** và đặc tả **RESTful API / Swagger**.
4. **Hệ thống Cảnh báo Thời gian thực (`04-push-notification.md`):** Kiến trúc FCM/APNs qua **BullMQ/Redis**, vòng đời Device Token và xử lý 3 trạng thái trên **React Native** (`@react-native-firebase/messaging` + `@notifee/react-native`).
5. **Phân tích Thiết kế UML & Kiến trúc React Native (`05-uml-react-native-arch.md`):** Biểu đồ Use Case, Activity Diagram, Class Diagram, kiến trúc thư mục `src/` theo **Clean Architecture + MVVM**, quản lý kết nối lại MQTT và kiểm tra dữ liệu đầu vào.
6. **Kiểm thử Toàn diện & Bàn giao (`06-testing-handover.md`):** Kịch bản kiểm thử E2E (ESP32 Wokwi $\leftrightarrow$ Mosquitto Broker $\leftrightarrow$ React Native App), kiểm thử **QoS/Retain/ACL/đa client**, kiểm thử ngắt Wi-Fi/Broker và Checklist nghiệm thu 6 sản phẩm theo `phieu-cham.md`.

#### II. Cấu trúc Tài liệu Thuyết trình (12–15 Slides, 10–15 phút)

| Phần | Nội dung trọng tâm | Số Slide | Trọng tâm theo Phiếu chấm |
| :--- | :--- | :---: | :--- |
| **1. Mở đầu & Kiến trúc tổng thể** | Tên đề tài, mục tiêu SmartHome, sơ đồ kiến trúc 3 tầng Hybrid (Wokwi – Mosquitto/Node.js – React Native). | 2 | Dẫn nhập bài toán và mô hình tổng quan. |
| **2. Phần ESP32 (Bài lab 1 – 20%)** | Sơ đồ mạch Wokwi (`diagram.json`), quy hoạch GPIO/ADC1, cơ chế FreeRTOS Dual-Core & MQTT `PubSubClient`. | 3 | Chứng minh thiết kế phần cứng ảo chuẩn xác, không nghẽn I/O. |
| **3. Phần Server/Broker (Bài lab 2 – 20%)** | Kiến trúc Mosquitto Broker (Topic Tree, QoS, Retain, ACL, LWT), Backend Node.js/TS, PostgreSQL & BullMQ. | 3 | Chứng minh năng lực cấu hình Broker, bảo mật topic và log kiểm thử. |
| **4. Phần React Native App (Bài lab 3 – 60%)** | Thiết kế UI/UX, luồng Pub/Sub real-time, điều khiển thiết bị, Clean Architecture + MVVM, xử lý mất kết nối & Push 3 trạng thái. | 4 | **Trọng tâm chính (60% điểm)**: giao diện, real-time, điều khiển, xử lý lỗi. |
| **5. Live Demo & Kết luận** | Demo đa màn hình (**Wokwi + Broker Log + React Native App**), đánh giá kết quả đối chiếu phiếu chấm & hướng phát triển. | 2–3 | Bằng chứng trực quan toàn luồng End-to-End và QR/Link 6 sản phẩm nộp bài. |

#### Kịch bản Live Demo gợi ý (3 màn hình song song):
- **Màn hình 1 (Wokwi):** Hiển thị sơ đồ mạch ảo, màn hình OLED `board-ssd1306` và Serial Monitor.
- **Màn hình 2 (Server/Broker Terminal):** Hiển thị log `mosquitto` (`SUBSCRIBE`, `PUBLISH`, `QoS 1`, `ACL`) và Backend Rule Engine.
- **Màn hình 3 (React Native App trên Emulator/Thiết bị thật):** Hiển thị Dashboard chỉ số thực, công tắc Relay/Armed và thông báo Push.
- **3 kịch bản trình diễn nhanh:**
  1. *Giám sát & Retain:* Vặn biến trở PM2.5 / chỉnh DHT trên Wokwi $\rightarrow$ OLED & React Native cập nhật tức thì qua MQTT; tắt mở lại App vẫn nhận ngay trạng thái giữ lại (`retain: true`).
  2. *Điều khiển từ xa:* Gạt công tắc Relay trên React Native $\rightarrow$ Broker định tuyến topic `cmd/relay` $\rightarrow$ Đèn LED trên `wokwi-relay-module` bật sáng và phản hồi lại `state/relay`.
  3. *An ninh & Push Notification:* Bật chế độ Armed trên App, sau đó gạt công tắc cửa trên Wokwi (hoặc nhập sai PIN 3 lần trên Keypad) $\rightarrow$ Broker nhận `alerts` $\rightarrow$ React Native nhận Push Notification ngay cả khi App ở trạng thái Background/Killed.
