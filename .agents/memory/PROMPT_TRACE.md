# PROMPT_TRACE — Nhật ký Định dạng Prompt & Yêu cầu Người dùng

> Tệp này lưu vết mọi yêu cầu cốt lõi của người dùng theo cấu trúc chuẩn hóa (**Raw Intent $\rightarrow$ Formatted Spec $\rightarrow$ Conflict/Quality Check $\rightarrow$ Outcome**) để đảm bảo tính nhất quán dài hạn cho AI Agent.

---

## [TRACE-01] 2026-12-01 — Khảo sát & Phát hiện Xung đột Tài liệu Đầu vào
- **Raw Prompt:** *"Nhận diện toàn bộ @[references] và phân tích chi tiết."*
- **Formatted Spec:**
  - *Mục tiêu:* Phân tích toàn diện 8 tệp trong `references/`, đối chiếu chéo yêu cầu giữa `phieu-cham.md`, `OVERVIEW.md`, `TECHNICAL.md`, `GUIDE.md` và `WOKWI...SPEC.md`.
  - *Ràng buộc:* Không suy diễn thông số không có trong tệp; chỉ rõ mâu thuẫn kiến trúc.
- **Phát hiện Xung đột / Rủi ro:**
  - `TECHNICAL.md` & `GUIDE.md` ban đầu dùng **Flutter + HTTP Polling**, mâu thuẫn trực tiếp với `phieu-cham.md` (**React Native 60% + MQTT Broker 20%**).
  - Khung code `main.cpp` có lỗi thiếu `door2`, thiếu `PIN_UPS_ADC`, tự tưới ghi đè lệnh tay, sai tên part Wokwi (`wokwi-ssd1306` vs `board-ssd1306`).
- **Outcome:** Lập báo cáo phân tích toàn diện, làm tiền đề cho `references/plan.md`.

---

## [TRACE-02] 2026-12-01 — Đồng bộ Hóa Hệ thống Tài liệu Lõi (`/docs` & `README.md`)
- **Raw Prompt:** *"Nhận diện @[references/plan.md] thực hiện đồng bộ hóa tài liệu, có thể tối ưu theo hướng bạn đề xuất."*
- **Formatted Spec:**
  - *Mục tiêu:* Hợp nhất kiến trúc **Hybrid MQTT + REST API**, chuyển Mobile sang **React Native (TypeScript)**, chuẩn hóa **06 đầu mục bàn giao**, tạo `README.md` và 7 tệp `docs/00-INDEX.md`..`06-testing-handover.md`.
  - *Tối ưu bổ sung:* Quy hoạch Topic Tree 9 nhánh (QoS 1, Retain, LWT), bổ sung hysteresis tưới cây + `manualRelayOverride`, bắt đột nhập cả 2 cửa, đọc điện áp UPS `GPIO 32`.
- **Outcome:** Hoàn thành đồng bộ `README.md`, `docs/*` (`v2.0`), và cập nhật `OVERVIEW.md`, `TECHNICAL.md`, `GUIDE.md`.

---

## [TRACE-03] 2026-12-01 — Khởi tạo Monorepo Scaffolding (Phase 0) & Wokwi Firmware (Phase 1)
- **Raw Prompt (Tổng hợp 2 lượt):** *"Triển khai Bài Lab 1 có phải theo cấu trúc file của @[references/new-esp32-project]? ... Thực thi Giai đoạn 0 ngay bây giờ. ... Triển khai toàn diện Giai đoạn 1."*
- **Formatted Spec:**
  - *Mục tiêu:* Dựng khung Monorepo (`firmware/`, `server/`, `mobile/`, `.gitignore`, `.env.example`, `docker-compose.yml`), sau đó triển khai `firmware/` theo chuẩn **Wokwi Web** (`sketch.ino`, `diagram.json`, `libraries.txt`, `README.md`).
  - *Kiểm soát chất lượng:* Tra cứu trực tiếp tài liệu Wokwi để dùng `board-ssd1306` (thay `wokwi-ssd1306` đã ngừng khuyến nghị), gán giá trị khởi tạo an toàn cho 3 biến trở (`560`, `120`, `950`), dùng **ArduinoJson v7** (`JsonDocument`, `.to<JsonObject>()`), và kiểm chứng 100% pinout giữa `diagram.json` và `sketch.ino`.
- **Outcome:** Hoàn tất Phase 0 & Phase 1 với 0 xung đột chân GPIO (`21` parts, `40` connections).

---

## [TRACE-04] 2026-12-01 — Chốt Hạ tầng Cloud Hướng 1, Xây dựng Hệ thống Điều hành Agent & Push GitHub
- **Raw Prompt:** *"Nhận diện toàn bộ dự án. Viết tài liệu, hướng dẫn agent để: Lưu vết prompt (formatted), nhu cầu; Push github mỗi lần triển khai; tự động cất tài liệu tham khảo vào đúng chỗ để dễ tìm, tập trung vào tài liệu chính thức; xây dựng hệ thống mã nguồn, tài liệu phân tầng; tự xây dựng nhận thức cốt lõi lâu dài; lưu vết luồng làm việc hiệu quả & trích dẫn dòng tài liệu; format prompt người dùng tránh mâu thuẫn/suy giảm chất lượng. Update: Cập nhật hệ thống tài liệu (tham khảo @[references/UPDATE], viết GUIDE.md version 2, giữ file cũ)."*
- **Formatted Spec:**
  - *Mục tiêu 1 (Agent OS & Traceability):* Thiết lập `AGENTS.md` + `.agents/memory/{PROJECT_CORE.md, PROMPT_TRACE.md, PHASE_RETROSPECTIVE.md}` + `.agents/skills/{prompt-architect, phase-release-git}/SKILL.md` + `references/GUIDE.v2.md` (giữ nguyên `references/GUIDE.md`).
  - *Mục tiêu 2 (Chuyển đổi Tài liệu & Firmware sang Hướng 1):* Áp dụng kế hoạch trong `references/UPDATE/acad_mobileII-final-project-agent-guide-update.md` để cập nhật `README.md`, `docs/00..06`, `firmware/sketch.ino` (`WiFiClientSecure` `:8883`, tăng stack `TaskCloudSync` lên `16384` chống tràn stack mbedTLS), `.env.example`, `server/.env.example`, `docker-compose.yml`.
  - *Mục tiêu 3 (GitHub Release):* Kiểm tra không còn tham chiếu cũ (`9001`, `1883`, `mosquitto.conf`, `pwfile` trong `/docs` & `README.md`), rà soát không lộ secret, commit & `git push origin main`.
- **Conflict / Quality Check:**
  - Bảo toàn tuyệt đối các tệp cũ trong `references/` (`GUIDE.md` giữ nguyên, viết mới `GUIDE.v2.md`).
  - Chủ động phát hiện rủi ro tràn stack FreeRTOS khi chuyển `PubSubClient` từ `WiFiClient` sang `WiFiClientSecure` (`8192` $\rightarrow$ `16384` bytes).
- **Outcome:** Đã hoàn tất thiết lập Agent OS (`AGENTS.md`, `.agents/memory/*`, `.agents/skills/*`), tạo mới `references/GUIDE.v2.md` (giữ nguyên `references/GUIDE.md`), chuyển đổi toàn bộ `README.md` + `docs/00..06` + `firmware/sketch.ino` (`WiFiClientSecure` `:8883`, stack `16384B`) + `.env.example` + `docker-compose.yml` sang **Hướng 1**, kiểm tra 0 link gãy / 0 secret rò rỉ và đồng bộ lên GitHub `origin/main` (commit `cf91c8a`).

---

## [TRACE-05] 2026-12-02 — Chuyển Broker sang EMQX Cloud Serverless & Khắc phục `task_wdt` Wokwi
- **Raw Prompt:** *"Phương án 1 — Chuyển Broker sang EMQX Cloud Serverless, chạy https://cloud-intl.emqx.com/console/deployments?type=broker và check - Check @[references/log-run-wokwi-01.md] - Hoàn thiện Giai đoạn 1 (Bài Lab 1)"*
- **Formatted Spec:**
  - *Mục tiêu 1:* Kiểm tra thực tế EMQX Cloud Console (`yfdc22a2` / `brokerbro`) xác minh Host, Port MQTTS/WSS, CA, trạng thái Authentication & Authorization (ACL).
  - *Mục tiêu 2:* Phân tích lỗi reboot trong `references/log-run-wokwi-01.md` và sửa triệt để trong `firmware/sketch.ino`.
  - *Mục tiêu 3:* Đồng bộ toàn bộ tài liệu (`/docs`, `README.md`, `GUIDE.v2.md`, `.env.example`, `.agents/*`) sang **EMQX Cloud Serverless** (`MQTTS :8883` / `WSS :8084`), giữ bí mật tuyệt đối password và push GitHub.
- **Conflict / Quality Check:**
  - Phát hiện HiveMQ Cloud Serverless Free đã ngừng cấp mới (`app.hivemq.com` chỉ còn Docker self-managed Lab hoặc Starter `$249/mo`), xác nhận chuyển sang **EMQX Cloud Serverless** (`Spend Limit: $0.00`, `yfdc22a2.ala.asia-southeast1.emqxsl.com:8883` & `:8084`).
  - Phát hiện `EMQX Authorization` mặc định bật `Blacklist mode` (cho phép mọi request chưa có rule), cần hướng dẫn tạo rule `Allow` theo Username kèm rule `Deny` fallback `smarthome/#`.
  - Phát hiện nguyên nhân `E (9802) task_wdt: IDLE0 (CPU 0)` trong `log-run-wokwi-01.md`: phép toán TLS handshake `mbedTLS` trên Wokwi WebAssembly chiếm Core 0 quá 5s khiến TWDT panic.
- **Outcome:** Đã fix `esp_task_wdt` 30s (`idle_core_mask = 0`) + `setHandshakeTimeout(30)` + `lastError` trong `firmware/sketch.ino`, đồng bộ `docs/` (`v2.2`), `README.md`, `GUIDE.v2.md`, `.env.example`, `.agents/memory/*` sang EMQX Cloud Serverless và push lên GitHub (`3757243`).

---

## [TRACE-06] 2026-12-02 — Xác nhận Wokwi Thông Luồng & Triển khai Bước 1 (Kiểm chứng Broker + Chuẩn bị Dịch vụ Cloud)
- **Raw Prompt:** *"Phân tích log-run-wokwi-01.md và tham khảo GUIDE.v2.md rồi cho tôi biết hướng triển khai. ... Triển khai Bước 1, hướng dẫn và nhắc tôi những thông tin cần cung cấp thủ công."*
- **Formatted Spec:**
  - *Mục tiêu:* Xác nhận Wokwi đạt kết nối MQTTS `:8883` ổn định qua `log-run-wokwi-01.md`; tạo script kiểm thử Broker EMQX (`server/scripts/test-emqx-broker.sh`) dùng `mosquitto-clients` sẵn có trên Debian 13; kiểm chứng kết nối TLS & từ chối ẩn danh; lập danh sách hướng dẫn lấy thông số thủ công cho `Neon`, `Upstash`, `Firebase` và `Wokwi Public Link`.
  - *Ràng buộc:* Không lưu mật khẩu thật vào script hoặc Git; tạo `server/README.md` và cập nhật trạng thái Phase 1 vào `PROJECT_CORE.md`.
