# Kế hoạch Chốt Triển khai Toàn diện: Mở rộng Lab 1 → Đồng bộ Lab 2 → Dựng lại Lab 3 từ đầu

- **Ngày chốt:** 2026-12-02
- **Kho lưu trữ bản v1 hoàn chỉnh:** [references/templates/v1-archive/](../templates/v1-archive/) *(chứa `firmware/`, `server/`, `mobile/` bản sạch trước khi tái cấu trúc)*
- **Tài liệu đối chiếu chức năng:** [references/functions/functions-plan.md](../functions/functions-plan.md) & [references/phieu-cham.md](../phieu-cham.md)

---

## 1. Phạm vi Mở rộng Khả thi & Phần Bỏ qua (Chốt theo `functions-plan.md`)

### A. Mở rộng Phần cứng Lab 1 trong khả năng (`firmware/`)
Dựa trên bảng phân chân hiện tại của `board-esp32-devkit-c-v4` (`diagram.json`), tận dụng **3 chân trống hoàn toàn an toàn** (không đụng ADC2/strapping/I2C/UART/Keypad):

| Nhóm chức năng mở rộng | Linh kiện Wokwi thêm mới | Chân GPIO ESP32 | Tính năng thực thi được |
| :--- | :--- | :---: | :--- |
| **Nhóm 1: Smart Lighting** | `wokwi-neopixel` (1 LED RGB WS2812B) | **`GPIO 2`** (1 chân Data) | Bật/Tắt, kéo **độ sáng Dimming (`0–100%`)**, đổi **3 nhiệt độ màu** (`COOL` Trắng / `NEUTRAL` Trung tính / `WARM` Vàng). |
| **Nhóm 4: Shades & Gates** | `wokwi-servo` (Servo 0°–180°) | **`GPIO 15`** (1 chân PWM) | Đóng (`0%`), Mở (`100%`), kéo **góc mở Rèm/Cổng theo phần trăm (`0–100%`)**. |
| **Nhóm 5: Safety Sensors** | `wokwi-gas-sensor` (MQ2 Analog) | **`GPIO 36`** (`VP` / `ADC1_CH0`) | Đọc **nồng độ Khí Gas / Khói** trên ADC1 (an toàn khi bật Wi-Fi), cảnh báo khẩn cấp sớm khi vượt ngưỡng. |

### B. Kiên quyết BỎ QUA (Ngoài khả năng Wokwi / Gây phình ngoài Rubric)
- **Nhóm 1:** Chiếu sáng sinh học HCL tự nội suy theo đồng hồ mặt trời, điều khiển bằng giọng nói (Speech-to-Text).
- **Nhóm 2:** Camera AI video stream/nhận diện người, vân tay/khuôn mặt/thẻ từ, mật khẩu khách tạm thời (OTP).
- **Nhóm 3:** Điều khiển điều hòa/TV qua hồng ngoại (IR Blaster), đo công suất điện kWh đa kênh (PZEM-004T).
- **Nhóm 4:** Stepper Motor đa trục, cảm biến mưa vật lý & lịch cron đóng mở tự động theo thời tiết.
- **Nhóm 5:** Cảm biến rò rỉ/ngập nước vật lý & van khóa nước điện từ.
- **Nhóm 6:** Engine kịch bản IFTTT nhiều điều kiện phức tạp lồng ghép.

---

## 2. Lộ trình Triển khai Tuần tự Từng Phase (Từ đầu)

> **Quy tắc bắt buộc sau MỖI Phase:** Chạy kiểm chứng (`compile`/`typecheck`/test thực tế) $\rightarrow$ Xuất bản **Tổng kết Phase** + **Hướng dẫn sử dụng chi tiết** $\rightarrow$ Lưu vết và `git push origin main`.

### Phase A — Mở rộng Phần cứng & Firmware Lab 1 (`firmware/`)
- **Công việc:**
  1. Cập nhật `firmware/diagram.json`: gắn `wokwi-neopixel` (`GPIO 2`), `wokwi-servo` (`GPIO 15`), `wokwi-gas-sensor` (`GPIO 36`), kèm nhãn trực quan.
  2. Cập nhật `firmware/libraries.txt`: thêm `Adafruit NeoPixel` và `ESP32Servo`.
  3. Cập nhật `firmware/sketch.ino`:
     - Đọc `gasPpm` (`ADC1_CH0`), phát cảnh báo `GAS_LEAK` khi vượt ngưỡng (`> 400 ppm`).
     - Subscribe thêm `smarthome/ESP32_SH_01/cmd/light` & `cmd/shade`; Publish thêm `state/light`, `state/shade` (`Retain = true`) và mở rộng gói `telemetry` (`gasPpm`, `lightOn`, `lightBrightness`, `lightMode`, `shadePercent`).
- **Tổng kết & HDSD sau Phase A:** Sơ đồ chân mới, cách copy lên Wokwi Public `482193135723911169` và test xoay MQ2 / quan sát NeoPixel + Servo ngay trên Wokwi.

### Phase B — Đồng bộ Backend & MQTT Contract Lab 2 (`server/`)
- **Công việc:**
  1. Cập nhật `server/prisma/schema.prisma`: thêm `gasPpm` vào `SensorLog`; thêm `lightOn`, `lightBrightness`, `lightMode`, `shadePercent` vào `Device`; mở rộng `AutomationRule.metric` hỗ trợ `gas_ppm` (`prisma db push` lên Supabase).
  2. Cập nhật `mqtt.service.ts`, `rule-engine.service.ts` (bắt sự kiện `gas_ppm`), `device.routes.ts` (`POST /control` & `POST /scenes/:sceneId` điều khiển đồng bộ cả **Đèn NeoPixel + Rèm Servo + Relay + Armed**) và `swagger.ts`.
  3. Kiểm thử E2E toàn bộ endpoint & publish MQTT trên `:3100`, nhắc Deploy Render & cấu hình EMQX ACL Whitelist.
