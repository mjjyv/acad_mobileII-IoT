# Tổng Quan Kiến Trúc Dự Án IoT

# User [1]

`````markdown
Nhận diện và phân tích tổng quan dự án.
`````

**Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT** (tên repository: `acad_mobileII-IoT`) là đồ án thuộc học phần **Lập** **trình** **Di** **động** **2**, được thiết kế theo mô hình **mô** **phỏng** **100%** **phần** **cứng** **trên** **Wokwi** kết hợp kiến trúc 3 tầng **Hybrid** **MQTT** **+** **REST** **API**. Dự án phân bổ trọng số đánh giá theo phiếu chấm gồm: **Ứng** **dụng** **di** **động** **React** **Native** **(60%)**, **Server** **&** **MQTT** **Broker** **(20%)** và **Thiết** **bị** **biên** **ESP32** **(20%)**.

## 1. Kiến trúc Tổng thể 3 Tầng & Công nghệ Lõi

Hệ thống sử dụng hai kênh truyền thông song song: **MQTT** cho luồng dữ liệu thời gian thực/điều khiển tức thì và **RESTful** **API** **+** **Push** **Gateway** cho truy vấn lịch sử, quản trị cấu hình và cảnh báo khi ứng dụng tắt.

| Tầng kiến trúc                                            | Thành phần & Vị trí                 | Công nghệ & Giao thức chính                                                                                                                               | Vai trò nghiệp vụ                                                                                                                                                        |
| --------------------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Tầng 1: Edge IoT**<br>*(Bài* *Lab* *1* *–* *20%)*       | `firmware/`<br>(Wokwi Simulator)    | ESP32 (`board-esp32-devkit-c-v4`), C/C++ Arduino, **FreeRTOS** **Dual-Core**, `PubSubClient`, `ArduinoJson`, Wi-Fi `Wokwi-GUEST`                          | Đọc 10 cụm linh kiện ngoại vi, tự động hóa cục bộ (Hysteresis), quét Keypad 3x4, hiển thị OLED và giao tiếp MQTT qua TCP `:1883`.                                        |
| **Tầng 2: Broker & Cloud**<br>*(Bài* *Lab* *2* *–* *20%)* | `server/` &<br>`docker-compose.yml` | **Eclipse Mosquitto v2** (TCP `:1883`, WS `:9001`), Node.js v20 + TypeScript, PostgreSQL 16 (ERD 6 bảng), Redis 7 + BullMQ, FCM/APNs                      | Định tuyến Pub/Sub (QoS 1, Retain, LWT, phân quyền ACL), lưu trữ chuỗi thời gian, chạy Rule Engine, xác thực PIN và đẩy Push Notification.                               |
| **Tầng 3: Mobile App**<br>*(Bài* *Lab* *3* *–* *60%)*     | `mobile/`                           | **React Native (TypeScript)**, Clean Architecture + MVVM, Zustand, Zod, MQTT over WebSockets, `@react-native-firebase/messaging`, `@notifee/react-native` | Giám sát chỉ số real-time, xem biểu đồ lịch sử, điều khiển Relay/An ninh, đổi mã PIN từ xa và nhận cảnh báo ở 3 trạng thái (*Foreground* */* *Background* */* *Killed*). |

## 2. Phân tích Chi tiết Từng Phân hệ

### Tầng Thiết bị Biên (`firmware/`)

- **Quy hoạch phần cứng chuẩn Wokwi (**`**diagram.json**`**):** Tích hợp đầy đủ 10 linh kiện từ bộ kit thực hành ESP32 BLK sang chuẩn Wokwi gồm: màn hình `board-ssd1306` (I2C `0x3C`), cảm biến `wokwi-dht22`, siêu âm `wokwi-hc-sr04`, 3 biến trở `wokwi-potentiometer` (giả lập PM2.5, độ ẩm đất, điện áp pin UPS), 2 công tắc gạt `wokwi-slide-switch` (cảm biến từ 2 cửa), bàn phím `wokwi-membrane-keypad` (nối 7 chân `R1..R4`, `C1..C3` và bỏ trống `C4` để chạy chuẩn 3x4) và `wokwi-relay-module` kèm LED tải.
- **Tối ưu phần cứng ESP32:** Toàn bộ 3 kênh Analog được đấu vào **ADC1** (`GPIO 32, 34, 35`) nhằm tránh xung đột với driver Wi-Fi chiếm dụng ADC2, đồng thời tránh các chân strapping khi khởi động.
- **Đa nhiệm FreeRTOS Dual-Core (**`**sketch.ino**`**):**
    - **Core 1 (**`**APP_CPU**`**):** Chạy 3 tác vụ thời gian thực gồm `TaskFastIO` (`50ms` — quét Keypad, kiểm tra mở 2 cửa trái phép, tự khóa lại Relay sau 5s), `TaskSensors` (`2000ms` — đọc cảm biến, tự động bật/tắt bơm tưới theo ngưỡng trễ `< 30%` / `>= 45%` khi không bị ghi đè thủ công, phát cảnh báo mất điện UPS `< 3.3V` hoặc bụi PM2.5 cao) và `TaskOLED` (`500ms` — hiển thị thông số và che dấu `*` khi nhập PIN).
    - **Core 0 (**`**PRO_CPU**`**):** Chạy `TaskCloudSync` xử lý kết nối Wi-Fi/MQTT bất đồng bộ (non-blocking reconnect), cấu hình **Last** **Will** **&** **Testament** **(**`**"offline"**`**)** và gửi **Birth** **message** **(**`**"online"**`**)** với cờ `Retain` vào topic `smarthome/ESP32_SH_01/status`.