- **Outcome:** Đã xác minh EMQX TLS `:8883` từ chối ẩn danh (`CONNACK 4`) ngay trên máy Debian 13; hoàn thiện `server/scripts/test-emqx-broker.sh`, `server/README.md`, cập nhật bộ nhớ Agent và đẩy lên GitHub (`3637287`).

---

## [TRACE-07] 2026-12-02 — Cập nhật Wokwi Public URL, Chốt Supabase & Giải đáp Bảo mật Wokwi Public
- **Raw Prompt:** *"Wokwi Public Project URL: https://wokwi.com/projects/482193135723911169 - Supabase - MQTT_BROKER, MQTT_USER, MQTT_PASS để public hả? Có sao không? Cập nhật những gì liên quan"*
- **Formatted Spec:**
  - *Mục tiêu:* Gắn Wokwi Public URL thật vào `README.md`, `docs/00-INDEX.md`, `docs/06-testing-handover.md`, `GUIDE.v2.md`, `PROJECT_CORE.md`; chốt **Supabase** (ưu tiên Session Pooler IPv4 `:5432` cho Render) vào `.env.example`, `server/.env.example`, `server/README.md`, `PROJECT_CORE.md`; giải đáp rõ rủi ro & biện pháp cô lập bảo mật khi Wokwi Public hiển thị `esp32_sh_01`.
  - *Ràng buộc:* Giữ nguyên placeholder mật khẩu trong `firmware/sketch.ino` trên GitHub.
- **Outcome:** Đã cập nhật toàn bộ tài liệu + cấu hình liên quan, chạy kiểm tra liên kết & quét secret và đồng bộ lên GitHub `origin/main` (`4971c0e`).

---

## [TRACE-08] 2026-12-02 — Triển khai Toàn diện Giai đoạn 2 (`server/` Node.js/TypeScript + Prisma + BullMQ + Swagger)
- **Raw Prompt:** *"EMQX CLOUD SERVERLESS VERIFICATION ổn, đã điền xong server/.env. Lên kế hoạch và bắt đầu dựng code Giai đoạn 2."*
- **Formatted Spec:**
  - *Mục tiêu:* Xây dựng toàn bộ mã nguồn `/server` theo Hướng 1 (`Prisma` 6 bảng trên Supabase, `MqttService` kết nối EMQX `mqtts://...:8883`, `RuleEngine` có cooldown 60s, `PushNotificationWorker` trên Upstash `rediss://` + Firebase Admin, RESTful API + Swagger UI `/api-docs` + `Dockerfile`).
  - *Ràng buộc:* Không đọc/in nội dung `server/.env` ra log hay commit lên Git; chuyển `BigInt` sang `string` khi trả JSON; chạy `typecheck`, `build`, `prisma db push`, `seed` và test E2E `curl`.
- **Outcome:** Đã build thành công (0 lỗi TS), đẩy schema + seed lên Supabase, kiểm thử E2E pass toàn bộ (`/health`, `/api-docs/`, `/auth/login`, `/latest`, `/history`, validate PIN 400) kết nối thật tới EMQX Cloud, Upstash Redis và Firebase Admin, rồi đẩy lên GitHub.


---

### [TRACE-09] 2026-12-02 — Sửa lỗi Render Deploy (`4089fdc`) & Hoàn thiện Phase 3 Mobile App
1. **Mục tiêu gốc:** *"Nhận diện @[references/LOG/deploy-failed-4089fdc.txt] và hoàn thiện dự án."*
2. **Đặc tả chuẩn hóa:** (a) Khắc phục lỗi `TS7016`/`TS7006` khi Render chạy `npm install && npm run build` với `NODE_ENV=production`; (b) Triển khai hoàn chỉnh phân hệ `mobile/` (Expo React Native TypeScript — 60% phiếu chấm) theo Clean Architecture + MVVM, kết nối EMQX Cloud `WSS :8084`, REST API và Push Notification 3 trạng thái + Deep Link.
3. **Phân hệ chịu tác động:** `server/package.json`, `mobile/` (toàn bộ ứng dụng React Native TS), `README.md`, `.agents/memory/*`.
4. **Ràng buộc bất biến:** Không lộ secret/`.env`, không sửa tài liệu đóng băng trong `references/`, giữ đúng stack React Native TypeScript + EMQX WSS `:8084` + `zod` validation.
5. **Tiêu chí nghiệm thu:** `NODE_ENV=production npm install && npm run build && npm run typecheck` trong `server/` pass mã `0`; `npx tsc --noEmit` trong `mobile/` pass mã `0`; đẩy lên `origin/main` để Render tự động re-deploy.
- **Gatekeeper Check:** **PASS**.
- **Outcome:** Đã sửa `server/package.json` và xác minh build `NODE_ENV=production` pass 100%; dựng hoàn chỉnh `mobile/` Expo React Native TypeScript pass `tsc --noEmit` (0 lỗi); cập nhật tài liệu, bộ nhớ agent và push lên GitHub.


---

### [TRACE-10] 2026-12-02 — Khắc phục Expo Web (`expo.txt`), phân tích `deploy-1998510.txt` & Kiểm thử toàn bộ Endpoint
1. **Mục tiêu gốc:** *"Nhận diện `references/LOG/expo.txt` và `references/LOG/deploy-1998510.txt`, khắc phục vấn đề. Hãy kiểm thử mọi endpoint. Khả năng `http://localhost:10000` đang chạy dự án khác."*
2. **Đặc tả chuẩn hóa:** (a) Thêm `GET /` vào `server/src/routes/health.routes.ts` tránh `404` tại root URL; (b) Mặc định `apiBaseUrl` của Expo Web (`Platform.OS === 'web'`) trỏ `http://localhost:3100/api/v1` và thêm nút chọn nhanh `Local (:3100)` / `Render Cloud` trên `LoginScreen`; (c) Chạy kiểm thử đầy đủ mọi endpoint trên `http://localhost:3100` (tránh cổng `3000`/`10000` đang bị dịch vụ khác chiếm).
3. **Phân hệ chịu tác động:** `server/src/routes/health.routes.ts`, `mobile/src/core/config/env.ts`, `mobile/src/features/auth/LoginScreen.tsx`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Không lộ secret/`.env`, không sửa tài liệu đóng băng trong `references/`.
5. **Tiêu chí nghiệm thu:** `server` typecheck/build exit 0; `mobile` `tsc --noEmit` exit 0; 19/19 ca kiểm thử HTTP trên `:3100` PASS; push lên `origin/main`.
- **Gatekeeper Check:** **PASS**. Phát hiện `deploy-1998510.txt#L2` thực chất là log Render build commit cũ `4089fdc`, chưa phải `1998510`.
- **Outcome:** Đã thêm `GET /`, sửa Expo Web URL mặc định + preset chips, kiểm thử pass 19/19 ca trên `:3100`, cập nhật `PROMPT_TRACE.md` và đẩy lên GitHub.


---

### [TRACE-11] 2026-12-02 — Phân tích & Khắc phục `CONNACK return code:4` và trạng thái `OFFLINE`
1. **Mục tiêu gốc:** *"EMQX Broker WSS RECONNECTING: AMQJS0006E Bad Connack return code:4 Connection Refused: bad user name or password. Thiết bị ESP32_SH_01: OFFLINE. Phân tích và khắc phục."*
2. **Đặc tả chuẩn hóa:** Dừng vòng lặp auto-reconnect vô hạn khi EMQX trả lỗi xác thực (`return code:4`/`5`), hiển thị nút `Sửa MQTT` nhảy nhanh sang tab `Settings`, thêm fallback REST polling mỗi 5 giây khi `mqttStatus !== 'CONNECTED'`, và trim khoảng trắng input MQTT.
3. **Phân hệ chịu tác động:** `mobile/src/core/network/mqttService.ts`, `mobile/src/navigation/navigationRef.ts`, `mobile/src/features/dashboard/presentation/components/ConnectionBanner.tsx`, `mobile/src/features/dashboard/presentation/screens/DashboardScreen.tsx`, `mobile/src/features/auth/LoginScreen.tsx`, `mobile/src/features/security/presentation/screens/SettingsScreen.tsx`.
4. **Ràng buộc bất biến:** Không lưu mật khẩu EMQX thật vào mã nguồn/Git, giữ `WSS :8084` + TLS.
5. **Tiêu chí nghiệm thu:** `cd mobile && npx tsc --noEmit` thoát mã `0`, không lộ secret khi `git push origin main`.
- **Gatekeeper Check:** **PASS**.
- **Outcome:** Đã xử lý triệt để UX & retry logic khi sai mật khẩu MQTT và đảm bảo Dashboard cập nhật đúng `ONLINE` qua fallback REST `/latest` khi WSS chưa kết nối.


---

### [TRACE-12] 2026-12-02 — Hoàn thiện Toàn diện Backend & Frontend (2.5D House UI, Smart Scenes, Rule Builder)
1. **Mục tiêu gốc:** *"Lên kế hoạch hoàn thiện chi tiết cho hệ thống. Từ backend tới frontend (UIUX phải trực quan và thể hiện được functions trong nhu cầu). Triển khai toàn diện."*
2. **Đặc tả chuẩn hóa:** (a) Backend thêm `POST /api/v1/devices/:code/scenes/:sceneId` (`HOME | AWAY | NIGHT`), `DELETE /api/v1/devices/:code/rules/:ruleId`, làm mới Redis cache khi điều khiển, cập nhật Swagger; (b) Frontend thêm Mô hình Ngôi nhà 2.5D Isometric SVG (`SmartHomeVisualCard`), khối Smart Scenes 1 chạm (`SmartScenesCard`), Rule Builder + Xóa Rule + Bộ lọc Nhật ký trên `SecurityScreen`, và đồng bộ ngưỡng `UPS < 3.3V` / `PM2.5 > 150`.
3. **Phân hệ chịu tác động:** `server/src/routes/device.routes.ts`, `server/src/config/swagger.ts`, `mobile/src/features/dashboard/*`, `mobile/src/features/security/presentation/screens/SecurityScreen.tsx`, `docs/03`, `docs/05`, `.agents/memory/*`.
4. **Ràng buộc bất biến:** Không thêm Full 3D WebGL (`expo-gl`/`three.js`) gây nặng/crash Expo Go; dùng `react-native-svg` 2.5D Isometric; không sửa `references/*` hay lộ secret.
5. **Tiêu chí nghiệm thu:** `server` `typecheck && build` + test live các endpoint mới pass; `mobile` `tsc --noEmit` 0 lỗi; đồng bộ Code-Doc Parity và push lên `origin/main`.
- **Gatekeeper Check:** **PASS** (chặn 3D WebGL rủi ro, thay bằng 2.5D Isometric SVG mượt 60fps).
- **Outcome:** Đã hoàn tất 100% Backend + Frontend nâng cấp, kiểm chứng toàn bộ endpoint mới (`Scene INVALID -> 400`, `HOME/AWAY -> 200`, `Create/Delete Rule -> 201/200`) và `mobile tsc --noEmit` (0 lỗi), đồng bộ tài liệu và push lên GitHub.


---

