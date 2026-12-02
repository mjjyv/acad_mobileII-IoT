# Kế hoạch Triển khai lại Lab 3 (Mobile App React Native TypeScript) theo 6 Nhóm Chức năng

- **Ngày lập:** 2026-12-02
- **Tham chiếu chuẩn:**
  - [acad_mobileII-final-project-functions.md](../UPDATE/acad_mobileII-final-project-functions.md)
  - [acad_mobileII-final-project-agent-guide-02.md](../UPDATE/acad_mobileII-final-project-agent-guide-02.md)
  - [phieu-cham.md](../phieu-cham.md) (`Mobile React Native 60% – Server/Broker 20% – ESP32 20%`)
  - Bản lưu trữ mã nguồn tham chiếu: [references/templates/lab3-mobile-v1/](../templates/lab3-mobile-v1/)

---

## Nguyên tắc Triển khai & Ràng buộc Bất biến (`AGENTS.md`)
1. **Không phá vỡ Lab 1 (`firmware/`) và Lab 2 (`server/` + EMQX Cloud):** Dùng nguyên hợp đồng MQTT `WSS :8084` (`homeowner_01`) và REST API đã kiểm thử thông suốt.
2. **Kiến trúc bắt buộc:** React Native TypeScript (Expo SDK 52), **Clean Architecture + MVVM** (`src/core/`, `src/features/{auth,dashboard,security}/`, `src/navigation/`), validate mọi input & gói MQTT bằng `zod`.
3. **Chống suy giảm chất lượng:** Tập trung các tính năng khả thi cao (`85–95/100`), giữ cố định các thành phần không nên mở rộng phức tạp ở Nhóm 1 & Nhóm 4 (Dimming/HCL/Giọng nói, Servo/Mưa, Camera AI).
4. **Quy tắc bàn giao từng Phase:** Sau khi hoàn thành và kiểm chứng (`tsc --noEmit` + test UI) mỗi Phase, **BẮT BUỘC** xuất bản **Tổng kết Phase** + **Hướng dẫn sử dụng chi tiết** và đẩy lên GitHub.

---

## Lộ trình 5 Phase chính (Bám sát 6 Nhóm Chức năng)

### Phase 0 — Nền tảng Core, Auth & Kết nối Broker Thời gian thực
- **Mục tiêu:** Dựng bộ khung Clean Architecture + MVVM, luồng đăng nhập JWT và kết nối EMQX Cloud `WSS :8084` ổn định.
- **Thành phần triển khai:**
  - `src/core/theme/tokens.ts`, `src/core/config/env.ts` (hỗ trợ preset `Local :3100` & `Render Cloud`), `src/core/utils/validators.ts`.
  - `src/core/network/apiClient.ts` (Axios + JWT interceptor) & `mqttService.ts` (`paho-mqtt` `WSS :8084`, `Retain` + `LWT`, `zod.safeParse()`, dừng retry khi `CONNACK 4/5`, exponential backoff khi rớt mạng).
  - `src/features/auth/` (`useAuthStore.ts`, `LoginScreen.tsx`) & `src/navigation/` (`AppNavigator.tsx`, `navigationRef.ts`).
  - `ConnectionBanner.tsx` (Banner trạng thái kép `EMQX Broker WSS` + `Thiết bị ESP32 LWT` + nút `Thử lại` / `Sửa MQTT`).
- **Nghiệm thu:** Đăng nhập JWT thành công, tự động kết nối EMQX `WSS :8084` chuyển `CONNECTED` + `ONLINE (LWT)`, và tự fallback REST polling `5s` nếu chưa nhập mật khẩu MQTT.
- **Đầu ra sau Phase:** *Tổng kết Phase 0 & Hướng dẫn đăng nhập, chọn API Preset (`Local`/`Render`), nhập mật khẩu `homeowner_01`.*

---