### Tầng Broker & Backend (`server/` & `docs/03`, `04`)

- **Quy hoạch MQTT Topic Tree & Bảo mật:** Sử dụng tiền tố `smarthome/{deviceCode}/...` phân tách rõ luồng dữ liệu (`telemetry`, `alerts`, `status`, `state/relay`, `state/security`), luồng điều khiển (`cmd/relay`, `cmd/security`) và luồng xác thực tại chỗ (`keypad/request`, `keypad/response`). Broker tắt truy cập ẩn danh (`allow_anonymous false`) và cô lập quyền đọc/ghi qua file `acl` cho 3 nhóm tài khoản (`esp32_sh_01`, `homeowner_01`, `backend_service`).
- **Cơ sở dữ liệu & Xử lý bất đồng bộ:** Thiết kế 6 bảng PostgreSQL (`USERS`, `DEVICES`, `SENSOR_LOGS` đánh chỉ mục tổ hợp `(device_id, recorded_at DESC)`, `ACCESS_LOGS`, `AUTOMATION_RULES`, `USER_FCM_TOKENS`). Các cảnh báo khẩn cấp được đẩy qua hàng đợi **BullMQ/Redis** (hỗ trợ gom lô 500 token và retry exponential backoff) tới FCM/APNs.

### Tầng Ứng dụng Di động (`mobile/` & `docs/05`)

- **Kiến trúc & Độ ổn định:** Tổ chức theo **Clean** **Architecture** **+** **MVVM**, dùng `Zod` để kiểm tra tính hợp lệ của mọi gói JSON từ Broker (tránh crash ứng dụng) cũng như dữ liệu nhập liệu (mã PIN 4 chữ số `^\d{4}$`), kết hợp cơ chế tự động kết nối lại MQTT theo exponential backoff và đồng bộ trạng thái ngay lập tức qua thông điệp `Retain`.

## 3. Đánh giá Hiện trạng Triển khai của Repository

Qua rà soát toàn bộ cây thư mục hiện tại, dự án đang ở **Giai** **đoạn** **1** **(Hoàn** **tất** **thiết** **kế** **&** **Firmware,** **đang** **chuẩn** **bị** **dựng** **Server** **và** **Mobile)**:

- **Đã hoàn thiện đầy đủ:**
    - **Hệ thống tài liệu kỹ thuật (**`**/docs**`**):** Gồm 7 tệp (`00-INDEX.md` đến `06-testing-handover.md`) trình bày đầy đủ sơ đồ kiến trúc, Mermaid UML, ERD, kịch bản kiểm thử E2E (`TC-01` đến `TC-08`) và ánh xạ trực tiếp từng tiêu chí trên phiếu chấm (`phieu-cham.md`).
    - **Mã nguồn Firmware (**`**/firmware**`**):** Đã có sẵn `sketch.ino` hoàn chỉnh (hơn 400 dòng code FreeRTOS + MQTT), `diagram.json` khớp 100% sơ đồ đấu nối và `libraries.txt` sẵn sàng chạy trên Wokwi.
    - **Cấu hình Orchestration:** Đã có `docker-compose.yml` định nghĩa 4 container (`mosquitto`, `postgres`, `redis`, `backend`) và `.gitignore` chuẩn hóa.
- **Chưa có mã nguồn thực thi (Cần triển khai tiếp):**
    - **Thư mục** `**server/**`**:** Mới chỉ tạo cấu trúc thư mục rỗng (`mosquitto/config`, `data`, `log` chứa `.gitkeep`). Chưa có tệp cấu hình `mosquitto.conf`, `acl`, `Dockerfile` và mã nguồn Node.js/Prisma.
    - **Thư mục** `**mobile/**`**:** Mới chỉ chứa tệp `.gitkeep`, chưa khởi tạo dự án React Native TypeScript.
    - **Thông tin bàn giao:** Bảng 06 liên kết công khai trong `README.md` và `/docs` vẫn đang để dạng placeholder chờ điền URL thực tế sau khi hoàn thiện.

Bạn muốn tiếp tục triển khai phần mã nguồn nào trước — cấu hình **Mosquitto** **Broker** **&** **Backend** **Node.js** **(**`**server/**`**)** hay khởi tạo khung ứng dụng **React** **Native** **(**`**mobile/**`**)**?

