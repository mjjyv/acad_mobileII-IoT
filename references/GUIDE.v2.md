# HƯỚNG DẪN TOÀN DIỆN CHO AI AGENT — VERSION 2 (`GUIDE.v2.md`)

> **Trạng thái phiên bản:** `v2.0` (Thay thế bản định hướng cục bộ trong [GUIDE.md](./GUIDE.md); giữ nguyên `GUIDE.md` làm hồ sơ lịch sử).  
> **Hạ tầng chuẩn:** **Hướng 1 — Đám mây Miễn phí Toàn phần** (*EMQX Cloud Serverless + Render + Neon/Supabase + Upstash + Firebase FCM + Wokwi Web + React Native*).  
> **Chuẩn nghiệm thu bất biến:** [phieu-cham.md](./phieu-cham.md) (*React Native 60% – Server/Broker 20% – ESP32 20%*).

---

## I. Hệ điều hành Tri thức & Nguyên tắc Vận hành Agent

Để dự án có **khả năng tồn tại lâu dài (Long-term Maintainability)** qua nhiều phiên làm việc của các AI Agent khác nhau, hệ thống mã nguồn và tài liệu được phân tách thành **3 tầng tri thức** rõ ràng:

```plaintext
acad_mobileII-IoT/
├── AGENTS.md                          # Tầng 1: Luật hiến định tự động nạp mỗi phiên (Always-on Rules)
├── .agents/
│   ├── memory/                        # Tầng 1: Trí nhớ dài hạn & Lưu vết vận hành của Agent
│   │   ├── PROJECT_CORE.md            # Nhận thức cốt lõi sống động (kiến trúc, hợp đồng, trạng thái)
│   │   ├── PROMPT_TRACE.md            # Nhật ký vết Prompt đã chuẩn hóa (Raw -> Formatted -> Outcome)
│   │   └── PHASE_RETROSPECTIVE.md     # Hồi cứu theo Phase: luồng hiệu quả, trích dẫn dòng, giải pháp khó
│   └── skills/                        # Tầng 1: Quy trình kỹ năng chuyên biệt theo ngữ cảnh
│       ├── prompt-architect/SKILL.md  # Bộ lọc Format & Chống suy giảm chất lượng Prompt
│       └── phase-release-git/SKILL.md # Quy trình nghiệm thu, quét secret & Push GitHub
│
├── README.md                          # Tầng 2: Trang chủ dự án & Bảng 06 Link bàn giao (phieu-cham.md)
├── docs/                              # Tầng 2: TÀI LIỆU KỸ THUẬT CHÍNH THỨC (Single Source of Truth)
│   ├── 00-INDEX.md                    # Mục lục tổng thể, Ma trận Phiếu chấm (A1–C6) & Version Control
│   ├── 01-system-overview.md          # Chương 1: Phạm vi Wokwi, Kiến trúc 3 tầng Hybrid (MQTTS/WSS/REST)
│   ├── 02-hardware-wokwi.md           # Chương 2: Ánh xạ chuẩn Wokwi, Pinout ADC1/GPIO, WiFiClientSecure
│   ├── 03-broker-backend-api.md       # Chương 3: EMQX Cloud (Topics, QoS, Retain, LWT, Auth/ACL), ERD & REST
│   ├── 04-push-notification.md        # Chương 4: FCM/APNs, Upstash BullMQ/Redis & 3 trạng thái React Native
│   ├── 05-uml-react-native-arch.md    # Chương 5: UML (Use Case, Activity, Class) & React Native Clean Arch
│   └── 06-testing-handover.md         # Chương 6: 08 kịch bản Test E2E & Checklist nghiệm thu 06 sản phẩm
│
├── firmware/                          # Bài Lab 1 (20%): sketch.ino (TLS 8883), diagram.json, libraries.txt
├── server/                            # Bài Lab 2 (20%): Node.js/TS Backend (Render), Prisma (Neon), BullMQ (Upstash)
├── mobile/                            # Bài Lab 3 (60%): React Native (TypeScript, Clean Arch + MVVM, WSS 8084)
├── docker-compose.yml                 # Dự phòng chạy cục bộ (Hướng 2/3) — KHÔNG dùng cho triển khai chính Hướng 1
└── references/                        # Tầng 3: Kho tài liệu tham khảo gốc & Lịch sử (ĐÓNG BĂNG / LƯU TRỮ)
    ├── specs/                         # (Mới) Đặc tả nền tảng bên ngoài (Datasheet, HiveMQ, Expo...)
    ├── updates/                       # (Mới) Bản ghi/đề xuất nâng cấp theo ngày (YYYY-MM-DD-slug.md)
    └── templates/                     # (Mới) Mã nguồn/dự án mẫu tham khảo
```

