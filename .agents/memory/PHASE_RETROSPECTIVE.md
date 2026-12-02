# PHASE_RETROSPECTIVE — Nhật ký Luồng Làm việc Hiệu quả & Trích dẫn Tài liệu

> Ghi nhận các chiến lược thực thi mang lại hiệu quả cao nhất theo từng Phase, **tài liệu & số dòng chính xác đã tham khảo**, và **bài học xử lý các vấn đề kỹ thuật khó**.

---

## Phase 0 & Đồng bộ Tài liệu Nền tảng (`v2.0`)
- **Luồng làm việc hiệu quả nhất:** Đọc **toàn bộ** thư mục đầu vào trước khi viết 1 dòng code hay tài liệu (Audit-First), lập bảng ma trận đối chiếu mâu thuẫn với `phieu-cham.md` rồi chạy script Python kiểm tra từ khóa lỗi thời và broken links sau khi xuất `/docs`.
- **Tài liệu & dòng đã khai thác:**
  - `references/phieu-cham.md#L10-L53`: Xác định 06 đầu mục nộp bài và tỷ trọng bắt buộc **React Native 60% – Broker/Server 20% – ESP32 20%**, từ đó loại bỏ hoàn toàn phương án Flutter + thuần HTTP Polling.
  - `references/plan.md#L1-L50`: Khung chuyển đổi 4 trụ cột MECE sang React Native + Hybrid MQTT/REST + `wokwi-membrane-keypad`.
- **Vấn đề khó đã giải quyết:**
  - *Xung đột tự tưới vs điều khiển từ xa:* Bổ sung **Hysteresis (`< 30%` bật / `>= 45%` tắt)** và cờ `manualRelayOverride` để `TaskSensors` không ghi đè lệnh điều khiển từ Mobile App mỗi 2 giây.

---

## Phase 1 — Thiết bị Biên Mô phỏng Wokwi (`firmware/`)
- **Luồng làm việc hiệu quả nhất:**
  1. Tra cứu trực tiếp tài liệu chính thức của Wokwi trước khi sinh `diagram.json` và `sketch.ino` (thay vì tin hoàn toàn vào bảng liệt kê cũ).
  2. Viết script Python kiểm tra chéo (Parity Check) giữa mọi ID/pin trong `diagram.json` và hằng số `#define PIN_*` trong `sketch.ino` để loại bỏ 100% lỗi nối nhầm chân.
- **Tài liệu & dòng đã khai thác:**
  - `references/WOKWI ONLINE ESP32 SIMULATOR — TECHNICAL SPECIFICATION DOCUMENT.md#L82-L92`: Phân biệt cấu trúc Wokwi Web (`sketch.ino`, `diagram.json`, `libraries.txt`) so với PlatformIO local IDE (`wokwi.toml`), chọn Wokwi Web để tối ưu việc nộp Public Link.
  - `references/WOKWI...SPEC.md#L161, #L211`: Cách dùng `wokwi-membrane-keypad` (bỏ trống `C4` để thành 3x4) và `wokwi-text` để chú thích sơ đồ gọn gàng.
  - *Mẫu khởi tạo Wokwi đầu vào (đã tích hợp vào `firmware/`):* Xác định bo mạch chuẩn `board-esp32-devkit-c-v4` và kết nối `$serialMonitor`.
  - *Tài liệu ngoài Wokwi đã đối chiếu:* Xác minh `wokwi-ssd1306` đã ngừng khuyến nghị, phải dùng `board-ssd1306` (`VCC`, `GND`, `SDA`, `SCL`), và `ArduinoJson` v7 bỏ `StaticJsonDocument`/`createNestedObject` để dùng `JsonDocument`/`.to<JsonObject>()`.
- **Vấn đề khó đã giải quyết:**
  - *Khởi động kích hoạt báo động giả:* Các biến trở `wokwi-potentiometer` mặc định có `attrs.value = "0"` khiến lúc boot `soil = 0%` (bật bơm ngay) và `UPS = 0V` (báo mất điện ngay). Đã đặt `attrs.value` khởi đầu lần lượt `"560"`, `"120"`, `"950"`.
  - *Xung đột Wi-Fi & ADC:* Ép toàn bộ 3 biến trở vào **ADC1** (`GPIO 32, 34, 35`) tránh bị Wi-Fi driver chiếm **ADC2**.

---