---

# User [2]

`````markdown
Tôi triển khai dự án theo Hướng 1: Đám mây Miễn phí Toàn phần. Hệ thống tài liệu (/docs,  /references) có cần cập nhật không?
`````

**Có, bạn cần cập nhật hệ thống tài liệu trong** `**/docs**` (kèm chỉnh sửa nhỏ ở `firmware/sketch.ino` để bật bảo mật TLS), trong khi **thư** **mục** `**/references**` **giữ** **nguyên** **không** **sửa** **đổi**.

### 1. Phân định phạm vi cập nhật (`/references` vs `/docs`)

- **Thư mục** `**/references**` **(Giữ nguyên):** Đây là kho lưu trữ tài liệu gốc ban đầu, phiếu chấm điểm (`phieu-cham.md`) và đặc tả nền tảng Wokwi (`WOKWI...SPEC.md`) đóng vai trò là hồ sơ tham chiếu cố định của dự án.
- **Thư mục** `**/docs**` **(Cần cập nhật):** Bộ tài liệu kỹ thuật hiện tại đang viết theo kịch bản tự dựng **Mosquitto** **Broker** **qua** **Docker** (cổng không mã hóa `1883`/`9001`, cấu hình bằng file `mosquitto.conf` và `acl`). Khi chuyển sang **Hướng** **1** **(HiveMQ** **Cloud** **+** **Render** **+** **Neon/Supabase** **+** **Upstash)**, các thông số cổng mạng, bảo mật TLS và cách thức chứng minh tiêu chí Phần Server (20%) sẽ thay đổi.

### 2. Chi tiết 4 nội dung cần cập nhật trong `/docs`

| Nhóm thay đổi                           | Tệp cần sửa                                                                                                      | Nội dung hiện tại (Docker Mosquitto)                                             | Nội dung cập nhật (Hướng 1: Cloud Miễn phí)                                                                                                                                                                                                               |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Kiến trúc & Tech Stack**           | `01-system-overview.md`<br>`README.md`                                                                           | Mô tả 1 cụm Docker Compose chứa Mosquitto, Node.js, PostgreSQL, Redis.           | Cập nhật sơ đồ Mermaid & bảng công nghệ sang mô hình Cloud phân tán: **HiveMQ** **Cloud** (Broker) + **Render** (Node.js API/Worker) + **Neon/Supabase** (PostgreSQL) + **Upstash** (Redis).                                                              |
| **2. Cổng kết nối & Mã hóa TLS**        | `01-system-overview.md`<br>`02-hardware-wokwi.md`<br>`03-broker-backend-api.md`<br>`05-uml-react-native-arch.md` | Dùng cổng không mã hóa TCP `:1883` (ESP32) và WebSockets `:9001` (React Native). | **HiveMQ Cloud Serverless bắt buộc dùng TLS:** đổi sang cổng `**8883**` **(MQTTS)** cho ESP32/Backend và cổng `**8884**` **(WSS)** cho React Native. Ghi chú ESP32 (`sketch.ino`) dùng `WiFiClientSecure` thay cho `WiFiClient`.                          |
| **3. Cấu hình Broker & Phân quyền ACL** | `03-broker-backend-api.md`                                                                                       | Trích dẫn mã cấu hình tệp `mosquitto.conf`, `pwfile` và tệp `acl` cục bộ.        | Thay bằng hướng dẫn & bảng cấu hình trên **HiveMQ** **Cloud** **Console** (*Access* *Management*): tạo 3 user (`esp32_sh_01`, `homeowner_01`, `backend_service`) và gán quyền *Publish/Subscribe* theo từng Topic Pattern.                                |
| **4. Minh chứng & Kiểm thử E2E**        | `00-INDEX.md`<br>`06-testing-handover.md`                                                                        | Minh chứng tiêu chí B1–B4 bằng file `mosquitto.conf` và log container.           | Bổ sung minh chứng bằng **ảnh** **chụp** **cấu** **hình** **Cluster** **&** **ACL** **trên** **HiveMQ** **Cloud**, URL Swagger trên Render và lưu ý dùng ping định kỳ (như UptimeRobot) để giữ Render Free không bị ngủ đông (*spin-down*) khi chạy demo. |

### 3. Lưu ý nhỏ khi thao tác trên HiveMQ Platform

Qua ghi chú giao diện HiveMQ Platform bạn vừa đính kèm (`fc_hivemq.md`), ở bước chọn triển khai đang hiển thị hướng dẫn **Self-managed** **Docker** (yêu cầu chạy lệnh `docker run` và nhập `HIVEMQ_LICENSE_KEY`). Để đi đúng **Hướng** **1**, bạn quay lại tab **Explore** (hoặc **Connect**), bấm `**Get a HiveMQ Broker**` và chọn gói **HiveMQ** **Cloud** **Serverless** **(**`**Free**`**)** để hệ thống cấp sẵn tên miền dạng `*.s1.eu.hivemq.cloud` cùng cổng `8883`/`8884` mà không cần chạy Docker.