### 1. Quy chuẩn Tự động Cất giữ Tài liệu Tham khảo & Phân tầng Tài liệu
- **Tập trung vào Tài liệu Chính thức (`docs/`):** Mọi quyết định lập trình, pinout, MQTT Topic, Payload, API Schema và luồng Push Notification **BẮT BUỘC** lấy từ `docs/` và `.agents/memory/PROJECT_CORE.md`.
- **Tự động cất Tài liệu Tham khảo vào đúng chỗ:**
  - Khi người dùng gửi tài liệu đặc tả bên ngoài (datasheet cảm biến, tài liệu Wokwi, SDK React Native, HiveMQ...) $\rightarrow$ Cất vào `references/specs/<ten-tai-lieu>.md` và tóm tắt phần cốt lõi vào `docs/` (nếu ảnh hưởng kiến trúc).
  - Khi có ghi chú trao đổi hoặc bản nâng cấp mới $\rightarrow$ Cất vào `references/updates/<YYYY-MM-DD>-<chu-de>.md`; tuyệt đối **không** sửa, xóa hay ghi đè các tệp tham khảo lịch sử đã đóng băng trong `references/` (`GUIDE.md`, `OVERVIEW.md`, `TECHNICAL.md`, `phieu-cham.md`, `plan.md`, `WOKWI...SPEC.md`, `UPDATE/`).
- **Phân tầng Tài liệu & Mã nguồn khi mở rộng:**
  - Giữ mỗi tệp trong `docs/` gọn gàng (`<= 350` dòng). Nếu một mảng phát triển sâu ở Phase 2–3 (ví dụ chi tiết OpenAPI, hướng dẫn deploy từng dịch vụ Cloud, hoặc tài liệu thành phần UI), tách thành thư mục con phân tầng (`docs/architecture/`, `docs/api/`, `docs/runbooks/`) và gắn liên kết từ `docs/00-INDEX.md`.
  - Mã nguồn tuân thủ phân lớp rõ ràng: `firmware/` tách hàm cấu hình/callback/FreeRTOS Task; `server/` tách `config/`, `mqtt/`, `services/`, `routes/`, `workers/`; `mobile/` tách `src/core/`, `src/navigation/`, `src/features/<feature>/{data,domain,presentation}/`.