## Phase 1.5 — Chuyển đổi Tài liệu sang Hướng 1 (Cloud Miễn phí) & Thiết lập Agent OS
- **Luồng làm việc hiệu quả nhất:** Áp dụng mô hình **Contract-First** kết hợp phân tích hiện trạng máy cục bộ (Debian 13 Xfce) trước khi chọn stack triển khai; tách bạch hoàn toàn lớp điều hành Agent (`AGENTS.md` + `.agents/`), tài liệu chính thức (`docs/`) và kho tham khảo đóng băng (`references/`).
- **Tài liệu & dòng đã khai thác:**
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L70-L120`: Bảng đánh giá khả thi 6 nhóm chức năng SmartHome (ưu tiên Nhóm 2, 3, 5, 6 đạt `85–95/100`, tránh sa đà vào Camera AI hay HCL).
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L126-L162`: Quy trình **Contract-First** phát triển song song Wokwi và React Native (test bằng MQTTX) ngay sau khi dựng Broker.
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L288-L325`: Phân tích kỹ thuật giải thích lý do **Render Free chặn raw TCP `:1883`** và ngủ đông sau 15 phút $\rightarrow$ chốt **Hướng 1** (`HiveMQ Cloud Serverless 8883/8884` + `Render` + `Neon/Supabase` + `Upstash`).
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-update.md#L94-L157`: Ma trận cập nhật 8 tệp `/docs` + `README.md` + 3 tệp cấu hình/code và bộ 4 tiêu chí rà soát hậu cập nhật (cấm sót `9001`, `1883`, `mosquitto.conf`, `pwfile`).
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-update.md#L164-L289`: Kết quả rà soát công cụ trên Debian 13 (`git 2.47.3`, `node v22.23.4`, `npm 10.9.9`, thiếu `docker`/`java`/`adb`) $\rightarrow$ hướng dẫn cài `mosquitto-clients` và ưu tiên Expo Go cho React Native.
- **Vấn đề khó đã giải quyết:**
  - *Tràn Stack FreeRTOS khi bật TLS (`WiFiClientSecure`) trên ESP32:* Chuyển từ TCP `:1883` (`WiFiClient`) sang MQTTS `:8883` (`WiFiClientSecure`) dùng thư viện `mbedTLS` tiêu tốn nhiều bộ nhớ ngăn xếp khi handshake. Đã tăng stack của `TaskCloudSync` từ `8192` lên **`16384` bytes** và thêm `espClient.setInsecure()` để ngăn crash `Stack canary watchpoint triggered` khi kết nối Broker TLS.

---

## Phase 1 (Fix) — Chốt EMQX Cloud Serverless & Khắc phục `task_wdt` trên Wokwi
- **Luồng làm việc hiệu quả nhất:** Kết hợp kiểm tra trình duyệt trực tiếp trên Console thực tế (trước khi giả định UI/gói miễn phí vẫn tồn tại) với đọc trực tiếp Serial Monitor crash log (`log-run-wokwi-01.md`).
- **Tài liệu & nguồn đã khai thác:**
  - *Kiểm chứng trực tiếp `app.hivemq.com`:* Phát hiện `Steady Squash/3cac86a3` là Software Broker Docker tự host (gói Lab) và HiveMQ Cloud Serverless Free đã ngừng cấp mới $\rightarrow$ chuyển sang **EMQX Cloud Serverless** (`cloud-intl.emqx.com`, deployment `brokerbro`: `yfdc22a2.ala.asia-southeast1.emqxsl.com`, MQTTS `:8883`, WSS `:8084`).
  - `references/log-run-wokwi-01.md#L15-L21`: Ghi nhận crash `E (9802) task_wdt: Task watchdog got triggered ... - IDLE0 (CPU 0) ... CPU 0: CloudSync` ngay khi bắt tay TLS tới `:8883`.
- **Vấn đề khó đã giải quyết:**
  - *Task Watchdog (`IDLE0`) reboot ESP32 trong Wokwi khi chạy TLS Handshake:* Trên trình giả lập WebAssembly Wokwi, `mbedTLS` xử lý handshake tốn > 5 giây và giữ CPU Core 0 (`CloudSync` Priority 2 > `IDLE0` Priority 0), làm `IDLE0` không kịp reset TWDT. Giải pháp: dùng `#if ESP_IDF_VERSION_MAJOR >= 5` gọi `esp_task_wdt_reconfigure()` (và `#else` `esp_task_wdt_init(30, false)`) với `timeout_ms = 30000`, `idle_core_mask = 0`, `trigger_panic = false`, kết hợp `espClient.setHandshakeTimeout(30)` + `espClient.lastError()` để chẩn đoán lỗi TLS/Auth (`rc=5`) rõ ràng trên Serial Monitor.

---

## Phase 2 — Backend Node.js/TypeScript (`/server`)
- **Luồng làm việc hiệu quả nhất:** Song song hóa cài đặt `npm install` với viết mã nguồn Prisma/Services, sau đó chạy `prisma db push` + `prisma:seed` trực tiếp lên Supabase rồi kiểm thử E2E bằng `curl` trên cổng tách biệt (`PORT=3100`) để tránh xung đột với dịch vụ khác đang chạy trên cổng `3000`.
- **Tài liệu & dòng đã khai thác:**
  - `docs/03-broker-backend-api.md#L111-L199`: Lược đồ ERD 6 bảng (`USERS`, `DEVICES`, `SENSOR_LOGS` có index `(device_id, recorded_at DESC)`, `ACCESS_LOGS`, `AUTOMATION_RULES`, `USER_FCM_TOKENS`) và bảng đặc tả 9 RESTful endpoints.
  - `docs/04-push-notification.md#L40-L95`: Hybrid JSON Payload cho FCM/APNs và quản trị vòng đời token (batch 500, pruning `UNREGISTERED`).