### [TRACE-13] 2026-12-02 — Kiểm thử Trực tiếp Web (`http://localhost:8081/`), Vá lỗi Console Web & Lập Hướng dẫn 6 Nhóm Chức năng
1. **Mục tiêu gốc:** *"Truy cập http://localhost:8081/ và test hành vi, giao diện của dự án, chụp lại nếu cần. Ghi chú lại: Phân tích xem từng chức năng trong 6 nhóm có tồn tại hay không (minh chứng) và hướng dẫn sử dụng. Tham khảo `references/UPDATE/acad_mobileII-final-project-functions.md`."*
2. **Đặc tả chuẩn hóa:** Chạy kiểm thử toàn bộ UI/hành vi trên `http://localhost:8081/`, vá lỗi runtime `ExpoNotifications.getLastNotificationResponseAsync` trên Web và thiếu `tabBarIcon` trong `AppNavigator.tsx`, kiểm thử lại sạch console error, đồng thời lập bảng minh chứng + hướng dẫn sử dụng chi tiết cho toàn bộ 6 nhóm chức năng.
3. **Phân hệ chịu tác động:** `mobile/src/core/services/pushNotificationService.ts`, `mobile/src/navigation/AppNavigator.tsx`, `docs/06-testing-handover.md`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Không lộ bí mật/mật khẩu thật, chỉ báo cáo đúng kết quả kiểm chứng trực tiếp trên trình duyệt.
5. **Tiêu chí nghiệm thu:** `cd mobile && npx tsc --noEmit` exit 0; trình duyệt test `http://localhost:8081/` sạch lỗi console, hiển thị 4 tab icon + `CONNECTED`/`ONLINE`, nút `Gửi thử Notification Cảnh báo` điều hướng tới `AlertDetail` trên Web; push lên `origin/main`.
- **Gatekeeper Check:** **PASS**.
- **Outcome:** Đã kiểm thử toàn bộ 4 tab + màn `AlertDetail`, vá sạch lỗi Web console và bổ sung icon tab, xác nhận `EMQX Broker WSS: CONNECTED` & `ESP32_SH_01: ONLINE (LWT)`, cập nhật `docs/06-testing-handover.md` và đẩy lên GitHub.


---

### [TRACE-14] 2026-12-02 — Lưu trữ Tham khảo Lab 3 (`lab3-mobile-v1`) & Lập Kế hoạch Triển khai Lại theo 6 Nhóm Chức năng
1. **Mục tiêu gốc:** *"Lưu trữ lại mã nguồn Phase 3 (Lab 3 - có thể lưu trữ nhiều hơn nếu cần, làm tài liệu tham khảo): Lên kế hoạch triển khai lại Lab 3 (chia thành các phase chính dựa vào các 6 nhóm chức năng). Sau mỗi phase thì hãy tổng kết và hướng dẫn sử dụng."*
2. **Đặc tả chuẩn hóa:** Sao lưu toàn bộ 31 tệp mã nguồn sạch của `mobile/` (loại trừ `node_modules`, `.expo`, `.env`, `google-services.json`, `package-lock.json`) vào `references/templates/lab3-mobile-v1/mobile/` kèm tài liệu hợp đồng `CONTRACTS_REF.md` (tóm tắt Lab 1 GPIO/MQTT + Lab 2 REST API); lập kế hoạch triển khai lại Lab 3 gồm 5 Phase bám sát 6 nhóm chức năng tại `references/updates/2026-12-02-lab3-rebuild-6-groups-plan.md`, quy định rõ Tổng kết + Hướng dẫn sử dụng sau từng Phase.
3. **Phân hệ chịu tác động:** `references/templates/lab3-mobile-v1/*`, `references/updates/2026-12-02-lab3-rebuild-6-groups-plan.md`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Không đụng các tệp gốc đã đóng băng trong `references/`, không sao lưu bí mật thật (`.env`, `google-services.json`), giữ cố định các giới hạn khả thi từ `AGENTS.md`.
5. **Tiêu chí nghiệm thu:** Bản lưu trữ sạch 0 secret trong `references/templates/lab3-mobile-v1/`, kế hoạch 5 Phase phân tách rõ theo 6 nhóm chức năng sẵn sàng xin duyệt trước khi tái cấu trúc `mobile/`, đã push lên `origin/main`.
- **Gatekeeper Check:** **PASS** (đặt câu hỏi chốt 2 quyết định kiến trúc trước khi sửa lại `mobile/`).
- **Outcome:** Đã lưu trữ hoàn chỉnh `lab3-mobile-v1`, lập kế hoạch `2026-12-02-lab3-rebuild-6-groups-plan.md` và push lên GitHub.


---

### [TRACE-15] 2026-12-02 — Lưu trữ Full v1 (`v1-archive`) & Chốt Kế hoạch Mở rộng Lab 1 + Dựng lại Lab 3 từ đầu
1. **Mục tiêu gốc:** *"Cách triển khai lại: Di chuyển toàn bộ mã nguồn vào folder lưu trữ, dựng lại từng Phase từ đầu. Mở rộng Phạm vi phần cứng Lab 1 trong khả năng. Nhận diện `references/functions/functions-plan.md`, bỏ qua những phần không nên triển khai. Hãy chốt kế hoạch."*
2. **Đặc tả chuẩn hóa:** Gom toàn bộ mã nguồn sạch v1 (`firmware/`, `server/`, `mobile/`) vào `references/templates/v1-archive/`; chốt kế hoạch 3 tầng tại `references/updates/2026-12-02-master-rebuild-plan.md`: Phase A mở rộng an toàn Lab 1 (`NeoPixel GPIO 2`, `Servo GPIO 15`, `MQ2 Gas GPIO 36`), Phase B đồng bộ Lab 2, Phase C dọn sạch `mobile/src/` để dựng lại Lab 3 từ đầu qua 5 Sub-Phases bám sát 6 nhóm chức năng (có Tổng kết + HDSD sau mỗi Phase), kiên quyết bỏ qua các mục không khả thi trong `functions-plan.md`.
3. **Phân hệ chịu tác động:** `references/templates/v1-archive/*`, `references/updates/2026-12-02-master-rebuild-plan.md`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Không dùng chân ADC2/strapping cấm khi mở rộng ESP32; không lưu secret vào kho lưu trữ; bỏ qua Speech/HCL/Camera AI/IR/kWh/Cảm biến mưa/Rò nước/IFTTT.
5. **Tiêu chí nghiệm thu:** Kho lưu trữ `v1-archive` sạch 100%, kế hoạch chốt đầy đủ và đã push `origin/main` chờ lệnh bắt đầu Phase A.
- **Gatekeeper Check:** **PASS** (kiểm soát GPIO trống an toàn trên `diagram.json` và chặn đúng các thành phần phình độ phức tạp).
- **Outcome:** Đã hợp nhất lưu trữ `v1-archive`, chốt kế hoạch tổng thể và đẩy lên GitHub.


---

### [TRACE-16] 2026-12-02 — Triển khai Toàn diện Phase A (Mở rộng Phần cứng & Firmware Lab 1)
1. **Mục tiêu gốc:** *"Lên kế hoạch và triển khai toàn diện Phase A."*
2. **Đặc tả chuẩn hóa:** Mở rộng sơ đồ Wokwi (`firmware/diagram.json`) và `firmware/libraries.txt` + `firmware/sketch.ino` với đúng 3 linh kiện an toàn trên chân trống: `wokwi-gas-sensor` MQ2 (`GPIO 36 / esp:VP`, `ADC1_CH0`), `wokwi-neopixel` (`GPIO 2`, `Adafruit NeoPixel`), `wokwi-servo` (`GPIO 15`, `ESP32Servo`); bổ sung topic `cmd/light`, `state/light`, `cmd/shade`, `state/shade`, cảnh báo `GAS_LEAK` (`> 600 ppm`), cập nhật OLED 128x64 và gói `telemetry` (tương thích ngược với `server/` v1 trước khi làm Phase B).
3. **Phân hệ chịu tác động:** `firmware/diagram.json`, `firmware/libraries.txt`, `firmware/sketch.ino`, `firmware/README.md`, `docs/02-hardware-wokwi.md`, `docs/03-broker-backend-api.md`, `.agents/memory/*`.
4. **Ràng buộc bất biến:** Giữ placeholder `REPLACE_WITH_EMQX_ESP32_PASSWORD` trong Git, không dùng chân ADC2 cho MQ2, nới `mqtt.setBufferSize(1024)` và giữ `esp_task_wdt` 30s.
5. **Tiêu chí nghiệm thu:** `diagram.json` pass kiểm tra cấu trúc JSON (27 parts, 49 connections), Code-Doc Parity đồng bộ 100%, push lên `origin/main` kèm Tổng kết + HDSD Phase A.
- **Gatekeeper Check:** **PASS** (kiểm chứng tên chân Wokwi chính thức `esp:VP`, `esp:2`, `esp:15` và giá trị `ppm: "250"` mặc định tránh false alarm).
- **Outcome:** Đã hoàn tất 100% Phase A và đẩy lên GitHub.


---

### [TRACE-17] 2026-12-02 — Triển khai Toàn diện Phase B (Đồng bộ Backend, Supabase, Rule Engine & Hiệu chỉnh Wokwi MQ2)
1. **Mục tiêu gốc:** *"Lên kế hoạch và triển khai toàn diện Phase B."*
2. **Đặc tả chuẩn hóa:** Mở rộng `server/prisma/schema.prisma` (`lightOn`, `lightBrightness`, `lightMode`, `shadePercent` trên `Device`; `gasPpm` trên `SensorLog`), chạy `prisma db push` & `seed.ts` thêm rule `gas_ppm > 600` lên Supabase; cập nhật `rule-engine.service.ts` (`gas_ppm`), `mqtt.service.ts` (nhận `state/light`, `state/shade`, lưu `gasPpm`), `device.routes.ts` & `swagger.ts` (`POST /control` và `POST /scenes/:sceneId` đồng bộ cả đèn RGB + rèm Servo + Relay + Armed); đồng thời hiệu chỉnh mapping Wokwi MQ2 ở `sketch.ino` dựa trên số liệu thực tế từ Supabase (`raw 3624 -> gasPpm 885` nếu map `0..1000` $\rightarrow$ hiệu chỉnh `[3400..4095] -> [150..1000]`).
3. **Phân hệ chịu tác động:** `server/prisma/{schema.prisma,seed.ts}`, `server/src/services/{mqtt.service,rule-engine.service}.ts`, `server/src/routes/device.routes.ts`, `server/src/config/swagger.ts`, `firmware/sketch.ino`, `docs/03-broker-backend-api.md`, `.agents/memory/*`.
4. **Ràng buộc bất biến:** Không mất dữ liệu Supabase hiện có, giữ Render production build sạch (`NODE_ENV=production npm run build`), không lộ secret.
5. **Tiêu chí nghiệm thu:** `prisma db push` + `seed` thành công; `tsc --noEmit` & `NODE_ENV=production npm run build` exit 0; toàn bộ kiểm thử E2E API (`/control` light/shade, `/latest`, `/history`, `/scenes/HOME|NIGHT|AWAY`, `/rules gas_ppm`) pass 100%; push lên `origin/main`.
- **Gatekeeper Check:** **PASS** (phát hiện & hiệu chỉnh ngay đặc tuyến `AOUT` của `wokwi-gas-sensor` từ dữ liệu thực tế `SensorLog` trong Supabase tránh báo cháy giả lúc bình thường).
- **Outcome:** Đã hoàn tất 100% Phase B, kiểm thử pass toàn bộ E2E trên `:3100` với Supabase + EMQX Cloud thật, đẩy lên GitHub.