Nếu bạn muốn, tôi có thể cập nhật trực tiếp nội dung các tệp trong `/docs` (và bổ sung `WiFiClientSecure` cho `firmware/sketch.ino`) ngay bây giờ để đồng bộ 100% theo Hướng 1.

---

# User [3]

`````markdown
Viết tài liệu hướng dẫn agent cập nhật hệ thống tài liệu.
`````

`````markdown
# HƯỚNG DẪN AI AGENT: CẬP NHẬT HỆ THỐNG TÀI LIỆU SANG HƯỚNG 1 (CLOUD MIỄN PHÍ TOÀN PHẦN)

## 1. Bối cảnh & Mục tiêu Chuyển đổi (Single Source of Truth)

Cập nhật toàn bộ hệ thống tài liệu kỹ thuật của dự án **SmartHome IoT** (`acad_mobileII-IoT`) từ mô hình triển khai tự dựng **Mosquitto Broker qua Docker** (cổng không mã hóa `1883`/`9001`, tệp cấu hình `mosquitto.conf` & `acl`) sang **Hướng 1: Đám mây Miễn phí Toàn phần (Fully Managed Free Cloud)**[cite: 1, 2].

### Bộ Tham số Kỹ thuật Chuẩn Sau Chuyển đổi
* **Tầng 1 – Thiết bị biên (20%):** Mô phỏng 100% trên **Wokwi Web** (`board-esp32-devkit-c-v4`), Wi-Fi `Wokwi-GUEST`, kết nối **MQTTS (TLS) cổng `8883`** qua `WiFiClientSecure` + `PubSubClient`[cite: 1, 2].
* **Tầng 2 – MQTT Broker (20%):** **HiveMQ Cloud Serverless (Free)** — tên miền dạng `*.s1.eu.hivemq.cloud`, bắt buộc mã hóa TLS trên cổng **`8883` (MQTTS)** và **`8884` (WebSockets Secure – WSS)**, quản lý xác thực và phân quyền Topic qua giao diện **Access Management** trên HiveMQ Cloud Console[cite: 2, 3].
* **Tầng 2 – Cloud Backend & Lưu trữ:**
  * Máy chủ API Node.js/TypeScript + BullMQ Worker deploy trên **Render** (giao thức HTTPS REST API; lưu ý cơ chế *spin-down* sau 15 phút không hoạt động trên gói Free)[cite: 2].
  * Cơ sở dữ liệu PostgreSQL trên **Neon.tech** hoặc **Supabase** (`DATABASE_URL` có `?sslmode=require`)[cite: 2].
  * Bộ nhớ đệm & hàng đợi Redis trên **Upstash** (`REDIS_URL` dùng giao thức bảo mật `rediss://`)[cite: 2].
* **Tầng 3 – Push & Ứng dụng Di động (60%):** **Firebase Cloud Messaging (FCM v1)** + **React Native (TypeScript)** kết nối tới HiveMQ Cloud qua **WSS cổng `8884`**[cite: 1, 2].

---

## 2. Phạm vi Tác động & Nguyên tắc Ràng buộc (Guardrails)

1. **Bất biến (KHÔNG ĐƯỢC SỬA):**
   * Tuyệt đối không chỉnh sửa, xóa hoặc đổi tên bất kỳ tệp nào bên trong thư mục `/references` (`phieu-cham.md`, `WOKWI...SPEC.md`, `GUIDE.md`, `OVERVIEW.md`, `plan.md`, `TECHNICAL.md`, `new-esp32-project/`)[cite: 1].
   * Giữ nguyên cấu trúc 9 nhánh MQTT Topic chuẩn (`smarthome/{deviceCode}/status`, `telemetry`, `alerts`, `state/relay`, `state/security`, `cmd/relay`, `cmd/security`, `keypad/request`, `keypad/response`), cấu trúc JSON Payload và lược đồ ERD 6 bảng PostgreSQL[cite: 1].
2. **Bảo mật thông tin (Secret Sanitization):**
   * Không ghi thông tin đăng nhập thật vào tài liệu. Dùng giá trị giả lập chuẩn: `your-cluster.s1.eu.hivemq.cloud`, `esp32_sh_01`, `homeowner_01`, `backend_service`, `https://smarthome-api.onrender.com`[cite: 1].