### 2. Quy trình Format Prompt Người dùng & Chống Suy giảm Chất lượng (Gatekeeper)
Khi nhận prompt từ người dùng (kể cả câu hỏi ngắn, ý tưởng rời rạc hoặc yêu cầu dễ gây mâu thuẫn kỹ thuật), Agent **KHÔNG** thực thi cảm tính mà phải xử lý qua 3 bước:
1. **Format Prompt về 5 trường chuẩn:** *(1) Mục tiêu gốc $\rightarrow$ (2) Đặc tả chuẩn hóa $\rightarrow$ (3) Phân hệ tác động $\rightarrow$ (4) Ràng buộc bất biến $\rightarrow$ (5) Tiêu chí nghiệm thu*.
2. **Thẩm định Xung đột & Chất lượng (Anti-Regression Check):**
   - *Hạ tầng Hướng 1:* Chặn ý định deploy Mosquitto TCP `:1883` lên Render Free (do bị chặn raw TCP và ngủ đông 15 phút); định hướng dùng **EMQX Cloud Serverless (`8883` MQTTS / `8084` WSS)** và chỉ đặt HTTP REST API + BullMQ Worker lên **Render**.
   - *Phần cứng Wokwi ESP32:* Chặn nối cảm biến Analog vào **ADC2** hoặc strapping pin (`0, 2, 12, 15`), chặn dùng `wokwi-ssd1306` cũ hoặc `StaticJsonDocument` cũ; giữ stack `TaskCloudSync` $\ge 16384$ bytes + nới `esp_task_wdt` (`30s`, `idle_core_mask = 0`) cho TLS `WiFiClientSecure`.
   - *Phiếu chấm 60/20/20:* Chặn mọi hướng đi bỏ React Native (60%), bỏ MQTT Broker/ACL/QoS/Retain (20%) hoặc bỏ cơ chế Auto-reconnect & Zod Validation.
   - *Độ khả thi chức năng:* Theo đánh giá trong [acad_mobileII-final-project-agent-guide-02.md](./UPDATE/acad_mobileII-final-project-agent-guide-02.md#L107-L120), tập trung hoàn thiện 4 nhóm cốt lõi đạt **85–95/100** (*Nhóm 2: An ninh*, *Nhóm 3: Khí hậu/Điện năng*, *Nhóm 5: Cảnh báo môi trường*, *Nhóm 6: Smart Scenes*); tránh sa đà vào các tính năng gây phình nặng và rủi ro (Camera AI video stream, IR điều hòa đa năng, chiếu sáng sinh học HCL) khi hệ thống lõi chưa hoàn thiện.
3. **Phản biện xây dựng & Ghi vết:** Nếu phát hiện yêu cầu làm giảm chất lượng hoặc mâu thuẫn logic hệ thống, giải thích rõ nguyên nhân kỹ thuật và đề xuất phương án tối ưu tương thích hệ thống hiện có, đồng thời lưu vết vào `.agents/memory/PROMPT_TRACE.md`.

### 3. Xây dựng Nhận thức Cốt lõi Dài hạn & Hồi cứu Theo Phase
- **Nhận thức sống (`PROJECT_CORE.md`):** Song song với việc build mã ở từng phase, Agent cập nhật ngay bảng hiện trạng, hợp đồng giao diện và giới hạn môi trường vào `.agents/memory/PROJECT_CORE.md` để bất kỳ phiên làm việc mới nào cũng hiểu ngay toàn bộ nền tảng dự án.
- **Lưu vết hiệu quả & trích dẫn (`PHASE_RETROSPECTIVE.md`):** Sau mỗi phase, Agent ghi lại:
  - Luồng làm việc nào đem lại hiệu quả cao nhất.
  - Tài liệu nào, **chính xác dòng nào** đã cung cấp thông tin quyết định.
  - Vấn đề kỹ thuật hóc búa nào đã gặp và giải pháp triệt để đã áp dụng.

### 4. Quy chuẩn Đóng gói & Push GitHub Mỗi Lần Triển khai
Mỗi lần hoàn thành một đợt triển khai (code, config hoặc tài liệu), Agent **BẮT BUỘC**:
1. Kiểm tra tính đồng bộ (**Code-Doc Parity**) giữa mã nguồn và `/docs`, kiểm tra cú pháp JSON/YAML/TS/Arduino và liên kết Markdown.
2. Quét rà soát không để lọt tệp bí mật (`.env`, `pwfile`, `*.pem`, `google-services.json`, khóa HiveMQ/Neon/Upstash/Firebase thật) vào vùng staged của Git.
3. Cập nhật `.agents/memory/PROMPT_TRACE.md`, `.agents/memory/PHASE_RETROSPECTIVE.md` và `.agents/memory/PROJECT_CORE.md`.
4. Commit theo Conventional Commits (`feat:`, `docs:`, `fix:`, `chore:`) và chạy `git push origin main`.

---

## II. Quy trình Triển khai Chuẩn Contract-First (Hướng 1 — Cloud Miễn phí)

Thay vì làm xong 100% Wokwi mới dựng App, dự án áp dụng luồng **Contract-First** (tham chiếu [acad_mobileII-final-project-agent-guide-02.md](./UPDATE/acad_mobileII-final-project-agent-guide-02.md#L126-L162)):

1. **Bước 1 — Chốt Hợp đồng & Dựng Trạm trung chuyển Cloud:** Chốt 9 Topic MQTT + Schema JSON; khởi tạo **EMQX Cloud Serverless** (`8883` MQTTS / `8084` WSS, 3 tài khoản + phân quyền ACL), **Neon PostgreSQL**, **Upstash Redis** và deploy **Backend Node.js/TS** lên **Render** (kèm `GET /health` chống ngủ đông).
2. **Bước 2 — Phát triển Song song Hai đầu:**
   - *Nhánh A (ESP32 Wokwi — `firmware/`):* Nạp `sketch.ino` (`WiFiClientSecure` `:8883`) + `diagram.json` + `libraries.txt` lên Wokwi Web, nối tới EMQX Cloud qua `Wokwi-GUEST`.
   - *Nhánh B (React Native — `mobile/`):* Dựng Clean Architecture + MVVM (ưu tiên **Expo Go** trên Debian 13), kết nối EMQX Cloud qua **WSS `:8084`** và REST API trên Render. Khi chờ Wokwi tinh chỉnh, dùng **MQTTX** hoặc `mosquitto_pub` bắn JSON giả lập để test UI nhảy số và điều khiển.
3. **Bước 3 — Hợp nhất E2E & Push Notification 3 trạng thái:** Khép kín luồng `Wokwi <-> EMQX Cloud <-> Render/Upstash/Neon <-> React Native` và kiểm thử FCM/Notifee ở cả 3 trạng thái (*Foreground*, *Background*, *Killed*).
4. **Bước 4 — Kiểm thử Biên & Bàn giao 06 Sản phẩm:** Test mất Wi-Fi trên Wokwi, test Reconnect trên React Native, chụp ảnh minh chứng EMQX Cloud & Swagger, quay Video demo và điền đủ 06 Public URL theo `phieu-cham.md`.

---

## III. Checklist Build Dự án Theo Phase (Đồng bộ Hướng 1 & Debian 13)

### Giai đoạn 0: Monorepo Scaffolding & Agent OS
- [x] Khởi tạo 4 phân vùng `firmware/`, `server/`, `mobile/`, `docs/` + `.gitignore` + `.env.example` + `server/.env.example` + `docker-compose.yml` (ghi chú dự phòng cục bộ).
- [x] Thiết lập hệ điều hành Agent (`AGENTS.md`, `.agents/memory/{PROJECT_CORE.md, PROMPT_TRACE.md, PHASE_RETROSPECTIVE.md}`, `.agents/skills/*`).

### Giai đoạn 1: Tầng Thiết bị Biên Mô phỏng (`/firmware` – Bài Lab 1, 20%)
- [x] Hoàn thiện `firmware/diagram.json` (10 linh kiện chuẩn Wokwi + `board-ssd1306` + LED tải Relay + nhãn `wokwi-text`) khớp 100% Pinout ADC1/GPIO.
- [x] Hoàn thiện `firmware/libraries.txt` (7 thư viện Arduino v7 tương thích).
- [x] Nâng cấp `firmware/sketch.ino` sang **MQTTS TLS (`WiFiClientSecure`, cổng `8883`, stack `TaskCloudSync` `16384` bytes, `esp_task_wdt` 30s)** để kết nối EMQX Cloud Serverless.
- [x] Nạp `sketch.ino` (đã điền `MQTT_PASS` thật của `esp32_sh_01`), `diagram.json`, `libraries.txt` lên Wokwi Web, xác nhận kết nối `yfdc22a2.ala.asia-southeast1.emqxsl.com:8883` thành công và bật **Public Link** (`https://wokwi.com/projects/482193135723911169`).

### Giai đoạn 2: Hạ tầng Cloud Broker & Backend (`/server` – Bài Lab 2, 20%)
- [x] **Chuẩn bị hạ tầng Cloud miễn phí:**
  - [x] Cài `mosquitto-clients` trên Debian 13 (`sudo apt install -y mosquitto-clients`) và test `mosquitto_pub`/`mosquitto_sub` TLS `:8883` với cờ Retain `-r` và QoS `-q 1`.
  - [x] Trên Cluster **EMQX Cloud Serverless (`yfdc22a2`)**, tạo 3 tài khoản (`esp32_sh_01`, `homeowner_01`, `backend_service`) trong *Authentication* và thiết lập rule Allow + Deny fallback trong *Default Authorization* (lưu ảnh chụp minh chứng B1, B3).
  - [x] Tạo PostgreSQL trên **Supabase** (`?sslmode=require`), Redis trên **Upstash** (`rediss://...`), và Service Account trên **Firebase Console** (`FIREBASE_*`).
- [x] **Xây dựng mã nguồn Backend Node.js/TypeScript (`/server`):**
  - [x] Cài đặt Express, `mqtt`, Prisma ORM, `ioredis`, `bullmq`, `firebase-admin`, `zod`, `jsonwebtoken`, `bcryptjs`, `swagger-ui-express`.
  - [x] Viết `prisma/schema.prisma` (6 bảng + Composite Index `(device_id, recorded_at DESC)`) và `prisma/seed.ts` (tài khoản mẫu `admin@smarthome.local`, `ESP32_SH_01`, PIN `2580` băm).
  - [x] Viết `MqttSubscriberService` (kết nối EMQX `mqtts://...:8883`), `RuleEngine`, `PushNotificationWorker` (BullMQ batch 500 tokens + pruning `UNREGISTERED`).
  - [x] Hoàn thiện các REST endpoint (`/auth/login`, `/devices/:code/latest`, `/sensors/history`, `/devices/:code/access-logs`, `/devices/:code/control`, `/devices/:code/rules`, `/devices/:code/pin`, `/notifications/token`), `GET /health` và **Swagger UI** `/api-docs`.
  - [ ] Deploy lên **Render**, cấu hình Cron/UptimeRobot ping `/health` mỗi 10 phút và đính kèm URL Swagger vào `README.md`.

### Giai đoạn 3: Ứng dụng Di động React Native (`/mobile` – Bài Lab 3, 60%)
- [ ] **Chuẩn bị môi trường Debian 13:** Chọn Expo + Expo Go trên điện thoại thật (hoặc cài `openjdk-17-jdk` + `adb` nếu build `.apk` cục bộ).
- [ ] **Khởi tạo Clean Architecture + MVVM (`mobile/src/`):** Thiết lập `core/` (`config`, `network`, `services`, `utils`, `theme`), `navigation/`, `features/{auth, dashboard, security}/`.
- [ ] **Kết nối MQTT WSS `:8084` & Resilience:**
  - [ ] `MqttService` kết nối `wss://yfdc22a2.ala.asia-southeast1.emqxsl.com:8084/mqtt`, tự động subscribe `smarthome/ESP32_SH_01/#`, xử lý `Retain` & `LWT`.
  - [ ] Cài đặt auto-reconnect (exponential backoff), banner trạng thái kết nối kép (Broker + ESP32 Online/Offline), `zod.safeParse()` cho payload JSON và validate đầu vào (PIN `^\d{4}$`, ngưỡng Rule).
- [ ] **Giao diện & Push Notification 3 trạng thái:**
  - [ ] `DashboardScreen` (thẻ chỉ số real-time, nút gạt Relay/Armed `QoS 1`), `SensorChartScreen` (biểu đồ lịch sử `/sensors/history`), `SecurityScreen` (`ACCESS_LOGS`, đổi PIN, cài đặt Rule).
  - [ ] Đăng ký `setBackgroundMessageHandler` tại top-level `index.js`, cấu hình `@notifee/react-native` cho **Foreground**, `onNotificationOpenedApp` cho **Background** và `getInitialNotification` cho **Terminated Cold Start**.

### Giai đoạn 4 & 5: Tài liệu, Kiểm thử E2E, Đóng gói & Push GitHub
- [ ] Hoàn thành 08 test case E2E (`TC-01`..`TC-08`), quay Video Demo chia màn hình (Wokwi + HiveMQ/Swagger + React Native), xuất Báo cáo Word/PDF từ `/docs` và hoàn thiện Slide (12–15 slides).
- [ ] Cập nhật đủ **06 liên kết Public** theo `phieu-cham.md` vào `README.md`, `docs/00-INDEX.md` và `docs/06-testing-handover.md`.
- [ ] Chạy quy trình [`phase-release-git`](../.agents/skills/phase-release-git/SKILL.md): xác nhận Zero-Secret & push toàn bộ lên GitHub.