---

### [TRACE-18] 2026-12-02 — Triển khai Toàn diện Lab 3 — Phase 0 (Core Clean Arch, Auth & Broker WSS)
1. **Mục tiêu gốc:** *"Lên kế hoạch và triển khai toàn diện Lab 3 — Phase 0."*
2. **Đặc tả chuẩn hóa:** Dọn sạch `mobile/src/` (đã lưu trữ v1 tại `references/templates/v1-archive/`) và dựng lại từ đầu tầng `core/` (`tokens`, `env` 13 nhánh topic Phase A/B, `validators` Zod hỗ trợ `gasPpm`/`light`/`shade`, `apiClient`, `mqttService` `WSS :8084`), tầng `auth/` (`useAuthStore`, `LoginScreen`), tầng `dashboard/` Phase 0 (`entities`, `deviceRepository.getLatest`, `useDashboardStore`, `ConnectionBanner`, `DashboardScreen` Phase 0), `SettingsScreen` và `AppNavigator` dùng SVG vector icon sắc nét.
3. **Phân hệ chịu tác động:** `mobile/src/**`, `.agents/memory/*`.
4. **Ràng buộc bất biến:** Giữ nguyên `mobile/package.json`, `App.tsx`, không lộ `.env` hay `google-services.json`, không sửa `references/templates/v1-archive/`.
5. **Tiêu chí nghiệm thu:** `cd mobile && npx tsc --noEmit` thoát mã `0`, push lên `origin/main` kèm Tổng kết + HDSD Phase 0.
- **Gatekeeper Check:** **PASS** (đặt sẵn Zod schema & Entity hỗ trợ `gasPpm`, `light`, `shadePercent` ngay ở Phase 0 để Phase 1–3 gắn UI trực tiếp không phải đập lại tầng `core/`).
- **Outcome:** Đã dọn sạch và dựng lại hoàn chỉnh Lab 3 Phase 0, pass `tsc --noEmit` 0 lỗi, đẩy lên GitHub.

---

## [TRACE-19] 2026-12-02 — Áp dụng Editorial Taste UI (Medium + Substack + taste-skill) cho Mobile & Các Phase Sắp Tới

1. **Mục tiêu gốc:** Tham khảo giao diện Medium, Substack (chụp lưu lại nếu cần) và skill `npx skills add Leonxlnx/taste-skill`, cập nhật giao diện `mobile/` hiện tại và nhắc AI agent áp dụng cho những phase sắp triển khai.
2. **Đặc tả chuẩn hóa:**
   - Khảo sát trực tiếp bố cục biên tập (`medium.com`, `substack.com`) trên trình duyệt và lưu ảnh tham chiếu tại `references/specs/substack-feed-reference.png` kèm tài liệu quy chuẩn `references/specs/editorial-ui-references.md`.
   - Cài đặt kiểm thử `Leonxlnx/taste-skill` (`design-taste-frontend`), thẩm định bảo mật và tinh lọc quy tắc thiết kế sạch (`system.md`, `cards.md`, `palettes.json`) sang skill nội bộ `.agents/skills/editorial-taste-ui/SKILL.md`; gỡ bỏ hoàn toàn gói ngoài do có cảnh báo bảo mật `skills.sh` trên `library/sites.json` và 40MB asset web không dùng cho React Native.
   - Chuyển đổi toàn bộ màn hình Lab 3 — Phase 0 (`mobile/`) sang bảng màu sáng biên tập (`#FAF9F6` nền giấy ấm, `#FFFFFF` thẻ hairline `1px` `#E6E4DD`, `#191919` mực chính, `#1A8917` xanh trạng thái, `#FF6719` điểm nhấn, `#C81E1E` cảnh báo) và typography Serif/Sans phân cấp rõ.
   - Bắt buộc áp dụng `.agents/skills/editorial-taste-ui/SKILL.md` trong `AGENTS.md` và `.agents/memory/PROJECT_CORE.md` cho toàn bộ Phase 1, 2, 3, 4.
3. **Phân hệ chịu tác động:** `.agents/skills/editorial-taste-ui/`, `references/specs/`, `AGENTS.md`, `.agents/memory/`, `mobile/`.
4. **Ràng buộc bất biến:** Không thay đổi hợp đồng dữ liệu MQTT/Zod/API của Phase 0, không giữ lại tài nguyên/script web rủi ro bảo mật từ bên thứ ba, giữ nguyên cấu trúc Clean Architecture (`mobile/src/`).
5. **Tiêu chí nghiệm thu:** `npx tsc --noEmit` đạt exit `0`, render trực tiếp trên `http://localhost:8081/` hiển thị đầy đủ dữ liệu MQTT realtime trên nền `#FAF9F6` với `0` lỗi console, quy tắc UI mới được ghi nhận trong `AGENTS.md` & `PROJECT_CORE.md`.
6. **Quyết định xử lý:** Đã hoàn tất khảo sát, tạo skill an toàn `editorial-taste-ui`, cập nhật `mobile/` Phase 0 và kiểm chứng hiển thị thực tế trước khi đóng gói.

---

## [TRACE-20] 2026-12-02 — Lập kế hoạch & Triển khai Toàn diện Lab 3 — Phase 1 (Nhóm 3 & Nhóm 5)

1. **Mục tiêu gốc:** Lên kế hoạch và triển khai toàn diện Lab 3 — Phase 1.
2. **Đặc tả chuẩn hóa (`references/updates/2026-12-02-master-rebuild-plan.md` + `2026-12-02-lab3-rebuild-6-groups-plan.md`):**
   - **Nhóm 3 (Climate & Irrigation Control):** Thẻ `Nhiệt độ` (`DHT22`), `Độ ẩm` (`DHT22`), `Độ ẩm đất` (`GPIO 34`, Hysteresis bật `< 30%`, tắt `>= 45%` + hiển thị trạng thái Relay), màn hình `SensorChartScreen` (`react-native-svg`) 6 kênh kèm thống kê Min/Avg/Max và 5 mẫu mới nhất, trình quản trị Luật tự động hóa (`AutomationRulesSection` — `GET/POST/PUT/DELETE /devices/:code/rules`).
   - **Nhóm 5 (Safety Sensors):** `SafetyAlertBanner` tổng hợp vi phạm ngưỡng và điều hướng 1 chạm sang biểu đồ / luật; thẻ `Gas / Khói` (`MQ2 VP > 600 ppm`), `Bụi PM2.5` (`GPIO 35 > 150 µg/m³`), `Nguồn UPS` (`GPIO 32 < 3.30 V`), `Vật cản` (`HC-SR04 < 50 cm`).
   - **Điều hướng & UI:** 4 Bottom Tabs (`Giám sát`, `Biểu đồ`, `Luật tự động`, `Cài đặt`) tuân thủ 100% `.agents/skills/editorial-taste-ui/SKILL.md`.
3. **Phân hệ chịu tác động:** `mobile/src/`, `docs/05-uml-react-native-arch.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Khớp ngưỡng `firmware/sketch.ino` (`gasPpm > 600` không dùng mốc nháp `400`), dùng `ruleThresholdSchema` Zod validation, xác nhận xóa rule 2 bước nội tuyến hoạt động trên cả Web lẫn Expo Go, đo chiều rộng biểu đồ SVG bằng `onLayout` chống tràn desktop.
5. **Tiêu chí nghiệm thu:** `npx tsc --noEmit` exit `0`; test trực tiếp `http://localhost:8081/` ở cả `1300x778`, `680x778` và `390x844` xác nhận 0 lỗi console, CRUD Rule hoạt động thật với PostgreSQL.
6. **Quyết định xử lý:** Đã phát hiện và khắc phục 2 chi tiết UX khi test trình duyệt (chỉnh `tabBarStyle.height` lên `68px` tránh cắt nhãn ở viewport hẹp và rút gọn nhãn thẻ cảm biến tránh ellipsis `...` trên `390px`), đồng bộ tài liệu và đẩy lên `origin/main`.

---

## [TRACE-21] 2026-12-02 — Bổ sung Data Simulation (Random Walk + Random Spike), Hover Preview SVG & Bố cục 90% chia 6/4 phân vùng nền

1. **Mục tiêu gốc:** Áp dụng Data Simulation cho cảm biến (nhiễu dao động nhẹ Random Walk quanh mức chuẩn + giả lập sự kiện đột biến ngẫu nhiên); trên `Giám sát`, khi hover thẻ sẽ hiển thị sơ đồ xem trước SVG; bề rộng `90%`, chia tỷ lệ `6` (Nhóm 3) / `4` (Nhóm 5 + Luật) và dùng màu nền phân vùng nhẹ để dễ phân biệt.
2. **Đặc tả chuẩn hóa:**
   - **Data Simulation (`sensorSimulator.ts` + `useDashboardStore.ts` + `SimulationControlBar.tsx`):** Thuật toán Mean-Reverting Random Walk (Ornstein-Uhlenbeck rời rạc) quanh giá trị chuẩn kèm máy trạng thái đột biến ngẫu nhiên 6 kịch bản (`GAS_LEAK`, `HIGH_PM25`, `POWER_LOSS`, `SOIL_DRY`, `HIGH_TEMP`, `PROXIMITY`) và nút `Gây đột biến ngay`. Hỗ trợ 3 chế độ `Tự động` (ưu tiên 100% ESP32 Live MQTT khi Online, tự mô phỏng khi Offline), `Mô phỏng`, `Chỉ MQTT thật`.
   - **Hover Preview (`SensorHoverPreview.tsx` + `SensorCard.tsx`):** Rê chuột (`onHoverIn` / `onHoverOut`) bật popup đồ thị SVG xem trước (`30` nhịp gần nhất, đường ngưỡng đứt đỏ, `Thấp nhất · Hiện tại · Cao nhất`) với `pointerEvents="none"` chống nhấp nháy và nâng `zIndex` từng tầng vùng/lưới.
   - **Bố cục `90%` & chia `6/4` (`DashboardScreen.tsx` + `tokens.ts`):** Container rộng `90%`; desktop (`>= 920px`/`900px`) chia cột trái `flex: 6` (Nhóm 3 nền `#F3F6F2`) và cột phải `flex: 4` (Nhóm 5 nền `#FBF6F0` + Luật nền `#F3F2EE`); mobile `< 900px` tự xếp 1 cột gọn gàng; `SensorChartScreen` mở rộng 7 kênh (thêm `Vật cản`) và hỗ trợ xem `Luồng trực tiếp` lẫn `PostgreSQL`.