3. **Tính toàn vẹn liên kết & Sơ đồ:**
   * Giữ nguyên thanh điều hướng đầu/cuối trang giữa các tệp trong `/docs` (`[← Chương trước] | [Mục lục] | [Chương tiếp theo →]`)[cite: 1].
   * Kiểm tra cú pháp mọi khối ````mermaid` sau khi chỉnh sửa cổng và tên dịch vụ[cite: 1].

---

## 3. Ma trận Cập nhật Chi tiết Từng Tệp (File-by-File Execution Plan)

Thực hiện cập nhật tuần tự 8 tệp dưới đây:

| STT | Tệp mục tiêu | Mục cần sửa | Nội dung cần thay thế / bổ sung |
| :---: | :--- | :--- | :--- |
| **1** | `README.md` | Bảng 06 sản phẩm, Sơ đồ Mermaid, Cây thư mục | • Sửa sơ đồ kiến trúc: đổi `Mosquitto MQTT Broker (TCP :1883 / WS :9001)` thành `HiveMQ Cloud Serverless (MQTTS :8883 / WSS :8884)`[cite: 1, 2].<br>• Bổ sung tên nền tảng Cloud cho Backend (`Render + Neon PostgreSQL + Upstash Redis`)[cite: 1, 2].<br>• Cập nhật ghi chú thư mục `server/`: chứa mã nguồn Node.js/TS Backend & kịch bản kiểm thử ACL/Pub-Sub (không dùng Mosquitto Docker cục bộ làm hạ tầng chính)[cite: 1, 2]. |
| **2** | `docs/00-INDEX.md` | Mục 2, Mục 3 (`B1–B6`), Mục 4 | • Cập nhật mô tả `03-broker-backend-api.md` từ `Mosquitto Broker` sang `HiveMQ Cloud Serverless & Cloud Backend`[cite: 1, 2].<br>• Sửa cột *Thiết kế & Minh chứng* của tiêu chí **B1, B3, B4**: thay `mosquitto.conf, pwfile, acl` bằng **HiveMQ Cloud Cluster (TLS 8883/8884), Access Management (Credentials & Topic Permissions)** và log/ảnh chụp kiểm thử trên HiveMQ Web Client / MQTTX[cite: 1, 2].<br>• Thêm dòng phiên bản `v2.1` vào bảng *Kiểm soát Phiên bản Tài liệu* ghi nhận việc chuyển đổi sang Hướng 1[cite: 1, 2]. |
| **3** | `docs/01-system-overview.md` | Mục 1.1, Mục 1.2 (Mermaid), Mục 1.3 (Tech Stack) | • Thay `Mosquitto MQTT Broker` bằng `HiveMQ Cloud Serverless (Managed Broker)`[cite: 1, 2].<br>• Cập nhật sơ đồ kiến trúc 3 tầng: luồng ESP32 $\leftrightarrow$ Broker dùng `MQTTS over TLS (:8883)`; luồng React Native $\leftrightarrow$ Broker dùng `MQTT over WSS (:8884)`; tách riêng khối `Render (Node.js API)`, `Neon/Supabase (PostgreSQL)` và `Upstash (Redis)`[cite: 1, 2].<br>• Cập nhật bảng Tech Stack khớp 100% với bộ công nghệ Hướng 1[cite: 1, 2]. |
| **4** | `docs/02-hardware-wokwi.md` | Mục 2.4 (`sketch.ino` snippet) | • Đổi `const int MQTT_PORT = 1883;` thành `8883` và `MQTT_BROKER` thành `"your-cluster.s1.eu.hivemq.cloud"`[cite: 1, 2].<br>• Thay `#include <WiFiClient.h>` / `WiFiClient espClient;` bằng `#include <WiFiClientSecure.h>` / `WiFiClientSecure espClient;` kèm gọi `espClient.setInsecure();` (hoặc nạp Root CA của HiveMQ) trong `TaskCloudSync` trước khi gọi `mqtt.connect()`[cite: 1, 2].<br>• Bổ sung hộp cảnh báo `> [!NOTE]` giải thích lý do dùng `WiFiClientSecure` cho cổng TLS `8883` của HiveMQ Cloud[cite: 1, 2]. |
| **5** | `docs/03-broker-backend-api.md` | Toàn bộ Mục 3.1 & Mục 3.2.B | • **Mục 3.1:** Viết lại kiến trúc tầng Server theo mô hình Cloud phân tán (**HiveMQ Cloud Serverless** + **Render Web Service** + **Neon PostgreSQL** + **Upstash Redis**)[cite: 1, 2].<br>• **Mục 3.2.B:** Xóa bỏ 2 khối cấu hình tệp `mosquitto.conf` và `acl`. Thay bằng bảng hướng dẫn cấu hình **Access Management trên HiveMQ Cloud Console** cho 3 tài khoản (`esp32_sh_01`, `homeowner_01`, `backend_service`) với cột: *Username*, *Permission (Publish / Subscribe / Both)*, và *Topic Filter*[cite: 1, 2].<br>• Bổ sung lưu ý cấu hình chuỗi kết nối SSL (`mqtts://...:8883`, `rediss://...`, `?sslmode=require`) cho Backend trên Render[cite: 2]. |
| **6** | `docs/04-push-notification.md` | Mục 4.1 (Sơ đồ Mermaid & Ghi chú hạ tầng) | • Cập nhật nhãn khối Server thành `Backend Service (Render + Upstash Redis/BullMQ)`[cite: 1, 2].<br>• Bổ sung lưu ý vận hành gói Free của Render: cần cấu hình dịch vụ ping định kỳ (ví dụ Cron-job / UptimeRobot gọi `GET /health` mỗi 10 phút) để tránh server bị ngủ đông (*spin-down*) làm gián đoạn MQTT Subscriber và Push Worker[cite: 2]. |
| **7** | `docs/05-uml-react-native-arch.md` | Mục 5.4 (`src/core/config` & Yêu cầu thực thi) | • Cập nhật cấu hình kết nối Broker trong `src/core/config/`: sử dụng giao thức **`wss://`** (WebSockets Secure) trên cổng **`8884`** (thay cho `ws://...:9001`)[cite: 1, 2].<br>• Ghi chú cấu hình TLS cho thư viện MQTT trên React Native để kết nối ổn định tới HiveMQ Cloud[cite: 1, 2]. |
| **8** | `docs/06-testing-handover.md` | Mục 6.1 (`TC-05`, `TC-08`), Mục 6.3 (Checklist) | • **TC-05 (Bảo mật & ACL):** Sửa thao tác kiểm thử thành dùng tài khoản `homeowner_01` trên MQTTX/Web Client thử publish vào `smarthome/ESP32_SH_01/telemetry` hoặc kết nối không mật khẩu $\rightarrow$ HiveMQ Cloud từ chối theo quy tắc Access Management[cite: 1, 2].<br>• **TC-08 (Reconnect):** Sửa thao tác giả lập mất mạng thành ngắt Wi-Fi/4G trên thiết bị chạy React Native (thay vì tắt container Mosquitto cục bộ)[cite: 1, 2].<br>• **Mục 6.3:** Cập nhật Checklist nghiệm thu mục Server/Broker yêu cầu đính kèm ảnh chụp cấu hình Credentials/Permissions trên HiveMQ Cloud và URL Render Swagger đang hoạt động[cite: 1, 2]. |