- **Vấn đề khó đã giải quyết:**
  - *Tương thích Upstash Redis (`rediss://`) với BullMQ:* Phải cấu hình `maxRetriesPerRequest: null`, `enableReadyCheck: false`, `tls: {}` và nới `stalledInterval: 60000`, `drainDelay: 10` để BullMQ chạy ổn định mà không đốt hết quota miễn phí của Upstash.
  - *Tuần tự hóa `BigInt` & `EADDRINUSE`:* Chuyển `SensorLog.id` / `AccessLog.id` sang `.toString()` trước khi `res.json()`, và phát hiện cổng `3000` trên máy dev có tiến trình khác chiếm dụng nên test E2E qua `PORT=3100`.


---

### Phase 2 (Render Fix) & Phase 3: Mobile App React Native TypeScript (`2026-12-02`)
- **Luồng làm việc hiệu quả nhất:** Tái lập chính xác lỗi Render tại máy local bằng `NODE_ENV=production npm install && npm run build` trước khi sửa; dựng song song tầng `core/` (API + `paho-mqtt` WSS + `zod` + Push 3 trạng thái) và các feature screens (`Dashboard`, `Charts`, `Security`, `AlertDetail`, `Settings`) rồi chốt kiểm chứng bằng `tsc --noEmit`.
- **Trích dẫn tài liệu đã khai thác:**
  - `references/LOG/deploy-failed-4089fdc.txt#L1-L107`: Phát hiện Render chạy `NODE_ENV=production` khiến `npm install` bỏ qua `devDependencies` (`@types/*`, `typescript`, `prisma`) và dùng Node `24.22.1`.
  - `docs/05-uml-react-native-arch.md#L133-L176`: Áp dụng đúng cấu trúc Clean Arch + MVVM, Banner trạng thái kép Broker + ESP32 LWT, `zod.safeParse()` cho mọi gói MQTT đến, và validate PIN 4 chữ số / ngưỡng Rule.
  - `docs/04-push-notification.md`: Triển khai kênh `smarthome_critical_alerts` và listener 3 trạng thái (Foreground / Background / Terminated) điều hướng qua `navigationRef`.
- **Vấn đề kỹ thuật đã giải quyết:**
  - *Render `TS7016` thiếu `@types/*` khi `NODE_ENV=production`:* Chuyển `prisma`, `typescript` và toàn bộ `@types/*` sang `dependencies`, đồng thời ghim `"engines": { "node": ">=20 <23" }` trong `server/package.json` để Render build ổn định mà không cần sửa Build Command thủ công.
  - *MQTT over WSS trên React Native không cần Node core polyfill:* Sử dụng `paho-mqtt` chạy trực tiếp trên `WebSocket` gốc của React Native tới `wss://...:8084/mqtt`, kết hợp exponential backoff và `zod.safeParse()`.


---

### Phase 3 (UX Upgrade: 2.5D Visual House, Smart Scenes & Rule Builder) (`2026-12-02`)
- **Luồng làm việc hiệu quả nhất:** Khóa phạm vi thông minh qua đối chiếu `references/UPDATE/acad_mobileII-final-project-functions.md` với mã nguồn thực tế trước khi code — phát hiện ngay bug lệch ngưỡng `UPS` (`10.5V` vs `3.3V`) và khoảng trống **Nhóm 6 (Smart Scenes)**; nâng cấp đồng bộ từ Backend (`POST /scenes/:sceneId`, `DELETE /rules/:ruleId`) tới UI 2.5D Isometric bằng `react-native-svg`.
- **Trích dẫn tài liệu đã khai thác:**
  - `references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L104-L120`: Xác định Smart Scenes (Nhóm 6 — `85/100`) là nhóm khả thi cao cần hoàn thiện, tránh mở rộng phức tạp Nhóm 1 & 4.
  - `server/prisma/seed.ts#L44-L55` & `firmware/sketch.ino#L64-L66`: Đối chiếu chuẩn ngưỡng `PM2.5 > 150` và `UPS < 3.3V` để đồng bộ sang Mobile UI.
- **Vấn đề kỹ thuật đã giải quyết:**
  - *Tránh rủi ro 3D WebGL trên Expo Go:* Thay thế ý tưởng 3D nặng bằng `SmartHomeVisualCard` 2.5D Isometric dựng trên `react-native-svg` sẵn có, vừa trực quan hóa mọi cảm biến (2 cửa, đèn Relay, bụi PM2.5, đất, HC-SR04, UPS) vừa cho thao tác chạm nhanh.
  - *Stale cache khi fallback polling:* Xóa Redis key `device:${code}:latest` ngay trong `POST /control` và `POST /scenes/:sceneId` để `/latest` phản ánh trạng thái mới ngay lập tức.