3. **Phân hệ chịu tác động:** `mobile/src/core/theme/tokens.ts`, `mobile/src/features/dashboard/`, `mobile/src/navigation/AppNavigator.tsx`, `docs/05-uml-react-native-arch.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Chế độ `AUTO` tuyệt đối không ghi đè dữ liệu thật khi ESP32 Wokwi đang gửi MQTT live; màu nền vùng giữ bảng trung tính ấm `editorial-taste-ui`, không dùng màu gắt hoặc tràn khung ở `390x844`.
5. **Tiêu chí nghiệm thu:** `npx tsc --noEmit` exit `0`; test trực tiếp `1366x860` và `390x844` trên `http://localhost:8081/` với `0` lỗi console, kiểm chứng đủ hover Nhóm 3/5, Random Walk, Đột biến ngẫu nhiên và responsive mobile.
6. **Quyết định xử lý:** Đã phát hiện và xử lý hai điểm tinh chỉnh khi QA trình duyệt (nâng `zIndex` lưới thẻ Nhóm 3 trên khối Relay để không che đáy popup hover `Nhiệt độ`, và xếp dọc thanh `SimulationControlBar` trên `< 920px` tránh tràn `390px`) trước khi push GitHub.

---

## [TRACE-22] 2026-12-02 — Fix nâng cấp Expo SDK 54 (`ERESOLVE @types/react`) để chạy Expo Go iOS/Android

1. **Mục tiêu gốc:** Xử lý lỗi xung đột `npm ERESOLVE` ghi trong `references/LOG/expo-01.txt` khi nâng cấp `mobile/` từ Expo SDK 52 lên SDK 54 để tương thích với Expo Go mới nhất trên iOS/Android qua `npx expo start --tunnel`.
2. **Nguyên nhân & Giải pháp:** `npx expo install --fix` đã nâng các `dependencies` sang `react@19.1.0` & `react-native@0.81.5`, nhưng `devDependencies` trong `mobile/package.json` vẫn giữ `@types/react@~18.3.12`, gây xung đột peer dependency với `react-native@0.81.5` (`peerOptional @types/react@"^19.1.0"`). Đã cập nhật `"@types/react": "~19.1.10"`, chạy `npm install`, `npx expo install --check`, `npx expo config --type public` và `npx tsc --noEmit`.
3. **Nghiệm thu:** `Dependencies are up to date`, `expo-config OK`, `tsc OK` (exit `0`).

---

## [TRACE-23] 2026-12-02 — Lập kế hoạch & Triển khai Toàn diện Lab 3 — Phase 2 (Nhóm 2: An ninh & Push Notification)

1. **Mục tiêu gốc:** Lên kế hoạch và triển khai toàn diện Lab 3 — Phase 2 (Nhóm 2: Kiểm soát 2 cửa, Keypad 3x4 đổi PIN từ xa, Nhật ký ra vào, Push Notification 3 trạng thái & Deep Link `AlertDetailScreen`).
2. **Đặc tả chuẩn hóa:**
   - **Data & Store:** Bổ sung `controlDevice`, `getAccessLogs`, `updatePin` vào `deviceRepository.ts`; quản lý `relayPending`, `armedPending`, `accessLogs`, `toggleRelay`, `toggleSecurityArmed`, `fetchAccessLogs`, `updateKeypadPin` trong `useDashboardStore.ts`; quản lý `pushToken` & tự hủy token khi `logout()` trong `useAuthStore.ts`.
   - **Push Notification 3 trạng thái (`pushNotificationService.ts`):** Dùng `expo-notifications` SDK 54 (`shouldShowBanner` + `shouldShowList` + `shouldPlaySound` + `shouldSetBadge`), kênh Android `smarthome_critical_alerts`, đăng ký `/notifications/token`, 3 listeners Foreground/Background/Terminated điều hướng `navigateToAlertDetail()`, nút test nhanh ở `SettingsScreen.tsx` và guard `Platform.OS === 'web'`.
   - **UI Editorial (`DoorSecurityCard`, `KeypadPinSection`, `AccessLogsSection`, `AlertDetailScreen`, `SecurityScreen`):** Chèn `DoorSecurityCard` vào cột `4/10` của `DashboardScreen` và `SecurityScreen`; thêm `KeypadPinSection` (`pinSchema` + inline banner), `AccessLogsSection` (lọc `ALL | SECURITY | CONTROL`), màn hình `AlertDetailScreen` phản ứng nhanh tắt Relay/Armed, đổi tên tab thứ 3 thành `An ninh` (`ShieldTabIcon`).
3. **Phân hệ chịu tác động:** `mobile/src/`, `docs/05-uml-react-native-arch.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Giữ nguyên mã PIN seed mặc định `2580`, không dùng `Alert.alert` cho luồng phản hồi chính, bảo đảm `expo-notifications` SDK 54 tương thích Web/Android/iOS, giữ nguyên layout `90%` chia `6/4` và hover z-index ở Phase 1.
5. **Tiêu chí nghiệm thu:** `npx tsc --noEmit` đạt `0` lỗi; test trực tiếp `http://localhost:8081/` xác nhận `POST /control` (`200`), đổi PIN (`PUT /pin` `200`, báo lỗi inline với `12`, thành công với `2580`), lọc nhật ký, mở `AlertDetail` từ cả Nhật ký lẫn nút test Push trong `Cài đặt`, `0` lỗi console ở `1366x860` và `390x844`.
6. **Quyết định xử lý:** Hoàn tất toàn bộ không phát sinh rollback; đồng bộ tài liệu và push lên `origin/main`.

---

## [TRACE-24] 2026-12-02 — Nâng cấp Khép kín Dữ liệu Wokwi, Đồng bộ Ngưỡng Luật & Thông báo Đa kênh (Pre-Phase 3)

1. **Mục tiêu gốc:** Khắc phục 3 điểm lệch pha giữa Backend và App trước Phase 3 theo `references/updates/note-mobile-02.md`: lấy dữ liệu ESP32 Wokwi làm Single Source of Truth (khóa công tắc khi LWT Offline), đồng bộ ngưỡng Rule động lên toàn bộ UI/Biểu đồ, chuẩn hóa hệ thống Push đa kênh như app thực thụ, và ẩn nút tắt Relay dư thừa khi Relay đang tắt.
2. **Đặc tả chuẩn hóa:**
   - **Backend (`server/`):** `rule-engine.service.ts` ghi `ACCESS_LOGS` (`RULE_TRIGGERED`), publish `smarthome/{code}/alerts`, dõi trạng thái `Normal -> Critical` + xóa cache khi sửa/xóa rule (`device.routes.ts`); `mqtt.service.ts` xóa Redis cache khi `KEYPAD_UNLOCK` và chống lặp vòng `RULE_TRIGGERED`; `push.queue.ts` hỗ trợ cả Expo Push API (`ExponentPushToken`) lẫn Firebase FCM trên kênh `safety_critical` & `rule_warning`.
   - **Mobile (`mobile/`):** Mặc định `LIVE_ONLY` (`ESP32 Wokwi (Thật)`), `DoorSecurityCard` khóa công tắc khi `Offline (LWT)`, `resolveMetricRuleThresholds` đồng bộ động Rule tới `SafetyAlertBanner`, `SensorCard`, `SensorChartScreen`; bổ sung `GlobalAlertToast`, Local/Web Notifications khi có `onAlert`, và `AlertDetailScreen` hiển thị nút theo trạng thái thực tế của `relayState`.
3. **Phân hệ chịu tác động:** `server/src/`, `mobile/src/`, `docs/04-push-notification.md`, `docs/05-uml-react-native-arch.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Bảo toàn EMQX Cloud Serverless + Clean Arch + MVVM + Editorial Taste UI; không để `mqtt.service.ts` lặp vòng với sự kiện `RULE_TRIGGERED`.
5. **Tiêu chí nghiệm thu:** `server` & `mobile` `tsc --noEmit` đều exit `0`; test trực tiếp `localhost:8081` & `:3100` xác nhận LWT lock, bật/tắt rule `temp > 20 °C` đổi UI & biểu đồ ngay tức thì, `GlobalAlertToast` + `AlertDetail` + mục Web Notifications hiển thị đúng với `0` lỗi console.
6. **Quyết định xử lý:** Đã triển khai và kiểm chứng E2E đầy đủ, kèm danh sách kiểm tra thủ công (Firebase env, EMQX ACL publish `alerts` cho `backend_service`, Wokwi Online & quyền trình duyệt/Expo Go) khi bàn giao cho người dùng.


---

## [TRACE-25] 2026-12-02 — Đồng bộ Thông báo OS, Âm thanh Web Audio & Safe-Area cho Cảnh báo Thật & Mô phỏng

1. **Mục tiêu gốc:** Giải thích và sửa triệt để nguyên nhân vì sao nút "Thử nghiệm Push Notification & Deep Link" hiện thông báo OS + âm thanh ngoài app/trình duyệt, trong khi cảnh báo từ chế độ Mô phỏng (`SOIL_DRY`, `GAS_LEAK`) hoặc luật trên Dashboard chỉ hiện toast trong app (và toast trên iOS bị đè lên đồng hồ/Dynamic Island).
2. **Đặc tả chuẩn hóa:**
   - **Đồng bộ thông báo (`mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`):** Bổ sung `toastAlert` cho `stepSimulation` khi phát sinh `result.newAlert`, đồng thời gọi `notifyIncomingMqttAlert(...)` trong cả `stepSimulation` lẫn `triggerManualSpike` để đồng nhất luồng với `onAlert` (MQTT thật).
   - **Âm thanh cảnh báo Web (`mobile/src/core/services/pushNotificationService.ts`):** Thêm `playWebAlertTone(severity)` dùng Web Audio API (`AudioContext` / `webkitAudioContext`) trong `notifyIncomingMqttAlert` khi `Platform.OS === 'web'` để phát âm báo ngay cả trên trình duyệt desktop khi `window.Notification` không tự phát tiếng.
   - **Sửa đè Safe-Area (`mobile/src/core/components/GlobalAlertToast.tsx`):** Dùng `useSafeAreaInsets()` từ `react-native-safe-area-context` tính động `top: Math.max(insets.top, 8) + 6` cho overlay thay vì `top: 12` cố định, tránh đè đồng hồ/notch iPhone.
   - **Chẩn đoán luồng Remote Push & MQTT (`server/`):** Kiểm tra `user_fcm_tokens` (phát hiện token iOS `Expo Go` đang lưu dạng `native` APNs hex vì `mobile/app.json` thiếu `extra.eas.projectId`, nên Firebase Admin không thể gửi remote push tới `host.exp.Exponent` khi app đóng hoàn toàn), kiểm tra `BullMQ push-notifications` (`88 completed, 0 failed`), biến `FIREBASE_*` (`true`), và kiểm tra round-trip EMQX `smarthome/ESP32_SH_01/alerts` (`DELIVERED`).
3. **Phân hệ chịu tác động:** `mobile/src/core/components/GlobalAlertToast.tsx`, `mobile/src/core/services/pushNotificationService.ts`, `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Không nhúng UUID `eas.projectId` giả vào `mobile/app.json`; không làm sập runtime nếu trình duyệt chặn `AudioContext` trước khi người dùng tương tác; giữ nguyên kiến trúc EMQX + BullMQ + Editorial Taste UI.
5. **Tiêu chí nghiệm thu:** `(cd server && npm run typecheck)` và `(cd mobile && npx tsc --noEmit)` đều đạt `0` lỗi; kiểm tra Web UI (`1366x860` & `390x844`) với `Gây đột biến ngay` hiển thị `GlobalAlertToast` gọn gàng, `0` lỗi console.
6. **Quyết định xử lý:** Đã triển khai, kiểm chứng và đẩy `origin/main`; hướng dẫn người dùng chạy `npx eas init` nếu muốn test Remote Push ở trạng thái đóng app hẳn (Killed) trên Expo Go iOS.