---

## 4. Đồng bộ Mã nguồn & Biến Môi trường Liên quan (Tùy chọn thực thi kèm)

Nếu Agent được phép cập nhật đồng bộ cả các tệp cấu hình ngoài `/docs`, thực hiện thêm 3 chỉnh sửa sau để đảm bảo **Code-Doc Parity 100%**[cite: 1]:
1. **`firmware/sketch.ino`:** Cập nhật `MQTT_PORT = 8883` và chuyển `WiFiClient espClient` sang `WiFiClientSecure espClient` (gọi `espClient.setInsecure();` trước khi kết nối TLS)[cite: 1, 2].
2. **`server/.env.example` & `.env.example`:** Cập nhật mẫu `MQTT_BROKER_URL=mqtts://your-cluster.s1.eu.hivemq.cloud:8883`, `DATABASE_URL=postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require`, `REDIS_URL=rediss://default:pass@xxx.upstash.io:6379`[cite: 1, 2].
3. **`docker-compose.yml`:** Thêm chú thích ở đầu tệp ghi rõ tệp này chỉ dùng khi chạy kiểm thử cục bộ (Hướng 2/3), còn môi trường triển khai chính thức sử dụng dịch vụ Cloud miễn phí (Hướng 1)[cite: 1, 2].

---

## 5. Checklist Tự Kiểm tra (Post-Update Verification)

Trước khi kết thúc tác vụ, Agent phải chạy rà soát toàn bộ `/docs` và `README.md` theo 4 tiêu chí sau:
- [ ] **Không còn tham chiếu cũ:** Tìm kiếm chuỗi `9001`, `1883`, `mosquitto.conf`, `pwfile` trong `/docs` và `README.md` — đảm bảo không còn sót cấu hình Mosquitto cục bộ nào chưa được chuyển sang HiveMQ Cloud (`8883`/`8884`)[cite: 1, 2].
- [ ] **Bảo toàn `/references`:** Xác nhận `git status` không có bất kỳ thay đổi nào trong thư mục `references/`[cite: 1].
- [ ] **Khớp Phiếu chấm:** Toàn bộ các tiêu chí `A1–A7`, `B1–B6`, `C1–C6` trong `docs/00-INDEX.md` vẫn giữ nguyên trọng số (`60% - 20% - 20%`) và có minh chứng phù hợp với hạ tầng Cloud[cite: 1, 2].
- [ ] **Sơ đồ Mermaid hợp lệ:** Tất cả biểu đồ kiến trúc, tuần tự và lớp trong `01`, `03`, `04`, `05` hiển thị đúng giao thức `MQTTS :8883` và `WSS :8884`[cite: 1, 2].
`````

---

# User [4]

`````markdown
Hướng dẫn cài công cụ cần thiết cho dự án - debian xfce, hướng dẫn cấu hình HiveMQ Cloud:
 