---

### Phase A: Mở rộng Phần cứng & Firmware Lab 1 (`2026-12-02`)
- **Luồng làm việc hiệu quả nhất:** Tra cứu trước tên chân chính thức trên `docs.wokwi.com` (`esp:VP` cho GPIO36 ADC1, `AOUT`/`VDD`/`DIN`/`PWM`, và giá trị mặc định `ppm = 400` của `wokwi-gas-sensor`) để tránh lỗi dây nối hoặc cảnh báo giả ngay lúc boot Wokwi.
- **Trích dẫn tài liệu đã khai thác:**
  - `docs/02-hardware-wokwi.md#L26-L44`: Quy hoạch pinout trống an toàn tránh xung đột ADC2 Wi-Fi.
  - `references/updates/2026-12-02-master-rebuild-plan.md`: Khóa đúng 3 linh kiện mở rộng khả thi (`NeoPixel`, `Servo`, `Gas MQ2`).
- **Vấn đề kỹ thuật đã phòng ngừa:**
  - *Báo động giả `wokwi-gas-sensor` lúc boot & tràn buffer PubSubClient:* Đặt `"attrs": { "ppm": "250" }`, nối `VCC -> esp:3V3` khớp ngưỡng ADC 3.3V, đặt ngưỡng cảnh báo `> 600 ppm` (phục hồi `<= 450 ppm`), và tăng `mqtt.setBufferSize(1024)` cùng `char buf[512]` cho gói Telemetry mở rộng.


---

### Phase B: Đồng bộ Backend, Supabase & Hiệu chỉnh Thực nghiệm MQ2 (`2026-12-02`)
- **Luồng làm việc hiệu quả nhất:** Đẩy schema trực tiếp lên Supabase (`prisma db push`), chạy E2E API ngay trên cổng `:3100` kết nối live với Wokwi & EMQX Cloud, rồi đọc ngược `SensorLog` trong PostgreSQL để kiểm chứng dữ liệu thực từ cảm biến ảo.
- **Trích dẫn tài liệu đã khai thác:**
  - `server/prisma/schema.prisma#L22-L56`: Mở rộng cột có `@default` giúp `prisma db push` lên Supabase thành công trong 3.77s mà không mất bảng hay cần reset DB.
  - `references/updates/2026-12-02-master-rebuild-plan.md`: Đồng bộ 3 kịch bản `HOME`, `AWAY`, `NIGHT` cho đủ Relay + Armed + Đèn RGB + Rèm Servo.
- **Vấn đề kỹ thuật đã giải quyết:**
  - *Đặc tuyến `AOUT` mặc định của `wokwi-gas-sensor` trên Wokwi:* Khi chạy live `sketch.ino` Phase A ở trạng thái mặc định `ppm="250"`, `SensorLog` trong Supabase ghi nhận `gasPpm = 885` (`rawGas ≈ 3624/4095`), vượt ngưỡng `600`. Đã hiệu chỉnh trong `firmware/sketch.ino` (`constrain(map(rawGas, 3400, 4095, 150, 1000), 0, 1000)`) để không khí sạch hiển thị `~420 ppm` an toàn và khi kéo cao trên Wokwi mới vượt `> 600 ppm`.


---

### Lab 3 — Phase 0: Core Clean Architecture, Auth & EMQX WSS (`2026-12-02`)
- **Luồng làm việc hiệu quả nhất:** Thiết kế tầng `src/core/` và `domain/entities.ts` dùng ngay hợp đồng dữ liệu đầy đủ của Phase A/B (`gasPpm`, `lightOn/Brightness/Mode`, `shadePercent`, `gas_ppm` rule) ngay từ Phase 0, sau đó nối màn hình `LoginScreen`, `DashboardScreen` (snapshot & banner) và `SettingsScreen` để chạy thử nghiệm tức thì.
- **Trích dẫn tài liệu đã khai thác:**
  - `references/updates/2026-12-02-master-rebuild-plan.md`: Bám sát phạm vi Phase 0 và quy chuẩn Tổng kết + HDSD sau phase.
  - `docs/05-uml-react-native-arch.md#L133-L176`: Cấu trúc `core/`, `features/`, `navigation/` + `zod.safeParse()` + exponential backoff.
- **Vấn đề kỹ thuật đã cải tiến so với v1:**
  - *Icon Bottom Tab sắc nét đa nền tảng:* Thay thế ký tự Emoji đơn sắc trên Linux/Web bằng icon SVG vector (`react-native-svg`) đổi màu theo `focused` trong `AppNavigator.tsx`.

---

### Bổ sung sau Phase 0 — Chuẩn hóa Editorial Taste UI (Medium + Substack + `taste-skill`)