---

## [TRACE-26] 2026-12-02 — Đánh giá Luật tức thì, Lưu trạng thái trang, Giả lập Cửa/Báo động Xâm nhập & Bố cục `An ninh` 6/4

1. **Mục tiêu gốc:** Khắc phục tình trạng chỉnh luật dưới ngưỡng hiện tại không báo ngay, lưu bền vững các tùy chọn giao diện khi reload, hoàn thiện trải nghiệm Cửa & Báo động xâm nhập + làm rõ vai trò `Relay đa năng (GPIO 23)`, bố cục trang `An ninh` tỷ lệ `6/4` gọn gàng, và làm rõ vai trò `Cơ chế an toàn tại mạch ESP32 (Read-only)`.
2. **Đặc tả chuẩn hóa:**
   - **Backend (`server/`):** `evaluateLatestSnapshotForDevice()` trong `rule-engine.service.ts` được gọi ngay sau `POST/PUT /devices/:code/rules` (`device.routes.ts`) khi thiết bị đang Online và luật `isActive = true`.
   - **Mobile Store & Persistence (`mobile/`):** `useDashboardStore.ts` lưu/khôi phục `smarthome_ui_prefs_v1` (`dataSourceMode`, `autoSpikesEnabled`, `logFilter`) qua `AsyncStorage` (hydrate song song với `useAuthStore` trong `AppNavigator.tsx`); bổ sung `evaluateLocalSimulationRules` (cooldown 60s cục bộ, reset khi `addRule`/`editRule`); thêm `toggleSimulatedDoor(1 | 2)`, `silenceIntrusionAlarm()`, và `relayReason`.
   - **Settings & Security UI:** `SettingsScreen.tsx` dùng inline Editorial banner thay `Alert.alert`; `DoorSecurityCard.tsx` thêm nút `Mở/Đóng [Mô phỏng]` khi `isSimulated`, banner `BÁO ĐỘNG XÂM NHẬP` + nút `Tắt báo động & Disarm`, và hiển thị `relayReason`; `SecurityScreen.tsx` chuyển bố cục `90%` chia `6/4` (`DoorSecurityCard` + `KeypadPinSection` + `AccessLogsSection` ở cột trái; `AutomationRulesSection` + `EdgeAutomationCard (Read-only)` ở cột phải); `AccessLogsSection.tsx` thu gọn mặc định 5 dòng + nút `Xem thêm` / `Thu gọn` và dùng `logFilter` bền vững.
   - **Firmware (`firmware/sketch.ino`):** Kích `applyRelayLocked(true, true)` trong `TaskFastIO` khi phát hiện mở cửa trái phép lúc `securityArmed == true`.
3. **Phân hệ chịu tác động:** `server/src/`, `mobile/src/`, `firmware/sketch.ino`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Không biến cảm biến từ cửa thành nút điều khiển phần cứng thật; giữ nguyên 13 topic MQTT chuẩn và không mở thêm MQTT config cho Hysteresis biên; giữ `editorial-taste-ui`.
5. **Tiêu chí nghiệm thu:** `server` & `mobile` `tsc --noEmit` đạt `0` lỗi; E2E trên `http://localhost:8081/` (`1366x860` & `390x844`) pass hoàn toàn với `0` lỗi console.
6. **Quyết định xử lý:** Hoàn tất toàn bộ không rollback; commit & push `origin/main`.


---

## [TRACE-27] 2026-12-03 — Sửa khóa Relay mô phỏng, Sửa đầy đủ Luật, Nút Sự kiện trên Navbar, Đánh dấu Nhật ký & Màu phân vùng `An ninh`

1. **Mục tiêu gốc:** Khắc phục lỗi không giữ trạng thái khi gạt `Relay đa năng (GPIO 23)` trong chế độ Mô phỏng, mở rộng chức năng sửa đầy đủ luật (không chỉ sửa ngưỡng), lưu danh sách sự kiện gần nhất vào nút trên thanh điều hướng + đánh dấu đã kiểm tra ở Nhật ký, và tô màu nền phân vùng Editorial cho trang `An ninh`.
2. **Đặc tả chuẩn hóa:**
   - **Sửa Relay Mô phỏng (`useDashboardStore.ts`):** Đổi điều kiện kiểm tra sang `telemetrySource === 'SIMULATED'`, thêm `simManualRelayOverride` để giữ nguyên trạng thái Relay khi người dùng bật thủ công bất chấp tick Random Walk độ ẩm đất `≥ 45%`.
   - **Lưu Sự kiện gần nhất & Đánh dấu Nhật ký (`useDashboardStore.ts`):** Lưu `smarthome_recent_alerts_v1` (tối đa 25 sự kiện + `unreadAlertCount`) và `smarthome_checked_logs_v1` (tối đa 200 log IDs) qua `AsyncStorage`, hydrate trong `hydratePrefs()`.
   - **Navbar Sự kiện (`RecentEventsHeaderButton.tsx` + `AppNavigator.tsx`):** Thêm nút chuông `Sự kiện` ở `headerRight` mọi tab kèm badge số chưa đọc và Modal xem/xóa/chạm mở `AlertDetailScreen`.
   - **Sửa Luật đầy đủ (`AutomationRulesSection.tsx`):** Thêm nút `Sửa` cạnh `Lưu ngưỡng`, tái sử dụng biểu mẫu `builderCard` cho phép chỉnh Sensor, Điều kiện (`>`/`<`), Ngưỡng và Hành động (`Lưu thay đổi` / `Hủy`).
   - **Đánh dấu Nhật ký & Màu phân vùng (`AccessLogsSection.tsx`, `SecurityScreen.tsx`):** Thêm pill `Đánh dấu` / `✓ Đã kiểm tra` độc lập trên từng dòng log; bọc 3 vùng `An ninh` bằng `zoneSafetyBg`, `zoneRulesBg`, `zoneClimateBg` từ `tokens.ts`.
3. **Phân hệ chịu tác động:** `mobile/src/core/components/RecentEventsHeaderButton.tsx`, `mobile/src/navigation/AppNavigator.tsx`, `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`, `mobile/src/features/security/presentation/components/AutomationRulesSection.tsx`, `mobile/src/features/security/presentation/components/AccessLogsSection.tsx`, `mobile/src/features/security/presentation/screens/SecurityScreen.tsx`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Giữ nguyên công tắc từ Hall là cảm biến chỉ đọc trên Wokwi thật, bảo toàn `editorial-taste-ui` (>90% nền trung tính), không hardcode secret.
5. **Tiêu chí nghiệm thu:** `server` & `mobile` `tsc --noEmit` thoát mã `0`; E2E trên `http://localhost:8081/` (`1366x860` & `390x844`) pass cả 5 hạng mục với `0` lỗi console.
6. **Quyết định xử lý:** Hoàn tất toàn bộ và đẩy lên `origin/main`.


---

## [TRACE-28] 2026-12-03 — Ưu tiên Expo Push nền & Bổ sung Cảnh báo Nhiệt độ cao (`HIGH_TEMP > 38 °C`) đa tầng

1. **Mục tiêu gốc:** Cho phép app ưu tiên đăng ký `ExponentPushToken[...]` để sẵn sàng nhận Push nền trên Expo Go (kèm chỉ báo trên `SettingsScreen`), và khắc phục tình trạng kéo DHT22 trên Wokwi lên cao (`> 38 °C`) chỉ hiện thẻ `Cảnh báo an toàn` sau khi reload mà không vào `Nhật ký ra vào`, `Sự kiện gần nhất`, hay phát thông báo.
2. **Đặc tả chuẩn hóa:**
   - **Ưu tiên Push nền (`pushNotificationService.ts`, `SettingsScreen.tsx`):** Đảo thứ tự trong `registerDevicePushToken()` để thử `getExpoPushTokenAsync(easProjectId ? { projectId } : undefined)` trước `getDevicePushTokenAsync()`, bổ sung format tiêu đề `HIGH_TEMP`, và hiển thị trạng thái `Push nền điện thoại` trên `SettingsScreen`.
   - **Cảnh báo `HIGH_TEMP > 38 °C` 3 tầng (`sketch.ino`, `rule-engine.service.ts`, `mqtt.service.ts`):**
     - Firmware: thêm `TEMP_ALERT_THRESHOLD_C = 38.0f` / `TEMP_RECOVER_THRESHOLD_C = 34.0f` trong `TaskSensors` để tự phát `HIGH_TEMP` lên `smarthome/+/alerts`.
     - Server: thêm fallback `HIGH_TEMP` trong `evaluateTelemetryRules` (chỉ chạy khi user chưa bật custom rule trên `temperature`), dùng khóa atomic Redis `SET ... EX 60 NX` + `safety:temp:state`, ghi `AccessLog`, publish `alerts`, gọi `enqueuePushAlert`, và đồng bộ `markEdgeTempAlertReceived` trong `mqtt.service.ts` chống trùng với firmware.
   - **Mobile Sync & Snapshot Fallback (`useDashboardStore.ts`, `DashboardScreen.tsx`):** Khi `mqttStatus !== 'CONNECTED'`, `refreshLatest` tự phát hiện ngưỡng an toàn mới vượt (`HIGH_TEMP`, `GAS_LEAK`, `HIGH_PM25`, `POWER_LOSS`) để cập nhật `recentAlerts`, `toastAlert`, `notifyIncomingMqttAlert` và `fetchAccessLogs`; đồng thời giữ fallback polling 15s nếu WebSocket MQTT bị đóng băng quá `15s`.
3. **Phân hệ chịu tác động:** `firmware/sketch.ino`, `server/src/services/rule-engine.service.ts`, `server/src/services/mqtt.service.ts`, `mobile/src/core/services/pushNotificationService.ts`, `mobile/src/features/security/presentation/screens/SettingsScreen.tsx`, `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`, `mobile/src/features/dashboard/presentation/screens/DashboardScreen.tsx`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Không nhúng UUID `eas.projectId` giả vào `app.json`; không để Server & Firmware lặp cảnh báo kép `HIGH_TEMP`; giữ `editorial-taste-ui`.
5. **Tiêu chí nghiệm thu:** `server` & `mobile` `tsc --noEmit` exit `0`; Wokwi `44.7 °C` tự ghi `HIGH_TEMP` vào `AccessLog`, hiển thị trên `An ninh`, và `Cài đặt` hiện `Push nền điện thoại` sạch với `0` lỗi console.
6. **Quyết định xử lý:** Đã triển khai, kiểm chứng và push lên `origin/main`; nhắc người dùng chạy `npx eas init` 1 lần và copy `sketch.ino` mới lên Wokwi nếu cần.


---

## [TRACE-29] 2026-12-03 — Lập kế hoạch & Triển khai Toàn diện Lab 3 — Phase 3 (Smart Lighting, Servo Shade, Smart Scenes & Ngôi nhà 2.5D SVG)