### Phase 1 — Nhóm 3 (Climate Control) & Nhóm 5 (Safety Sensors): Giám sát Môi trường, Biểu đồ & Luật Tự động hóa
- **Phạm vi chức năng (`acad_mobileII-final-project-functions.md`):**
  - *Nhóm 3 (Khả thi 90/100):* Theo dõi nhiệt độ, độ ẩm (`DHT22`), bụi mịn `PM2.5`, độ ẩm đất (`ADC1`), biểu đồ biến thiên lịch sử, và tự động hóa theo ngưỡng. *(Không làm điều khiển IR điều hòa/TV hay đo công suất kWh).*
  - *Nhóm 5 (Khả thi 85/100):* Giám sát nguồn dự phòng `UPS` (`< 3.3V`) và bụi mịn `PM2.5` (`> 150 µg/m³`), đổi màu cảnh báo trực quan khi vượt ngưỡng. *(Không gắn thêm cảm biến rò nước/van nước vật lý).*
- **Thành phần triển khai:**
  - `features/dashboard/domain/entities.ts` (`SensorTelemetry`, `AutomationRule`, các hàm ngưỡng chuẩn `isUpsLow < 3.3`, `isAirPolluted > 150`, `isSoilDry < 30`, `isTempHigh > 38`).
  - `deviceRepository.ts` + `useDashboardStore.ts` + `SensorCard.tsx` + `DashboardScreen.tsx` (lưới 6 chỉ số).
  - `SensorChartScreen.tsx`: Biểu đồ đường `react-native-svg`, 5 chip metric (`Nhiệt độ`, `Độ ẩm`, `PM2.5`, `Độ ẩm đất`, `UPS`), thống kê Min/Avg/Max.
  - Phần **Automation Rules & Rule Builder** trên `SecurityScreen.tsx` (`GET/POST/PUT/DELETE /rules` + Zod validate ngưỡng).
- **Nghiệm thu:** Số liệu real-time từ Wokwi khớp chính xác, thẻ tự đổi màu cảnh báo đúng ngưỡng `3.3V` / `150`, biểu đồ vẽ mượt theo dữ liệu PostgreSQL, tạo/sửa/bật-tắt/xóa Rule thành công.
- **Đầu ra sau Phase:** *Tổng kết Phase 1 & Hướng dẫn xem chỉ số, đọc biểu đồ lịch sử, tạo/sửa/xóa Luật tự động hóa và test vặn biến trở Wokwi.*

---

### Phase 2 — Nhóm 2 (Smart Security): Kiểm soát Cửa, Keypad 3x4, Nhật ký & Push Notification 3 Trạng thái
- **Phạm vi chức năng (`acad_mobileII-final-project-functions.md`):**
  - *Nhóm 2 (Khả thi 95/100):* Giám sát 2 cửa (`Door 1`, `Door 2`), khoảng cách vật cản (`HC-SR04`), bật/tắt `Chế độ An ninh (Armed)` `QoS 1`, đổi mã PIN Keypad 3x4 từ xa (`^\d{4}$`), tra cứu & lọc Nhật ký ra vào, và nhận cảnh báo khẩn cấp qua Push Notification ở đủ 3 trạng thái (*Foreground / Background / Terminated*). *(Không làm Camera AI, vân tay/khuôn mặt/thẻ từ, guest OTP).*
- **Thành phần triển khai:**
  - Khối **Cảm biến Cửa & Xâm nhập** + công tắc `Chế độ An ninh (Armed)` (`RelayControlCard.tsx`) chờ xác nhận `state/security`.
  - Phần **Đổi mã PIN 4 số** & **Nhật ký Ra vào lọc theo loại** (`Tất cả | An ninh / Keypad | Điều khiển & Scene`) trên `SecurityScreen.tsx`.
  - `AlertDetailScreen.tsx`: Chi tiết sự cố + nút phản ứng nhanh `Tắt Relay / Còi báo động`.
  - `pushNotificationService.ts`: Kênh Android `smarthome_critical_alerts`, đăng ký/hủy token (`/notifications/token`), xử lý 3 trạng thái + Deep Link, chặn an toàn API không hỗ trợ trên Web (`Platform.OS === 'web'`).