- **Luồng hiệu quả:** Khảo sát trực tiếp DOM/bố cục thật trên `medium.com` và `substack.com` kết hợp đọc chọn lọc tài liệu nguyên lý thiết kế (`system.md`, `cards.md`, `palettes.json`) rồi tổng hợp thành skill thuần React Native (`.agents/skills/editorial-taste-ui/SKILL.md`) giúp chuẩn hóa đồng nhất toàn bộ `mobile/` mà không kéo phình repo.
- **Tài liệu & Tham chiếu đã lưu:**
  - `references/specs/editorial-ui-references.md`
  - `references/specs/substack-feed-reference.png`
  - `.agents/skills/editorial-taste-ui/SKILL.md` (được gắn bắt buộc trong `AGENTS.md` mục 1.3 và `.agents/memory/PROJECT_CORE.md` mục 2 cho Phases 1–4).
- **Vấn đề kỹ thuật / Bảo mật đã xử lý:** Gói `design-taste-frontend` cài từ `Leonxlnx/taste-skill` phát sinh cảnh báo bảo mật nghiêm trọng từ `skills.sh` trên `library/sites.json` kèm gần 40MB asset HTML không phục vụ React Native. Giải pháp: trích xuất duy nhất quy tắc thiết kế sạch vào `editorial-taste-ui` và xóa triệt để `.agents/skills/design-taste-frontend` cùng `skills-lock.json`.

---

### Lab 3 — Phase 1 (Nhóm 3 Khí hậu & Nhóm 5 An toàn Môi trường)

- **Luồng hiệu quả:** Tách logic đánh giá ngưỡng & định dạng nhãn luật vào `domain/entities.ts` và `domain/ruleMeta.ts` giúp `SafetyAlertBanner`, `SensorCard`, `DashboardScreen`, `SensorChartScreen` và `AutomationRulesSection` dùng chung một nguồn chân lý duy nhất; kiểm chứng E2E trực tiếp với PostgreSQL qua browser subagent trên 3 kích thước màn hình (`1300x778`, `680x778`, `390x844`) giúp bắt ngay lỗi cắt chữ Bottom Tab và tràn tên thẻ hẹp trước khi commit.
- **Tài liệu đã khai thác chính:**
  - `references/updates/2026-12-02-master-rebuild-plan.md#L57-L61`
  - `references/updates/2026-12-02-lab3-rebuild-6-groups-plan.md#L34-L45`
  - `server/src/routes/device.routes.ts#L78-L122`, `#L365-L438` (hợp đồng `/sensors/history` có `gasPpm` và CRUD `/rules`)
  - `firmware/sketch.ino#L67-L73` (đối chiếu ngưỡng chính xác `gas > 600 / hồi 450`, `pm25 > 150`, `soil < 30 / 45`, `ups < 3.30 / 3.60`)
  - `.agents/skills/editorial-taste-ui/SKILL.md#L12-L42`
- **Vấn đề kỹ thuật đã giải quyết:**
  1. `Alert.alert` với callback nút xác nhận không thực thi trên `react-native-web` -> triển khai nút xác nhận xóa 2 bước nội tuyến (`Xóa` → `Xác nhận` / `Hủy`) cùng banner phản hồi inline chạy đồng nhất cả Web và Mobile.
  2. Chiều rộng cố định `Dimensions.get('window').width` làm SVG tràn khung `maxWidth: 720` trên desktop -> dùng `onLayout` đo chiều rộng thực tế của vùng chứa SVG.
  3. Nhãn Bottom Tab bị cắt vài pixel khi rớt xuống dưới icon ở `< 768px` -> nâng `tabBarStyle.height` lên `68px` (`paddingBottom: 8`).

---

### Bổ sung Phase 1 — Data Simulation (Random Walk + Spike), Hover Preview SVG & Bố cục 90% chia 6/4

- **Luồng hiệu quả:** Thiết kế `sensorSimulator.ts` theo mô hình Mean-Reverting Random Walk + chế độ `AUTO` giúp vừa minh họa dao động và đột biến sống động ngay khi Wokwi Offline, vừa nhường toàn quyền tức thì cho dữ liệu thật từ ESP32 qua EMQX MQTT khi Online (không phá vỡ `phieu-cham.md`).
- **Tài liệu & Skill đã tham chiếu:**
  - `.agents/skills/editorial-taste-ui/SKILL.md#L12-L42` (lựa chọn 3 tông nền phân vùng `#F3F6F2`, `#FBF6F0`, `#F3F2EE` vẫn giữ `>92%` trung tính ấm).
  - `mobile/node_modules/react-native/Libraries/Components/Pressable/Pressable.d.ts#L41` (xác nhận props chuẩn `onHoverIn` / `onHoverOut`).