1. **Mục tiêu gốc:** Lên kế hoạch và triển khai toàn diện **Lab 3 — Phase 3** cho `mobile/` bao gồm: Nhóm 1 (Đèn thông minh NeoPixel RGB Dimming + Color Mode), Nhóm 4 (Rèm / Cổng Servo 0–100%), Nhóm 6 (3 Kịch bản 1 chạm `HOME`, `AWAY`, `NIGHT`) và Mô hình Ngôi nhà Trực quan 2.5D SVG tương tác.
2. **Đặc tả chuẩn hóa:**
   - **Data & ViewModel (`deviceRepository.ts`, `useDashboardStore.ts`):** Mở rộng `controlDevice()` hỗ trợ `lightOn`, `lightBrightness`, `lightMode`, `shadePercent` và bổ sung `runScene(deviceCode, sceneId)`; thêm `updateLight`, `updateShade`, `triggerScene` vào `useDashboardStore.ts` (hỗ trợ cả Wokwi Live QoS 1/REST lẫn chế độ Mô phỏng, kèm bảo toàn `light*` & `shadePercent` trong `refreshLatest` khi `keepSimulated = true`).
   - **UI Feature `mobile/src/features/controls/presentation/`:**
     - `SmartHome25DView.tsx`: SVG Isometric 2.5D cutaway phản chiếu thời gian thực ánh sáng/nón sáng NeoPixel (`WARM`/`NEUTRAL`/`COOL` × brightness), rèm Servo (`0..100%`, góc `0°..180°`), 2 cửa Hall (đổi màu đỏ khi xâm nhập), Relay `GPIO 23`, 2 nút chạm nhanh và dải chỉ số live.
     - `SmartScenesBar.tsx`: 3 kịch bản 1 chạm `Về nhà (HOME)`, `Ra ngoài (AWAY)`, `Ban đêm (NIGHT)` kèm feedback banner inline.
     - `SmartLightingCard.tsx` & `SmartShadeCard.tsx`: công tắc nguồn, bước chỉnh `-10% / +10%`, preset `0–100%`, chọn 3 tông màu và khóa an toàn khi LWT Offline.
     - `ControlsScreen.tsx`: bố cục `width: '90%'` chia `6/4` (`zoneHouse` + `zoneScenes` bên trái, `zoneActuators` bên phải) theo `editorial-taste-ui`.
   - **Navigation & Parity:** Đăng ký tab thứ 5 `Điều khiển` (`ControlsTabIcon`, `fontSize: 11`) trong `AppNavigator.tsx` & `navigationRef.ts`; cập nhật thẻ liên kết sang `Điều khiển` trong `SecurityScreen.tsx`; đồng bộ `docs/05-uml-react-native-arch.md` và `.agents/memory/PROJECT_CORE.md`.
3. **Phân hệ chịu tác động:** `mobile/src/features/controls/`, `mobile/src/features/dashboard/`, `mobile/src/features/security/`, `mobile/src/navigation/`, `docs/05-uml-react-native-arch.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Khớp 100% payload backend `/devices/:code/control`, `/devices/:code/scenes/:sceneId` và 2 topic `cmd/light`, `cmd/shade`; giữ `editorial-taste-ui` và `0` lỗi console trên Web & Mobile.
5. **Tiêu chí nghiệm thu:** `server` & `mobile` `tsc --noEmit` đạt `0` lỗi; E2E trên `http://localhost:8081/` (`1366x860` & `390x844`) pass toàn bộ tương tác Đèn/Rèm/Scenes/2.5D SVG/5 Bottom Tabs (không bị cắt chữ `Điều khiển`, không bị polling đè sau 7s) với `0` lỗi console.
6. **Quyết định xử lý:** Hoàn tất toàn bộ, đồng bộ tài liệu và push lên `origin/main`.


---

## [TRACE-30] 2026-12-03 — Triển khai Toàn diện Lab 3 — Phase 4 (Kiểm chứng Toàn trình, Code-Doc Parity v2.3 & Chuẩn bị Bàn giao)

1. **Mục tiêu gốc:** Thực thi Lab 3 — Phase 4 để rà soát kiểm thử tích hợp cuối cùng trên cả `server/` lẫn `mobile/`, đóng gói `mobile/app.json` (đã có `eas.projectId`), và đồng bộ toàn diện tài liệu bàn giao (`README.md`, `docs/00-INDEX.md`, `docs/06-testing-handover.md`, `.agents/memory/`).
2. **Đặc tả chuẩn hóa:**
   - **Kiểm tra Build & Dependency:** `(cd server && npm run typecheck && npm run build)` (`prisma generate && tsc`), `(cd mobile && npx tsc --noEmit && npx expo install --check)` (`Dependencies are up to date`).
   - **Smoke Test REST API (`http://localhost:3100`):** Xác nhận `/health` (`200`, `mqttConnected: true`), `/api-docs/` (`200`), `/auth/login` (`200`), `/latest`, `/history`, `/rules`, `/access-logs` đều `200`.
   - **Web E2E Sweep 5 Tab (`http://localhost:8081/`):** Quét trực tiếp `Giám sát`, `Điều khiển`, `Biểu đồ`, `An ninh` (kèm validation PIN `12` theo `TC-08` & điều hướng `AlertDetail`), `Cài đặt` và modal `Sự kiện` trên `1366x860` & `390x844` với `0` lỗi console.
   - **Code-Doc Parity v2.3:** Cập nhật liên kết GitHub/Wokwi, bảng đối chiếu 6 nhóm chức năng và checklist bàn giao trong `README.md`, `docs/00-INDEX.md`, `docs/06-testing-handover.md`, và `PROJECT_CORE.md`.
3. **Phân hệ chịu tác động:** `mobile/app.json`, `README.md`, `docs/00-INDEX.md`, `docs/06-testing-handover.md`, `.agents/memory/`.
4. **Ràng buộc bất biến:** Không lộ secret/mật khẩu thật vào Git; không sửa đè tệp lịch sử gốc trong `references/`; giữ nguyên tệp untracked nội bộ của người dùng.
5. **Tiêu chí nghiệm thu:** Build & typecheck pass `0` lỗi; E2E 5 tab + API smoke test pass; Secret check sạch; push `origin/main` thành công.
6. **Quyết định xử lý:** Hoàn tất toàn bộ Phase 4; liệt kê rõ các thao tác bàn giao cuối cùng cho người dùng (deploy Render, sync `sketch.ino` lên Wokwi, test Push nền iPhone Expo Go, hoàn thiện Báo cáo/Slide/Video).


---

## [TRACE-31] 2026-12-10 — Vá lỗi JWT Expired (`401`), Rà soát Luồng Dữ liệu E2E & Giải đáp Uptime/APK Push

1. **Mục tiêu gốc:** Fix lỗi `Invalid or expired JWT token`, rà soát chi tiết luồng dữ liệu E2E + lưu ý bảo trì, kiểm tra tình trạng duy trì ping `GET /health` mỗi 10 phút và phân tích nhu cầu xuất `.apk` cho Push khi tắt app (iOS vs Android).
2. **Đặc tả chuẩn hóa:**
   - **Mobile Auth & 401 Recovery (`mobile/src/core/network/apiClient.ts`, `mobile/src/features/auth/useAuthStore.ts`, `mobile/src/features/security/presentation/screens/SettingsScreen.tsx`):** Bổ sung response interceptor bắt `401` (ngoại trừ `/auth/login` và `DELETE /notifications/token`) tự động xóa phiên cũ, ngắt MQTT và đưa về `LoginScreen` kèm thông báo rõ ràng; kiểm tra `exp` của JWT ngay lúc `hydrate()`; tự động yêu cầu đăng nhập lại khi người dùng đổi `apiBaseUrl` trong Cài đặt (tránh lệch `JWT_SECRET` giữa Local và Render).
   - **Server E2E Data Flow (`server/src/services/mqtt.service.ts`, `server/src/services/rule-engine.service.ts`):** (a) Xóa cache `device:{code}:latest` khi nhận topic `status` (LWT `online`/`offline`) tránh trả `isOnline` cũ tới 5 phút; (b) Bổ sung `lastSeenAt` vào snapshot cache Redis cho khớp schema DB; (c) Gắn nhãn `source: 'server'` cho gói `alerts` do Rule Engine phát ra (`HIGH_TEMP`, `RULE_TRIGGERED`) để tránh vòng lặp tự subscribe tạo trùng `AccessLog` và trùng Push; (d) Bổ sung `severity`, `message`, `createdAt`, `channelId` vào payload Push để `AlertDetailScreen` hiển thị đúng mức độ và thời điểm gốc.
3. **Phân hệ chịu tác động:** `mobile/src/core/network/apiClient.ts`, `mobile/src/features/auth/useAuthStore.ts`, `mobile/src/features/security/presentation/screens/SettingsScreen.tsx`, `server/src/services/mqtt.service.ts`, `server/src/services/rule-engine.service.ts`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Không thay đổi hợp đồng 13 nhánh topic MQTT hay schema Prisma; không lộ secret; giữ nguyên `editorial-taste-ui` và Clean Architecture.
5. **Tiêu chí nghiệm thu:** `mobile` (`tsc --noEmit`), `server` (`tsc --noEmit` & `npm run build`) đều thoát mã `0`; secret scan sạch; commit & push lên `origin/main`.
6. **Quyết định xử lý:** Đã vá toàn bộ lỗi JWT + 4 điểm E2E trên Server, xác minh build xanh và giải đáp đầy đủ về UptimeRobot/Cron và nhu cầu build `.apk` (Android vs iOS) cho Push nền.


---

## [TRACE-32] 2026-12-10 — Tinh gọn UI/UX Toàn ứng dụng, Bổ sung Bộ Icon SVG, Nâng cấp Ngôi nhà 2.5D & Đưa Trạng thái/Nguồn lên Navbar

