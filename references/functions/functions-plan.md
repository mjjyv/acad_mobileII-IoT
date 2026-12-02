### Phân tích Chi tiết Từng Nhóm Chức năng

#### 1. Nhóm 2: An ninh và Cảnh báo chống trộm (`Khả thi 95`)
- **Đã triển khai:**
  - Giám sát 2 công tắc cửa giả lập cảm biến từ (`sw_door1`, `sw_door2` trên `GPIO 25, 27` trong [diagram.json](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/firmware/diagram.json#L63-L75)) và siêu âm `HC-SR04` (`GPIO 19, 18`) hiển thị khoảng cách trên App.
  - Khóa Keypad `3x4` (`R1..R4`, `C1..C3`): nhập 4 số + `#`, đối chiếu `bcrypt` trên [mqtt.service.ts](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/server/src/services/mqtt.service.ts#L245-L317), sai 3 lần tự khóa `30s` + bắn cảnh báo.
  - Bật/tắt chế độ `Armed/Disarmed` (`QoS 1` 2 chiều), đổi mã PIN 4 số từ xa (`PUT /devices/:code/pin`), tra cứu nhật ký `ACCESS_LOGS` và màn hình [AlertDetailScreen.tsx](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/mobile/src/features/security/presentation/screens/AlertDetailScreen.tsx).
- **Chưa triển khai:**
  - *Cấp mật khẩu tạm thời có thời hạn (OTP/Guest PIN)* cho khách (hiện DB `Device` chỉ lưu 1 `keypadPinHash`).
  - *Push FCM thật từ Backend khi App tắt hẳn (Killed)*: Backend BullMQ + Firebase Admin đã xong, nhưng Expo Go không đọc `google-services.json` riêng của app — cần chạy qua **EAS / Dev Build** nếu muốn test Killed state từ server thật.
- **Không nên triển khai:**
  - **Camera AI (nhận diện người/vật, live stream) và vân tay/khuôn mặt/thẻ từ:** Wokwi không hỗ trợ stream video hay module sinh trắc học thật; cố nhồi chỉ tăng code giả tạo, dễ trượt khỏi trọng tâm phiếu chấm.

#### 2. Nhóm 3: Điều hòa không khí và Quản lý điện năng (`Khả thi 90`)
- **Đã triển khai:**
  - Giám sát real-time + biểu đồ lịch sử SVG (`GET /sensors/history`): nhiệt độ, độ ẩm (`DHT22`), bụi mịn `PM2.5` (`GPIO 35`), độ ẩm đất (`GPIO 34`).
  - Tự động hóa 2 tầng: tại ESP32 (Hysteresis bật bơm `< 30%`, tắt `>= 45%` trong [sketch.ino#L337-L347](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/firmware/sketch.ino#L337-L347)) và tại Server ([rule-engine.service.ts](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/server/src/services/rule-engine.service.ts)) cho `pm25`, `soil_moisture`, `temperature`, `ups_voltage`.
  - Bật/tắt tải từ xa qua Relay (`GPIO 23`), chỉnh ngưỡng Rule trên [SecurityScreen.tsx](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/mobile/src/features/security/presentation/screens/SecurityScreen.tsx).
- **Chưa triển khai:**
  - Chưa có nút **+ Tạo Rule mới** trên App UI (Backend đã có `POST /devices/:code/rules`, nhưng App hiện mới sửa/bật-tắt 3 rule seed sẵn).
  - *Tự ngắt/tiết kiệm điện theo thời gian hoặc đo công suất kWh*: hiện mới đóng/ngắt tải đơn bằng Relay.
- **Không nên triển khai:**
  - **Điều khiển điều hòa/TV qua hồng ngoại (IR Blaster)** hay **cảm biến dòng/công suất đa kênh (PZEM-004T)**: trên Wokwi khó minh họa trực quan bằng phần cứng thật và không nằm trong rubric chấm điểm.

#### 3. Nhóm 5: Cảnh báo an toàn môi trường (`Khả thi 85`)
- **Đã triển khai:**
  - Giám sát điện áp nguồn dự phòng UPS (`pot_ups` trên `GPIO 32`, dải `0..4.2V`, cảnh báo `< 3.30V` trong [sketch.ino#L65](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/firmware/sketch.ino#L65) và [seed.ts#L54](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/server/prisma/seed.ts#L54)).
  - Cảnh báo bụi mịn PM2.5 (`> 150` trên ESP32/Seed) + gửi cảnh báo mức `CRITICAL/HIGH` kèm nút tắt nhanh Relay trên `AlertDetailScreen`.
- **Chưa triển khai (cần sửa/bổ sung):**
  - **Bug lệch ngưỡng trên Mobile UI:** Trong [entities.ts#L43-L53](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/mobile/src/features/dashboard/domain/entities.ts#L43-L53), hàm `isUpsLow()` đang kiểm tra `< 10.5` (làm mức `3.9V` bình thường bị báo đỏ mất điện) và `isAirPolluted()` đang kiểm tra `> 100` (lệch với `150` của ESP32/Seed).
  - *Cảm biến khói/gas (`wokwi-gas-sensor` MQ2)*: tài liệu `guide-02.md#L115` ghi là khả thi trên Wokwi, nhưng sơ` đại diện cho chất lượng không khí thay vì gắn thêm MQ2.
- **Không nên triển khai:**
  - **Cảm biến rò rỉ nước & van khóa nước vật lý:** Wokwi không có linh kiện cảm biến ngập/van điện từ trực quan; cố thay bằng công tắc/biến trở phụ sẽ trùng lặp vai trò với `pot_soil` và làm rối sơ đồ mạch.

#### 4. Nhóm 6: Thiết lập kịch bản sống — Smart Scenes (`Khả thi 85`)
- **Đã triển khai:**
  - Hạ tầng nền đã sẵn sàng: `POST /api/v1/devices/:code/control` hỗ trợ nhận đồng thời cả `relayState` và `securityArmed`, và MQTT cho phép publish song song `cmd/relay` + `cmd/security`.
- **Chưa triển khai (Khoảng trống lớn nhất dễ ăn điểm):**
  - **Chưa có giao diện Smart Scenes 1 chạm trên Mobile App** (các nút *"Về nhà"*, *"Ra ngoài"*, *"Ban đêm"* kích hoạt tổ hợp Relay + Security Armed chỉ bằng 1 lần chạm, như khuyến nghị trực tiếp ở [acad_mobileII-final-project-agent-guide-02.md#L104-L120](file:///home/debv/Documents/100_academy/acad_it_mobile2/acad_mobileII-final/references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L104-L120)).
- **Không nên triển khai:**
  - **Engine kịch bản phức tạp kiểu IFTTT nhiều điều kiện lồng nhau (AND/OR theo lịch cron phức tạp) hay đồng bộ hàng chục thiết bị giả lập:** Dễ gây phình database & UI mà phần cứng Wokwi chỉ có 1 cụm Relay + LED.

#### 5. Nhóm 1: Điều khiển chiếu sáng thông minh (`Khả thi 75`)
- **Đã triển khai:**
  - Bật/tắt đèn tải (`led_load` màu xanh nối vào `relay` trên `GPIO 23`) từ xa qua Mobile App và tự động theo Rule.
- **Chưa triển khai:**
  - Điều chỉnh độ sáng (Dimming PWM) và đổi nhiệt độ màu (`RGB LED` 3 màu trắng/trung tính/vàng).
- **Không nên triển khai:**
  - **Điều khiển bằng giọng nói (Speech-to-Text)** và **Chiếu sáng sinh học (HCL theo giờ mặt trời):** Phải thêm thư viện thu âm/Speech API dễ lỗi quyền thiết bị & mạng, tốn nhiều công sức ngoài trọng tâm IoT MQTT/REST của phiếu chấm.

#### 6. Nhóm 4: Điều khiển rèm cửa và cổng tự động (`Khả thi 70`)
- **Đã triển khai:**
  - Mô phỏng mở chốt cửa/cổng `5 giây` tự khóa lại (`UNLOCK_RELAY_MS = 5000`) qua Relay khi nhập đúng PIN trên Keypad.
- **Chưa triển khai:**
  - Điều khiển kéo rèm/cổng theo phần trăm (`0°–180°` bằng `wokwi-servo`) và lịch hẹn giờ cố định (`6h30` mở / `12h00` đóng).
- **Không nên triển khai:**
  - **Gắn thêm Stepper Motor, Servo đa trục & cảm biến mưa tự động đóng giếng trời:** Bảng chân ES hầu hết các chân an toàn (chừa chân strapping); đấu thêm động cơ + cảm biến mưa không có trong Wokwi sẽ làm phức tạp mạch, tăng nguy cơ xung đột GPIO và không làm tăng điểm ở phiếu chấm gốc.

---

### Kết luận & Ưu tiên Tối ưu (Ít công nhất, Đạt điểm cao nhất)

Hệ thống đã hoàn thành chuẩn chỉnh **Nhóm 2, Nhóm 3** và **lõi Nhóm 5**, đồng thời tránh đúng các tính năng phình phức tạp ở **Nhóm 1 & Nhóm 4**. Để khớp 100% nhóm khả thi cao (`85–95/100`) của tài liệu, chỉ cần làm đúng **2 việc gọn nhẹ** (không cần đụng mạch Wokwi):
1. **Sửa bug ngưỡng trong `mobile/src/features/dashboard/domain/entities.ts`:** đổi `isUpsLow` từ `< 10.5` sang `< 3.3` và `isAirPolluted` từ `> 100` sang `> 150` để khớp `sketch.ino` và `seed.ts`.
2. **Thêm khối Smart Scenes 1 chạm lên `DashboardScreen.tsx`** (*Về nhà*, *Ra ngoài*, *Ngủ ngon*) gọi đồng thời `cmd/relay` + `cmd/security` để hoàn thiện trọn vẹn **Nhóm 6 (85/100)**.