- **Vấn đề kỹ thuật đã giải quyết:**
  1. Stacking context giữa hàng lưới trên (`Nhiệt độ`) và khối anh em cùng cấp bên dưới (`Relay tải`) khiến phần đáy popup hover bị che -> thêm `gridElevatedZ: { zIndex: 90 }` khi đang hover trong zone đó và đặt `pointerEvents="none"` cho popup.
  2. Flex wrap ngang của `SimulationControlBar` trên màn hình `390px` đẩy nút `Gây đột biến ngay` tràn mép phải -> chuyển `flexDirection: 'column'` cho `< 920px` để mọi nút tự gập thành 2 hàng gọn bên trong thẻ.

---

### Lab 3 — Phase 2 (Nhóm 2: An ninh 2 cửa, Keypad 3x4, Nhật ký & Push Notification 3 trạng thái)

- **Luồng hiệu quả:** Đối chiếu chữ ký `NotificationBehavior` trực tiếp trong `mobile/node_modules/expo-notifications/build/Notifications.types.d.ts#L601-L609` trước khi viết `pushNotificationService.ts` giúp tránh lỗi compile `shouldShowAlert` đã deprecated ở Expo SDK 54; việc bọc các thành phần mới (`DoorSecurityCard`, `KeypadPinSection`, `AccessLogsSection`) tách biệt rõ ràng giữ `SecurityScreen` và `DashboardScreen` gọn gàng.
- **Tài liệu đã khai thác chính:**
  - `docs/04-push-notification.md#L100-L131` (kiến trúc 3 trạng thái Push + Deep Link)
  - `server/src/routes/device.routes.ts#L124-L256`, `#L440-L469` (hợp đồng `/access-logs`, `/control`, `/pin`)
  - `server/src/routes/notification.routes.ts#L13-L45` (`POST/DELETE /notifications/token`)
  - `mobile/node_modules/expo-notifications/build/Notifications.types.d.ts#L601-L609` (`shouldShowBanner`, `shouldShowList`)
- **Vấn đề kỹ thuật đã giải quyết:** Đặt `DoorSecurityCard` ngay dưới `safetyZone` (cột `4/10`) với `zIndex: 1` giúp giữ nguyên vị trí nổi trên của popup Hover `Gas / Khói` và `PM2.5` (`zIndex: 60`); dùng inline feedback banner trong `KeypadPinSection` thay cho `Alert.alert` để thông báo lỗi/thành công hiển thị rõ trên cả Web và Expo Go.

---

### Nâng cấp Khép kín Pre-Phase 3 (`note-mobile-02.md`)

- **Luồng hiệu quả:** Hợp nhất `resolveMetricRuleThresholds(rules)` trong `domain/entities.ts` giúp `SafetyAlertBanner`, `SensorCard`, `SensorHoverPreview` và `SensorChartScreen` đồng bộ cùng lúc khi chỉnh sửa Luật ở tab `An ninh`; việc cho Server vừa lưu `ACCESS_LOGS` vừa phát `.../alerts` giúp cả Web PWA, Expo Go lẫn Dev Build đều nhận thông báo tức thì.
- **Tài liệu đã khai thác chính:**
  - `references/updates/note-mobile-02.md#L16-L96` (3 điểm lệch pha, Alert State Machine, Cooldown, LWT Offline Lock, 2 kênh Notification `safety_critical` / `rule_warning`)
  - `server/src/index.ts#L10-L12` & `server/src/queues/push.queue.ts#L36-L112`
- **Vấn đề kỹ thuật đã phòng ngừa:** Khi Server `rule-engine.service.ts` publish lên `smarthome/{code}/alerts` (`RULE_TRIGGERED`), chính `mqtt.service.ts` cũng đang subscribe `smarthome/+/alerts` -> đã thêm guard `if (alertType === 'RULE_TRIGGERED') return;` để triệt tiêu nguy cơ vòng lặp ghi log / bắn push kép.


---

### Sửa đồng bộ Push Notification, Web Audio API & Safe-Area (`GlobalAlertToast`)

- **Luồng chẩn đoán hiệu quả:** So khớp trực tiếp DB `user_fcm_tokens` + hàng đợi BullMQ `push-notifications` + loopback pub/sub EMQX trên `smarthome/ESP32_SH_01/alerts` cùng lúc giúp tách bạch 3 nguyên nhân khác nhau (mô phỏng chưa gọi `notifyIncomingMqttAlert`, desktop browser notification không tự phát audio, và Expo Go iOS thiếu `extra.eas.projectId` nên rơi về token APNs raw mà Firebase không push trực tiếp được).
- **Tệp & Dòng đã kiểm chứng:**
  - `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts#L218-L238` (`onAlert` MQTT thật) vs `#L370-L444` (`stepSimulation` & `triggerManualSpike`)
  - `mobile/src/core/services/pushNotificationService.ts#L171-L245` (`playWebAlertTone` & `notifyIncomingMqttAlert`)
  - `mobile/src/core/components/GlobalAlertToast.tsx#L8-L30` (`useSafeAreaInsets` offset)
  - `mobile/src/core/network/mqttService.ts#L131-L133`, `#L277-L282` (`topics.wildcard` & `mqttAlertSchema`)
  - `server/src/services/rule-engine.service.ts#L120-L150` (`RULE_TRIGGERED` -> DB log + EMQX `alerts` + `enqueuePushAlert`)