- **Nghiệm thu:** Đổi PIN `2580` đồng bộ xuống DB, sai PIN 3 lần trên Keypad ghi `KEYPAD_FAIL` + cảnh báo, mở cửa khi `Armed` hiện cảnh báo đỏ, chạm log/test Notification mở thẳng `AlertDetail`.
- **Đầu ra sau Phase:** *Tổng kết Phase 2 & Hướng dẫn sử dụng Khóa Keypad 3x4 trên Wokwi, đổi PIN từ xa, lọc nhật ký và xử lý cảnh báo.*

---

### Phase 3 — Nhóm 1 (Smart Lighting), Nhóm 4 (Shades/Gates), Nhóm 6 (Smart Scenes) & Ngôi nhà Trực quan 2.5D
- **Phạm vi chức năng (`acad_mobileII-final-project-functions.md`):**
  - *Nhóm 1 (Khả thi 75/100 — phần lõi):* Bật/tắt tải đèn (`Relay` + `led_load` trên Wokwi) từ xa với `QoS 1` hai chiều. *(Không làm Dimming, màu RGB/HCL, Giọng nói).*
  - *Nhóm 4 (Khả thi 70/100 — phần lõi):* Phản ánh trạng thái mở chốt cửa 5s khi mở khóa bằng Keypad. *(Không gắn Servo kéo rèm % hay cảm biến mưa).*
  - *Nhóm 6 (Khả thi 85/100 — trọng tâm):* **Kịch bản sống 1 chạm (Smart Scenes)** kích hoạt đồng thời `Relay + Armed` (`Về nhà`, `Ra ngoài`, `Ban đêm`) kèm ghi nhật ký `SCENE_RUN`.
- **Thành phần triển khai:**
  - `SmartScenesCard.tsx`: 3 nút 1 chạm gọi song song `cmd/relay` + `cmd/security` và `POST /api/v1/devices/:code/scenes/:sceneId`.
  - `SmartHomeVisualCard.tsx`: **Mô hình Ngôi nhà Trực quan 2.5D Isometric SVG** hiển thị mái nhà Khiên An ninh (`LOCK/OPEN`), cửa sổ đèn phòng khách sáng vàng khi Relay BẬT, 2 cánh cửa đóng/mở chớp đỏ, sân vườn độ ẩm đất, thẻ PM2.5, radar HC-SR04, pin UPS và 2 nút thao tác nhanh bên dưới.
  - Hoàn thiện `SettingsScreen.tsx` (sửa cấu hình Server/EMQX WSS, test Notification, Đăng xuất).
- **Nghiệm thu:** Bấm `Về nhà` / `Ra ngoài` / `Ban đêm` hoặc chạm trực tiếp dưới Ngôi nhà 2.5D đồng bộ tức thì với đèn LED & OLED trên Wokwi.
- **Đầu ra sau Phase:** *Tổng kết Phase 3 & Hướng dẫn thao tác Ngôi nhà 2.5D, kích hoạt 3 Kịch bản sống 1 chạm và quản trị cấu hình trong Cài đặt.*

---

### Phase 4 — Kiểm thử E2E Toàn hệ thống (`TC-01..TC-08`) & Đóng gói Nộp bài
- **Mục tiêu:** Đảm bảo 0 lỗi TypeScript (`tsc --noEmit`), sạch Console Web/Expo Go, kiểm thử đầy đủ `TC-01` → `TC-08` trên 3 tầng Wokwi ↔ EMQX Cloud ↔ Render/Local Backend ↔ Mobile App.
- **Đầu ra sau Phase:** *Tổng kết toàn đồ án, đối chiếu 6 sản phẩm nộp bài theo `phieu-cham.md`, kịch bản quay video demo song song Wokwi + Mobile.*