1. **Mục tiêu gốc:** Cập nhật toàn bộ UI/UX trực quan hơn với icon/hình ảnh hợp lý; nội dung chữ tối giản, bỏ câu dài và bỏ mô tả trạng thái lab; nâng cấp mô hình Ngôi nhà 2.5D mô tả trực quan các thông số & tổng thể; ở trang Giám sát đưa trạng thái `EMQX Broker WSS`, `ESP32_SH_01` lên Navbar và chuyển ô `Nguồn` lên Navbar dạng dropdown.
2. **Đặc tả chuẩn hóa:**
   - **Bộ Icon SVG (`mobile/src/core/components/AppIcons.tsx`):** Bổ sung 19 icon nét mảnh `react-native-svg` (`Thermometer`, `Droplet`, `Sprout`, `Flame`, `Wind`, `Battery`, `Radar`, `Bulb`, `Blinds`, `Power`, `Door`, `Shield`, `Key`, `Home/Away/Night`, `Wifi`, `Cpu`, `ChevronDown`, `Zap`, `Sliders`) theo đúng ngôn ngữ `editorial-taste-ui`.
   - **Navbar Trạng thái & Dropdown Nguồn (`mobile/src/core/components/NavbarStatusControls.tsx` + `AppNavigator.tsx`):** Đưa 3 pill gọn (`WSS`, `ESP32_SH_01`, `Nguồn: Tự động/Mô phỏng/ESP32 ▾`) lên `headerRight` cạnh nút `Sự kiện`, kèm modal chi tiết kết nối (`Kết nối lại` / `Cài đặt`) và dropdown chọn nguồn + bật/tắt/gây đột biến; gỡ bỏ 2 hộp lớn `ConnectionBanner`, `SimulationControlBar` và khung `Trạng thái hoàn thiện Lab 3` khỏi thân trang `DashboardScreen`.
   - **Nâng cấp Ngôi nhà 2.5D (`SmartHome25DView.tsx`):** Tiêu đề gọn `Tổng quan ngôi nhà`, bổ sung trực quan đồng bộ toàn bộ hệ thống trên hình SVG (khiên an ninh mái nhà, nhiệt độ/độ ẩm trong phòng + tint nóng `> 38°C`, đám khói/bụi khi `Gas > 600` hoặc `PM2.5 > 150`, sóng radar HC-SR04 trước cửa, vườn cây + giọt nước tưới khi Relay ON, hộp nguồn UPS bên hông nhà, rèm Servo & tia nắng, đèn NeoPixel) và dải 6 chỉ số nhanh kèm icon.
   - **Tối giản câu chữ toàn app:** Xóa sạch nhãn `Lab`, `Phase`, `Nhóm 1..6` và rút gọn tiêu đề dài trên `DashboardScreen`, `ControlsScreen`, `SensorChartScreen`, `SecurityScreen`, `LoginScreen`, `DoorSecurityCard`, `SmartLightingCard`, `SmartShadeCard`, `SmartScenesBar`, `KeypadPinSection`.
3. **Phân hệ chịu tác động:** `mobile/src/core/components/`, `mobile/src/navigation/AppNavigator.tsx`, `mobile/src/features/{auth,dashboard,controls,security}/`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Tuân thủ 100% `.agents/skills/editorial-taste-ui/SKILL.md`, không thay đổi hợp đồng MQTT/REST, responsive tốt trên cả Desktop và Mobile (`390px`).
5. **Tiêu chí nghiệm thu:** `cd mobile && npm run typecheck` thoát mã `0`; grep `Lab |Phase |Nhóm ` trên `mobile/src/` trả về `CLEAN`; commit & push `origin/main`.
6. **Quyết định xử lý:** Hoàn tất toàn bộ nâng cấp UI/UX, xác minh typecheck sạch và đẩy lên GitHub.


---

## [TRACE-33] 2026-12-10 — Vá Hysteresis Bơm tưới ≥ 45%, Tối ưu độ trễ & Thông báo Wokwi → Web, và Nâng cấp Bố cục Ngôi nhà 2.5D (2 cửa)

1. **Mục tiêu gốc:** (1) Fix độ ẩm đất > 45% nhưng không tự tắt Bơm tưới/Relay; (2) Giảm độ trễ cập nhật từ Wokwi tới giao diện Web và hoàn thiện thông báo trên Web khi thay đổi thông số Wokwi; (3) Làm hình ảnh Ngôi nhà 2.5D lớn hơn, dễ đọc hơn, hiển thị rõ 2 cửa.
2. **Đặc tả chuẩn hóa:**
   - **Firmware (`firmware/sketch.ino`):**
     - Khi `cmd/relay` tắt Relay (`relayState: false`), tự động reset `manualRelayOverride = false` để khôi phục tưới tự động; khi độ ẩm đất vượt mốc `≥ 45%` (hoặc chuyển từ `< 45%` lên `≥ 45%`), tự động tắt Relay ngay.
     - Giảm chu kỳ `TELEMETRY_INTERVAL_MS` từ `5000ms` xuống `2500ms` và bổ sung cờ `telemetryDirty` với `TELEMETRY_MIN_INTERVAL_MS = 800ms` để mọi thao tác kéo slider trên Wokwi đẩy lên EMQX gần như tức thời (~0.8–1s).
   - **Server (`server/src/services/rule-engine.service.ts`):** Bổ sung cơ chế Hysteresis phía Server: lưu `pump:auto_on` & `soil:last` trên Redis; khi `soilMoisture >= 45%` và Relay đang bật (không ở chế độ báo động), tự động phát `cmd/relay { relayState: false, manualOverride: false }` và ghi nhật ký.
   - **Mobile & Web (`useDashboardStore.ts`, `DashboardScreen.tsx`):**
     - Bổ sung `detectLiveThresholdAlerts()` ngay trong `onTelemetry` (chống trùng 30s với `onAlert`) để bất cứ khi nào thông số Wokwi vượt ngưỡng (`Gas > 600`, `PM2.5 > 150`, `Temp > 38`, `UPS < 3.3`, `Intrusion`), Web và iOS đều hiện Toast, phát âm thanh và bắn Browser/Local Notification ngay lập tức.
     - Thêm nút 1 chạm `Bật thông báo trình duyệt` ngay đầu trang Giám sát trên Web khi quyền ở trạng thái `default`; tăng tốc fallback polling khi mất WSS từ `5s` xuống `3s`.
   - **Ngôi nhà 2.5D (`SmartHome25DView.tsx`):** Phóng lớn SVG (`height={336}`, `viewBox="0 0 500 312"`), đặt rõ `fontFamily="system-ui, -apple-system, BlinkMacSystemFont, sans-serif"` khắc phục lỗi tràn font serif trên Web, vẽ rõ **2 cửa** (`Cửa 1`, `Cửa 2`) kèm 2 pill trạng thái riêng biệt bên trái và sắp xếp toàn bộ nhãn (`Khí hậu`, `Rèm`, `UPS`, `Radar`, `Vườn`, `Relay`, `PM2.5/Gas`) tách bạch không đè lên nhau.
3. **Phân hệ chịu tác động:** `firmware/sketch.ino`, `server/src/services/rule-engine.service.ts`, `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`, `mobile/src/features/dashboard/presentation/screens/DashboardScreen.tsx`, `mobile/src/features/controls/presentation/components/SmartHome25DView.tsx`, `.agents/memory/PROMPT_TRACE.md`.
4. **Ràng buộc bất biến:** Giữ nguyên hợp đồng 13 topic MQTT, `editorial-taste-ui`, không lộ secret.
5. **Tiêu chí nghiệm thu:** `mobile` `tsc --noEmit` & `server` `tsc --noEmit && npm run build` đạt exit `0`; commit & push lên `origin/main`.
6. **Quyết định xử lý:** Đã triển khai đầy đủ trên cả 3 phân hệ Firmware/Server/Mobile và đẩy lên GitHub (lưu ý người dùng cần copy `firmware/sketch.ino` mới lên Wokwi để có hiệu lực phần Edge ~0.8s).


---

## [TRACE-34] 2026-12-10 — Cưỡng chế Ngừng Tưới / Tắt Relay Tức Thì Khi Độ Ẩm Đất ≥ 45% Trên Cả 3 Tầng

1. **Mục tiêu gốc:** Fix triệt để tình trạng độ ẩm đất `≥ 45%` nhưng Bơm tưới / Relay vẫn đang bật.
2. **Đặc tả chuẩn hóa:**
   - **Nguyên nhân gốc:** (a) Server `rule-engine.service.ts` dùng điều kiện `!device.securityArmed` (mà `securityArmed` mặc định `true`) và đòi `autoPumpWasOn || crossedWet` nên bỏ qua khi Relay đang bật sẵn; (b) Firmware `sketch.ino` bị `manualRelayOverride` chặn; (c) Mobile `useDashboardStore.ts` bị `simManualRelayOverride` giữ ON trong chế độ mô phỏng và chưa tự gửi lệnh tắt khi nhận live telemetry.
   - **Khắc phục 3 tầng:** Khi `soilMoisture >= 45%` và **không có báo động xâm nhập cửa** (`!(securityArmed && (door1Open || door2Open))`), **luôn tắt Relay ngay lập tức** ở cả Firmware (`sketch.ino`), Server (`rule-engine.service.ts` + `mqtt.service.ts`) và Mobile/Web (`useDashboardStore.ts` cả Live MQTT lẫn Mô phỏng).
3. **Phân hệ chịu tác động:** `firmware/sketch.ino`, `server/src/services/mqtt.service.ts`, `server/src/services/rule-engine.service.ts`, `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts`, `.agents/memory/PROMPT_TRACE.md`.
4. **Tiêu chí nghiệm thu:** `mobile` `tsc --noEmit` & `server` `tsc --noEmit && npm run build` đạt exit `0`; push `origin/main`.


---

## [TRACE-35] 2026-12-10 — Xây dựng Trang `/architecture` (Ánh xạ Dọc, Ngang, Chức năng & Vai trò Công nghệ)

1. **Mục tiêu gốc:** Viết trang `http://localhost:8081/architecture` (truy cập được cả qua URL trực tiếp lẫn trong trang Cài đặt) mô tả tổng quan dự án ánh xạ ngang dọc, ánh xạ tới các chức năng, và tổng quan về các công nghệ với vai trò của từng thành phần, tham khảo `references/diagram/`.
2. **Đặc tả chuẩn hóa:**
   - Tạo `mobile/src/features/security/presentation/screens/ArchitectureScreen.tsx` theo `editorial-taste-ui` gồm 3 phần tương tác kèm bộ lọc tab (`Tất cả`, `Chiều dọc`, `Chiều ngang`, `Công nghệ & Vai trò`):
     1. **Ánh xạ chiều dọc:** Sơ đồ SVG 3 tầng (`ESP32 Wokwi` ↔ `EMQX + Render + Supabase + Upstash` ↔ `React Native App`) + 4 luồng dữ liệu xuyên tầng (Telemetry, Điều khiển 2 chiều, Keypad 3x4, Push 3 trạng thái).
     2. **Ánh xạ chiều ngang:** Ma trận tương tác 6 nhóm chức năng (`Chiếu sáng`, `An ninh`, `Khí hậu`, `Rèm & Cổng`, `An toàn`, `Ngữ cảnh & 2.5D`) từ Biên → Cloud → App kèm nút điều hướng trực tiếp tới tab chức năng tương ứng + 2 lớp kỹ thuật xuyên suốt (Bảo mật đa lớp, Chịu lỗi & Phục hồi).
     3. **Công nghệ & Vai trò:** Bảng giải thích rõ vai trò, giao thức và ảnh hưởng của 7 thành phần cốt lõi (ESP32 FreeRTOS, EMQX Cloud v5, Render Node.js/TS, Supabase PostgreSQL 16, Upstash Redis + BullMQ, Expo Push / FCM, React Native + Expo 54).
   - Cấu hình `linking` trong `AppNavigator.tsx` (`Architecture: 'architecture'`) & bổ sung thẻ truy cập nhanh ngay trong `SettingsScreen.tsx`.
3. **Phân hệ chịu tác động:** `mobile/src/features/security/presentation/screens/ArchitectureScreen.tsx`, `mobile/src/features/security/presentation/screens/SettingsScreen.tsx`, `mobile/src/navigation/AppNavigator.tsx`, `mobile/src/navigation/navigationRef.ts`, `.agents/memory/PROMPT_TRACE.md`.
4. **Tiêu chí nghiệm thu:** `cd mobile && npm run typecheck` đạt exit `0`; commit & push `origin/main`.