- **Vấn đề kỹ thuật đã giải quyết:** Trên iPhone có Dynamic Island/Notch, `top: 12` cố định làm toast che mất đồng hồ/tai thỏ -> chuyển sang `top: Math.max(insets.top, 8) + 6` dưới `SafeAreaProvider` (`mobile/App.tsx#L8`).


---

### Hoàn thiện Đánh giá Luật tức thì, Giả lập Cửa/Xâm nhập & Trang `An ninh` 6/4

- **Luồng hiệu quả:** Phân tách rõ hai cơ chế: *Luật tự động hóa Cloud* (tùy chỉnh qua app, đánh giá ngay sau `POST/PUT /rules` trên Server và cục bộ ở chế độ `Mô phỏng`) vs *Cơ chế an toàn biên ESP32* (cố định trên MCU khi mất mạng, đặt ở thẻ `Read-only` bên dưới Luật trên cột `4/10` của `SecurityScreen`).
- **Tệp & Dòng đã khai thác:**
  - `server/src/services/rule-engine.service.ts#L78-L101` & `server/src/routes/device.routes.ts#L396-L426` (`evaluateLatestSnapshotForDevice`)
  - `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts#L86-L157`, `#L456-L654` (`evaluateLocalSimulationRules`, `toggleSimulatedDoor`, `silenceIntrusionAlarm`, `hydratePrefs`)
  - `mobile/src/features/security/presentation/screens/SecurityScreen.tsx#L99-L120` (bố cục `6/4` `isWideSplit`) & `AccessLogsSection.tsx#L19-L135` (thu gọn `5` dòng)
  - `firmware/sketch.ino#L299-L312` (`applyRelayLocked(true, true)` khi `INTRUSION`)
- **Vấn đề kỹ thuật đã phòng ngừa:** Trong `stepSimulation`, vòng lặp Random Walk của độ ẩm đất (`≥ 45%`) sẽ tự tắt Relay bơm, có thể vô tình tắt còi báo động mô phỏng nếu người dùng đang test xâm nhập -> đã giữ `simRelayState = true` khi `(door1Open || door2Open) && securityArmed`, và bảo toàn trạng thái `relayState`/`securityArmed` mô phỏng trong `refreshLatest`/`onTelemetry`.


---

### Sửa Relay mô phỏng, Sửa đầy đủ Luật, Navbar Sự kiện & Màu phân vùng `An ninh`

- **Luồng hiệu quả:** Gom toàn bộ persistence phụ (`smarthome_ui_prefs_v1`, `smarthome_recent_alerts_v1`, `smarthome_checked_logs_v1`) vào `hydratePrefs()` qua `Promise.all` và dùng chung `appendPersistedAlerts` giúp đồng bộ số đếm chưa đọc trên Header bất kể sự kiện phát sinh từ MQTT thật, Simulation hay Rule Engine cục bộ.
- **Tệp & Dòng đã khai thác:**
  - `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts#L62-L85`, `#L636-L700`, `#L806-L860` (`simManualRelayOverride`, `appendPersistedAlerts`, `toggleRelay`, `toggleLogChecked`)
  - `mobile/src/core/components/RecentEventsHeaderButton.tsx#L1-L265` & `mobile/src/navigation/AppNavigator.tsx#L152-L155` (`headerRight`)
  - `mobile/src/features/security/presentation/components/AutomationRulesSection.tsx#L65-L137` (`handleStartEditRule` & `handleSubmitBuilder`)
  - `mobile/src/features/security/presentation/components/AccessLogsSection.tsx#L106-L151` (`✓ Đã kiểm tra` tách khỏi thao tác mở `AlertDetail`)
  - `mobile/src/features/security/presentation/screens/SecurityScreen.tsx#L125-L158`, `#L208-L238` (`zoneSafetyBg`, `zoneRulesBg`, `zoneClimateBg`)
- **Vấn đề kỹ thuật đã giải quyết:** Trong chế độ `AUTO` khi Wokwi Offline, `dataSourceMode` vẫn là `'AUTO'` trong khi `telemetrySource` là `'SIMULATED'` khiến nhánh `dataSourceMode === 'SIMULATION'` bị bỏ qua và tick Random Walk `soilMoisture >= 45%` tự tắt lại Relay $\rightarrow$ sửa điều kiện thành `telemetrySource === 'SIMULATED'` kèm `simManualRelayOverride`.


---

### Ưu tiên Expo Push nền & Khắc phục `HIGH_TEMP (> 38 °C)` khi Wokwi DHT22 tăng cao