for cmd in git docker node npm python3 java adb; do
  if command -v "$cmd" >/dev/null 2>&1; then
    printf "[CÓ]    %-10s -> %s\n" "$cmd" "$($cmd --version 2>&1 | head -n 1)"
  else
    printf "[THIẾU] %-10s\n" "$cmd"
  fi
done
[CÓ]    git        -> git version 2.47.3
[THIẾU] docker
[CÓ]    node       -> v22.23.4
[CÓ]    npm        -> 10.9.9
[CÓ]    python3    -> Python 3.13.5
[THIẾU] java
[THIẾU] adb
 
dpkg -l | grep -E "mosquitto|postgresql|redis|openssl|curl"
ii  curl                                  8.14.1-2+deb13u7                         amd64        command line tool for transferring data with URL syntax
ii  libcurl3t64-gnutls:amd64              8.14.1-2+deb13u7                         amd64        easy-to-use client-side URL transfer library (GnuTLS flavour)
ii  libcurl4t64:amd64                     8.14.1-2+deb13u7                         amd64        easy-to-use client-side URL transfer library (OpenSSL flavour)
ii  openssl                               3.5.7-1~deb13u3                          amd64        Secure Sockets Layer toolkit - cryptographic utility
ii  openssl-provider-legacy               3.5.7-1~deb13u3                          amd64        Secure Sockets Layer toolkit - cryptographic utility
ii  perl-openssl-defaults:amd64           7+b2                                     amd64        version compatibility baseline for Perl OpenSSL packages
ii  python3-openssl                       25.0.0-1+deb13u1                         all          Python 3 wrapper around the OpenSSL library
`````

Với **Hướng** **1** **(Đám** **mây** **Miễn** **phí** **Toàn** **phần)**, máy Debian 13 (Trixie) của bạn đã có sẵn `git`, `node v22`, `npm`, `curl` và `openssl` nên **không** **cần** **cài** **Docker,** **PostgreSQL** **hay** **Redis** **cục** **bộ**. Bạn chỉ cần bổ sung công cụ kiểm thử MQTT từ dòng lệnh và môi trường chạy ứng dụng React Native.

### Phần 1: Cài đặt công cụ cần thiết trên Debian 13 (Xfce)

#### 1. Cài công cụ dòng lệnh MQTT (`mosquitto-clients`) để test HiveMQ Cloud

Gói này chỉ cài hai lệnh nhẹ là `mosquitto_pub` và `mosquitto_sub` (không chạy dịch vụ Broker nền) để bạn kiểm thử phân quyền ACL và QoS trực tiếp từ terminal:

1. Mở `xfce4-terminal`, cập nhật danh sách gói và cài `mosquitto-clients`:

```bash
sudo apt update && sudo apt install -y mosquitto-clients
```

2. **Kiểm tra thành công:** Chạy lệnh sau, nếu in ra dòng trợ giúp phiên bản `mosquitto_sub version 2.0.x` là hoàn tất:

```bash
mosquitto_sub --help | head -n 2
```

#### 2. Chuẩn bị môi trường chạy React Native (`mobile/`)

Tùy theo cách bạn chọn chạy app React Native ở Bài Lab 3, chọn **1** **trong** **2** **phương** **án** sau:

- **Phương án A — Dùng Expo + Ứng dụng Expo Go trên điện thoại thật (Nhẹ nhất, khuyên dùng):**
    - Không cần cài `java`, `adb` hay Android Studio. `node v22` và `npm` hiện tại trên máy đã đủ để chạy `npx create-expo-app` và quét mã QR bằng điện thoại.
    - **Kiểm tra:** Chạy `npx --version` trả về `10.9.9` là sẵn sàng.
- **Phương án B — Build file** `**.apk**` **cục bộ hoặc dùng máy ảo / USB Debugging (**`**adb**`**):**
    1. Cài OpenJDK 17 (chuẩn tương thích của Gradle/React Native) và công cụ `adb`:

```bash
sudo apt install -y openjdk-17-jdk adb
```

    2. Khai báo biến môi trường `JAVA_HOME` vào `~/.bashrc`:

```bash
echo 'export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64' >> ~/.bashrc
source ~/.bashrc
```

    3. **Kiểm tra thành công:** Chạy `java -version` (hiển thị `openjdk version "17..."`) và `adb version` (hiển thị `Android Debug Bridge version...`). *(Lưu* *ý:* *nếu* *build* *Gradle* *cục* *bộ,* *bạn* *sẽ* *cần* *tải* *thêm* *gói* *Android* *SDK* *Command-line* *Tools* *đặt* *vào* `*~/Android/Sdk*`*)*.

### Phần 2: Hướng dẫn cấu hình HiveMQ Cloud Serverless (Free)

#### Bước 1: Khởi tạo Cluster miễn phí

1. Truy cập `console.hivemq.cloud` (hoặc từ trang **Explore** của HiveMQ Platform, bấm **Get** **a** **HiveMQ** **Broker** thay vì chọn mục Docker).
2. Chọn gói **Serverless** **—** **Free** (miễn phí vĩnh viễn, không cần thẻ tín dụng), chọn khu vực gần Việt Nam nhất (ví dụ **Singapore** hoặc **Tokyo** nếu khả dụng, hoặc mặc định AWS/GCP) và bấm **Create** **Cluster**.
3. **Kiểm tra thành công:** Chờ khoảng 30 giây đến khi trạng thái Cluster chuyển sang `**Running**` (chấm xanh).

#### Bước 2: Lấy thông tin địa chỉ Broker (Cluster URL & Ports)

1. Nhấn vào tên Cluster vừa tạo, mở tab **Overview**.
2. Sao chép và lưu lại 3 thông số trong mục **Connection** **Details**:
    - **Cluster URL (Host):** dạng `xxxxxxxxxx.s1.eu.hivemq.cloud` (dùng điền vào `MQTT_BROKER` trong `sketch.ino` và `.env`).
    - **Port (TLS / MQTTS):** `**8883**` (dùng cho ESP32 Wokwi và Backend Node.js).
    - **WebSocket Port (WSS):** `**8884**` (dùng cho ứng dụng React Native).

#### Bước 3: Tạo 3 tài khoản & Phân quyền Topic (Access Management)

Để đáp ứng tiêu chí **Bảo** **mật** **và** **phân** **quyền** **Broker** **(**`**B3**` **–** **0,4đ)** trên phiếu chấm, hãy tạo đủ 3 tài khoản tách biệt quyền đọc/ghi:

1. Chuyển sang tab **Access** **Management** trong Cluster.
2. Bấm **Add** **Credentials** để tạo lần lượt 3 cặp tài khoản/mật khẩu (lưu mật khẩu vào tệp ghi chú cục bộ để nạp vào code):
    - `esp32_sh_01` (dành cho thiết bị ESP32 trên Wokwi)
    - `homeowner_01` (dành cho ứng dụng React Native)
    - `backend_service` (dành cho máy chủ Node.js trên Render)
3. *(Nếu* *gói* *tài* *khoản* *hỗ* *trợ* *tab* ***Permissions*** ***/*** ***Topic*** ***Rules****)* Gán quyền chi tiết cho từng tài khoản theo đúng quy hoạch hệ thống:
    - `**esp32_sh_01**`**:**
        - *Publish:* `smarthome/ESP32_SH_01/status`, `smarthome/ESP32_SH_01/telemetry`, `smarthome/ESP32_SH_01/alerts`, `smarthome/ESP32_SH_01/state/#`, `smarthome/ESP32_SH_01/keypad/request`
        - *Subscribe:* `smarthome/ESP32_SH_01/cmd/#`, `smarthome/ESP32_SH_01/keypad/response`
    - `**homeowner_01**`**:**
        - *Subscribe:* `smarthome/ESP32_SH_01/status`, `smarthome/ESP32_SH_01/telemetry`, `smarthome/ESP32_SH_01/alerts`, `smarthome/ESP32_SH_01/state/#`
        - *Publish:* `smarthome/ESP32_SH_01/cmd/#`
    - `**backend_service**`**:** *Publish* *&* *Subscribe* trên `smarthome/#`.