- **Tổng kết & HDSD sau Phase B:** Danh sách API/MQTT mới, cách thử trên Swagger `/api-docs`.

### Phase C — Dọn sạch `mobile/src/` & Dựng lại Lab 3 từ đầu (5 Sub-Phases theo 6 Nhóm Chức năng)

#### Lab 3 — Phase 0: Nền tảng Clean Arch + MVVM, Auth & Broker WSS
- Xóa trắng `mobile/src/` cũ (đã có backup an toàn ở `references/templates/v1-archive/mobile/`).
- Dựng lại từ đầu `src/core/{theme,config,utils,network}`, `src/features/auth/`, `src/navigation/`, `ConnectionBanner` kép & fallback REST polling `5s`.
- **Tổng kết & HDSD:** Hướng dẫn cài đặt `.env`, đăng nhập `Local (:3100)` / `Render`, nhập mật khẩu MQTT `homeowner_01` xác nhận xanh `CONNECTED` + `ONLINE`.

#### Lab 3 — Phase 1: Nhóm 3 (Climate Control) & Nhóm 5 (Safety Sensors)
- Màn **Giám sát** 7 thẻ cảm biến (`Nhiệt độ`, `Độ ẩm`, `PM2.5 > 150`, `Khí Gas/Khói > 400`, `Độ ẩm đất < 30%`, `HC-SR04`, `UPS < 3.3V`).
- Màn **Biểu đồ Lịch sử SVG (`SensorChartScreen`)** với 6 chip metric (thêm `Gas/Khói`).
- Khối **Automation Rules + Rule Builder** (`GET/POST/PUT/DELETE /rules` hỗ trợ `gas_ppm`).
- **Tổng kết & HDSD:** Hướng dẫn theo dõi cảm biến, đọc biểu đồ, tạo Rule cảnh báo Gas/PM2.5/UPS/Đất.

#### Lab 3 — Phase 2: Nhóm 2 (Smart Security)
- Cảm biến 2 cửa + radar `HC-SR04`, bật/tắt `Chế độ An ninh (Armed)` `QoS 1`.
- Đổi mã PIN Keypad 3x4 (`^\d{4}$`), lọc **Nhật ký ra vào** (`Tất cả | An ninh | Điều khiển & Scene`).
- **Push Notification 3 trạng thái** (*Foreground / Background / Terminated*) + Deep Link `AlertDetailScreen` + chặn lỗi nền tảng Web.
- **Tổng kết & HDSD:** Hướng dẫn dùng Keypad 3x4, đổi PIN từ xa, test sai PIN 3 lần khóa 30s và xử lý cảnh báo đột nhập.

#### Lab 3 — Phase 3: Nhóm 1 (Smart Lighting), Nhóm 4 (Shades & Gates), Nhóm 6 (Smart Scenes) & Ngôi nhà 2.5D
- **Nhóm 1 (LightingCard):** Bật/Tắt NeoPixel, thanh trượt **Độ sáng `0–100%`**, 3 nút **Nhiệt độ màu** (`Trắng` / `Trung tính` / `Vàng`), cộng bật/tắt Relay tải.
- **Nhóm 4 (ShadeGateCard):** Nút **Đóng (0%) / Mở 50% / Mở 100%** & thanh trượt kéo góc **Rèm/Cổng Servo (`0–100%`)**.
- **Nhóm 6 (SmartScenesCard):** 3 nút 1 chạm đồng bộ toàn nhà:
  - **🏠 Về nhà:** Đèn `100% Vàng ấm` + Rèm `100%` + Relay `BẬT` + An ninh `TẮT`.
  - **🚪 Ra ngoài:** Đèn `TẮT` + Rèm `0%` + Relay `TẮT` + An ninh `BẬT`.
  - **🌙 Ban đêm:** Đèn ngủ `25% Vàng ấm` + Rèm `0%` + Relay `TẮT` + An ninh `BẬT`.
- **Mô hình Ngôi nhà Trực quan 2.5D (`SmartHomeVisualCard` SVG):** Phản chiếu màu & độ sáng đèn phòng khách theo NeoPixel, độ mở cánh rèm/cổng theo `% Servo`, cảnh báo khói/gas MQ2, 2 cửa, bụi PM2.5, đất, radar và UPS.
- **Tổng kết & HDSD:** Hướng dẫn điều khiển ánh sáng, rèm cổng, kích hoạt 3 Kịch bản sống và xem mô hình 2.5D.

#### Lab 3 — Phase 4: Kiểm thử E2E (`TC-01..TC-08`), Browser/Expo QA & Đóng gói Nộp bài
- Kiểm chứng `tsc --noEmit` cả `server/` + `mobile/`, test trình duyệt `http://localhost:8081/` sạch 0 lỗi console, xác minh thông luồng 3 tầng Wokwi ↔ EMQX ↔ Backend ↔ App.
- Đồng bộ 100% `/docs`, `README.md`, `.agents/memory/*` và chốt 06 sản phẩm bàn giao theo `phieu-cham.md`.
- **Tổng kết & HDSD:** Bảng kiểm nghiệm thu cuối kỳ & kịch bản quay video demo 2 màn hình.