- **Luồng chẩn đoán hiệu quả:** Truy vết trực tiếp bản ghi `sensorLog` từ Wokwi (`temperature: 44.7 °C`) đối chiếu với `TaskSensors` (`firmware/sketch.ino`) và `evaluateTelemetryRules` (`server/`) giúp phát hiện ngay điểm mù: mạch biên chỉ có ngưỡng mặc định cho `POWER_LOSS`, `HIGH_PM25`, `GAS_LEAK` mà thiếu `HIGH_TEMP`, nên `SafetyAlertBanner` (có ngưỡng mặc định `> 38 °C` ở UI) hiện cảnh báo đỏ nhưng không phát sinh `AccessLog` hay Push.
- **Tệp & Dòng đã khai thác:**
  - `mobile/src/core/services/pushNotificationService.ts#L144-L162` (`getExpoPushTokenAsync` ưu tiên trước `getDevicePushTokenAsync`)
  - `firmware/sketch.ino#L74-L75`, `#L460-L467` (`TEMP_ALERT_THRESHOLD_C = 38.0f`, `HIGH_TEMP`)
  - `server/src/services/rule-engine.service.ts#L222-L269` & `server/src/services/mqtt.service.ts#L238-L246` (fallback `HIGH_TEMP` kèm lock atomic `SET ... EX 60 NX` chống race giữa 2 luồng)
  - `mobile/src/features/dashboard/presentation/viewmodels/useDashboardStore.ts#L530-L600` & `DashboardScreen.tsx#L85-L94`
- **Vấn đề kỹ thuật đã giải quyết:** Quan sát timestamp `AccessLog` (`109` & `110` cách nhau `339ms`) cho thấy kiểm tra `get` rồi `set` trên Redis dễ bị race khi 2 gói/tiến trình chạy sát nhau $\rightarrow$ đổi sang `redisCache.set(tempCooldownKey, '1', 'EX', 60, 'NX')`.


---

### Lab 3 — Phase 3 (Smart Lighting, Rèm Servo, Smart Scenes & Ngôi nhà 2.5D SVG)

- **Luồng hiệu quả:** Tách feature mới `mobile/src/features/controls/` dựng bằng `react-native-svg` Isometric thuần giúp render sắc nét ở cả Desktop Web lẫn Expo Go iOS/Android mà không cần thư viện WebGL/Three.js nặng nề, dễ gãy trên Metro SDK 54.
- **Tệp & Tài liệu đã khai thác:**
  - `server/src/routes/device.routes.ts#L160-L361` (hợp đồng `/control` cho `light*`/`shadePercent` và `/scenes/:sceneId` `HOME`/`AWAY`/`NIGHT`)
  - `.agents/skills/editorial-taste-ui/SKILL.md#L12-L41` (`zoneClimateBg`, `zoneRulesBg`, `zoneSafetyBg`)
  - `mobile/src/features/controls/presentation/components/SmartHome25DView.tsx` & `ControlsScreen.tsx`
- **Vấn đề kỹ thuật đã giải quyết:**
  1. Polling 5s (`refreshLatest`) ghi đè `lightOn` và `shadePercent` trong chế độ `Mô phỏng` -> đã bảo toàn đủ 6 trường `device` mô phỏng (`relayState`, `securityArmed`, `lightOn`, `lightBrightness`, `lightMode`, `shadePercent`) khi `keepSimulated === true`.
  2. Trên màn hình hẹp `390px` với 5 Bottom Tabs, cỡ chữ `12px` làm chữ `Điều khiển` bị rút gọn thành `Điều khi...` -> giảm `tabBarLabelStyle.fontSize` xuống `11` và bỏ `paddingHorizontal` trên tab item để hiển thị trọn vẹn.


---

### Lab 3 — Phase 4 (Kiểm chứng Toàn trình, Code-Doc Parity v2.3 & Bàn giao)

- **Luồng hiệu quả:** Kết hợp `npm run build` (backend) + `expo install --check` (mobile) + script kiểm tra live API `:3100` (`/health`, `/api-docs/`, `/login`, `/latest`, `/history`, `/rules`, `/access-logs`) + quét E2E 5 tab trên trình duyệt ở cả 2 viewport (`1366x860` và `390x844`) giúp xác nhận toàn trình từ DB đến UI trước khi chốt tài liệu bàn giao.
- **Tệp & Tài liệu đã đồng bộ:**
  - `README.md#L11-L13`, `#L60` (link GitHub `mobile/` & `server/`, tóm tắt Lab 3 Phase 0–4)
  - `docs/00-INDEX.md#L9-L10`, `#L62` (version `v2.3`)
  - `docs/06-testing-handover.md#L55-L94` (checklist bàn giao & bảng đối chiếu 6 nhóm theo đúng NeoPixel, Servo, MQ2, `HIGH_TEMP`, Smart Scenes, Ngôi nhà 2.5D SVG)
  - `mobile/app.json#L29-L35` (`extra.eas.projectId`)
- **Kết quả:** Toàn bộ kiểm thử tự động & trực quan đạt `0` lỗi; sẵn sàng bước deploy Render & đóng gói Báo cáo/Slide/Video.