#### Bước 4: Kiểm thử kết nối TLS từ máy Debian

Chạy thử luồng Pub/Sub mã hóa TLS cổng `8883` ngay trên terminal Debian (thay `<CLUSTER_URL>` và mật khẩu bằng thông tin thật của bạn):

1. Mở **Terminal** **1** để lắng nghe (Subscribe) bằng tài khoản `homeowner_01`:

```bash
mosquitto_sub -h <CLUSTER_URL> -p 8883 \
  --capath /etc/ssl/certs \
  -u homeowner_01 -P '<MAT_KHAU_HOMEOWNER>' \
  -t 'smarthome/ESP32_SH_01/#' -v
```

2. Mở **Terminal** **2** để gửi thử (Publish) bằng tài khoản `esp32_sh_01`:

```bash
mosquitto_pub -h <CLUSTER_URL> -p 8883 \
  --capath /etc/ssl/certs \
  -u esp32_sh_01 -P '<MAT_KHAU_ESP32>' \
  -t 'smarthome/ESP32_SH_01/status' -m 'online' -q 1 -r
```

3. **Kiểm tra thành công:** Terminal 1 hiển thị ngay dòng `smarthome/ESP32_SH_01/status online`. Nếu tắt Terminal 1 rồi chạy lại lệnh `mosquitto_sub`, dòng này vẫn hiện ra ngay lập tức chứng tỏ cờ **Retain** **(**`**-r**`**)** và **TLS** `**8883**` trên HiveMQ Cloud đã hoạt động chính xác.
