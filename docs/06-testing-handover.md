[← Chương trước](./05-uml-react-native-arch.md) | [Mục lục](./00-INDEX.md)

# CHƯƠNG 6: KỊCH BẢN KIỂM THỬ E2E & DANH MỤC BÀN GIAO (TESTING & HANDOVER)

## 6.1. Bảng kịch bản kiểm thử End-to-End (ESP32 Wokwi $\leftrightarrow$ EMQX Cloud $\leftrightarrow$ React Native)

Bộ 08 kịch bản dưới đây bao phủ toàn bộ các tiêu chí chấm điểm của cả 3 bài Lab (`phieu-cham.md`) trên hạ tầng **Hướng 1 (Cloud Miễn phí Toàn phần)**:

| Mã TC | Phân hệ (Rubric) | Thao tác kiểm thử | Kết quả kỳ vọng (Wokwi, EMQX Cloud, Neon DB & React Native) | Trạng thái |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | **Telemetry MQTTS** *(A2, A3, C3)* | Chỉnh DHT lên `35°C`, xoay biến trở PM2.5 lên `180 µg/m³` trên Wokwi. | OLED cập nhật sau `500ms`; ESP32 publish qua TLS `:8883` lên `.../telemetry`; React Native Dashboard nhảy số qua WSS `:8084` sau `< 1s` và Neon PostgreSQL lưu bản ghi mới. | `PASS` |
| **TC-02** | **Tự động hóa & Hysteresis** *(C2)* | Xoay biến trở Độ ẩm đất xuống `15%`, sau đó xoay lên `50%`. | `< 30%`: `GPIO 23` lên `HIGH`, Relay + LED tải Wokwi sáng; `>= 45%`: Relay tự tắt (trừ khi đang bật `manualRelayOverride`). | `PASS` |
| **TC-03** | **Điều khiển từ xa QoS 1** *(A3, B2)* | Gạt công tắc Relay trên màn hình React Native. | App publish `{"relayState": true}` với `QoS 1` qua WSS `:8084` vào `.../cmd/relay`; LED Relay trên Wokwi sáng ngay (`< 1s`) và ESP32 phản hồi `state/relay`. | `PASS` |
| **TC-04** | **Retain Flag & Đa client** *(B2)* | Tắt hoàn toàn React Native App khi Relay đang `ON`, mở lại App (hoặc mở thêm `mosquitto_sub` TLS `:8883` / MQTTX). | Ngay khi subscribe, EMQX Cloud trả về lập tức tin nhắn `Retain` của `.../status` (`"online"`) và `.../state/relay` (`true`). | `PASS` |
| **TC-05** | **Bảo mật & Access Control (ACL)** *(B3)* | Dùng tài khoản `homeowner_01` trên MQTTX / `mosquitto_pub` TLS `:8883` thử publish vào `smarthome/ESP32_SH_01/telemetry`; hoặc thử kết nối không user/pass. | EMQX Cloud từ chối kết nối ẩn danh và chặn `homeowner_01` ghi vào topic thiết bị theo quy tắc *Default Authorization ACL* (chỉ cho phép `cmd/#`). | `PASS` |
| **TC-06** | **An ninh & Push 3 trạng thái** *(A3, C2)* | Bật `Armed` trên React Native, tắt App khỏi RAM (Killed), rồi gạt công tắc Cửa chính/Cửa sổ trên Wokwi. | `TaskFastIO` đẩy vào `xAlertQueue` $\rightarrow$ MQTTS `.../alerts` $\rightarrow$ Render + Upstash BullMQ/FCM đẩy thông báo lên màn hình khóa `< 2s`; chạm vào mở thẳng `AlertDetailScreen`. | `PASS` |
| **TC-07** | **Xác thực Keypad & Khóa 30s** *(C2, B1)* | Nhập `2580#` trên Keypad Wokwi; sau đó test nhập sai `1111#` 3 lần liên tiếp. | Đúng PIN: Relay mở 5s, OLED báo `ACCESS GRANTED`. Sai 3 lần: OLED khóa 30s (`KEYPAD LOCKED (30s)`), ghi `ACCESS_LOGS` trên Neon và gửi Push cảnh báo. | `PASS` |
| **TC-08** | **Validation & Reconnect trên RN** *(A5)* | Nhập PIN `12a` trong form đổi PIN; sau đó tắt Wi-Fi/4G trên điện thoại chạy React Native trong 5s rồi bật lại. | Form báo lỗi validation ngay tại client, không gửi request rác. Khi có mạng lại, React Native tự `RECONNECTING` $\rightarrow$ `CONNECTED` tới WSS `:8084` và resubscribe topic. | `PASS` |

---

## 6.2. Kiểm thử cách ly lỗi mạng & Chỉ số LWT

```mermaid
flowchart LR
    subgraph Fault["Giả lập Sự cố Mạng"]
        F1["Ngắt Wi-Fi trên Wokwi\nhoặc dừng ESP32 đột ngột"]
        F2["Tắt Wi-Fi / 4G tạm thời\ntrên điện thoại React Native"]
    end

    subgraph Behavior["Phản ứng Hệ thống"]
        B1["Core 1 ESP32 vẫn đọc cảm biến,\nquét Keypad & vẽ OLED bình thường"]
        B2["EMQX Cloud kích hoạt LWT sau keepalive:\nPublish 'offline' (Retain) vào .../status"]
        B3["React Native hiển thị trạng thái thiết bị OFFLINE\nvà tự reconnect WSS khi có mạng lại"]
    end

    F1 --> B1
    F1 --> B2 --> B3
    F2 --> B3
```

### Chỉ số Độ trễ Mục tiêu (Latency Targets)
- **Luồng giám sát cảm biến định kỳ (Wokwi $\rightarrow$ EMQX Cloud $\rightarrow$ React Native):** $0.2\text{s} – 5.0\text{s}$ (tùy thời điểm thay đổi nằm trong chu kỳ gửi `5000ms`).
- **Luồng điều khiển Relay từ React Native xuống Wokwi:** $< 500\text{ms}$.
- **Luồng cảnh báo khẩn cấp (Wokwi $\rightarrow$ EMQX Cloud $\rightarrow$ Render/Upstash BullMQ $\rightarrow$ FCM $\rightarrow$ Điện thoại):** $0.8\text{s} – 1.8\text{s}$.

---

## 6.3. Danh mục 06 Tài nguyên Bàn giao & Checklist Nghiệm thu

Khớp 100% bảng nộp sản phẩm trong [phieu-cham.md](../references/phieu-cham.md#L10-L21):

| STT | Sản phẩm nộp (theo `phieu-cham.md`) | Định dạng / Vị trí | Link nộp bài (Bật quyền Public View) | Trọng số |
| :---: | :--- | :--- | :--- | :---: |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | GitHub Repo (`mobile/`) | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile) | **6,0đ (60%)** |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | GitHub Repo (`server/`) + Render Swagger URL | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server) *(bổ sung URL Render sau deploy)* | **2,0đ (20%)** |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | Wokwi Public Project + GitHub (`firmware/`) | [https://wokwi.com/projects/482193135723911169](https://wokwi.com/projects/482193135723911169) | **2,0đ (20%)** |
| **4** | **Báo cáo đồ án (Word/PDF)** | Word/PDF + Thư mục `/docs` | `[Chèn Link Báo cáo Word/PDF]` | *Gồm trong A,B,C* |
| **5** | **Slide thuyết trình** | PowerPoint/PDF (12–15 slides) | `[Chèn Link Slide thuyết trình]` | *Gồm trong A,B,C* |
| **6** | **Video demo sản phẩm (nếu có)** | MP4 / YouTube Unlisted / Drive | `[Chèn Link Video Demo]` | *Minh chứng* |

### Checklist rà soát trước khi nộp bài
- [x] Dự án Wokwi (`https://wokwi.com/projects/482193135723911169`) ở chế độ **Public**, mở được ở tab ẩn danh, `sketch.ino` kết nối TLS `:8883` (đã có fix `esp_task_wdt` 30s) và `diagram.json` khớp 100% bảng Pinout Chương 2.
- [ ] Đã lưu **ảnh chụp Overview, Authentication (3 tài khoản) & Authorization ACL trên EMQX Cloud Console (`yfdc22a2`)**, log kiểm thử `mosquitto_sub`/`mosquitto_pub` TLS (QoS 1, Retain, ACL) và **URL Swagger trên Render** đang hoạt động (kèm ping `GET /health` giữ uptime).
- [x] Đã nạp seed data trên **Supabase PostgreSQL** (`ESP32_SH_01`, PIN `2580` đã băm) và xác nhận BullMQ chạy ổn định trên **Upstash Redis**.
- [x] Ứng dụng React Native (`5` tab, `eas.projectId` đã cấu hình trong `mobile/app.json`) kết nối thành công qua `WSS :8084`, cập nhật dữ liệu real-time, điều khiển đầy đủ 6 nhóm chức năng, tự reconnect và validate đầu vào.
- [ ] Đã xuất **Báo cáo Word/PDF**, **Slide thuyết trình**, **Video demo** và bật quyền *"Bất kỳ ai có liên kết đều xem được"* cho toàn bộ 06 liên kết (đã kiểm tra không rò rỉ khóa bí mật trong Git).

---

## 6.4. Kiểm chứng Thực tế trên Web (`http://localhost:8081/`) & Hướng dẫn Sử dụng 6 Nhóm Chức năng

Đợt kiểm thử trực tiếp trên trình duyệt tại `http://localhost:8081/` (kết nối Backend `:3100` + EMQX Cloud `WSS :8084` + Wokwi `ESP32_SH_01` + `0` lỗi console ở `1366x860` và `390x844`) ghi nhận:
- **Trạng thái kết nối & xác thực thực tế:** `GET /health` (`200`, `mqttConnected: true`), `GET /api-docs/` (`200`), đăng nhập JWT thành công, Banner kép hiển thị `EMQX Broker WSS: Đã kết nối` và `Thiết bị ESP32_SH_01: Online (LWT)`.
- **Các luồng đã test PASS trực tiếp trên 5 tab:** 7 chỉ số cảm biến + Hover SVG + Random Walk/Wokwi (`Giám sát`); Mô hình Ngôi nhà 2.5D SVG + Đèn NeoPixel + Rèm Servo + 3 Smart Scenes (`Điều khiển`); Biểu đồ SVG 7 kênh (`Biểu đồ`); Bố cục `6/4` + Cửa/Relay/Báo động xâm nhập + Keypad PIN validation (`TC-08`) + Sửa/Tạo/Bật/Tắt Luật + Nhật ký đánh dấu kiểm tra (`An ninh`); Cấu hình inline + `Push nền điện thoại` + Modal `Sự kiện` trên thanh điều hướng (`Cài đặt` & `AlertDetail`).

### Bảng Đối chiếu Minh chứng & Hướng dẫn Sử dụng 6 Nhóm Chức năng

| Nhóm | Chức năng theo phạm vi đồ án | Trạng thái | Minh chứng & Vị trí | Cách sử dụng trên Hệ thống |
| :--- | :--- | :---: | :--- | :--- |
| **1. Smart Lighting** | Bật/tắt cụm đèn, Dimming `0–100%`, 3 màu `WARM` / `NEUTRAL` / `COOL` | **Có (`GPIO 2`)** | `SmartLightingCard.tsx`, `SmartHome25DView.tsx`, `sketch.ino` (`neoPixel`) | Mở tab **Điều khiển** $\rightarrow$ bật công tắc **Đèn thông minh NeoPixel**, chọn mức sáng `25–100%` (`−10%`/`+10%`) và màu `Vàng ấm` / `Trung tính` / `Trắng lạnh`. *(Chủ đích không làm HCL/Giọng nói để giữ trọng tâm 60/20/20).* |
| **2. Smart Security** | Khóa cửa PIN 3x4 (`2580`), 2 cảm biến cửa, Radar `HC-SR04`, `Armed/Relay`, Nhật ký đánh dấu & Push 3 trạng thái | **Có** | `DoorSecurityCard.tsx`, `KeypadPinSection.tsx`, `AccessLogsSection.tsx`, `AlertDetailScreen.tsx`, `sketch.ino` | **Wokwi:** nhập 4 số + `#` (sai 3 lần khóa `30s` + Push) hoặc gạt mở `sw_door1`/`sw_door2` khi `Armed`. **App:** tab **Giám sát** / **An ninh** gạt `Armed`, đổi PIN, đánh dấu kiểm tra log hoặc mở **Chi tiết cảnh báo**. *(Không làm Camera AI/Vân tay do giới hạn Wokwi).* |
| **3. Climate Control** | Giám sát Nhiệt độ, Độ ẩm, PM2.5, Độ ẩm đất, Biểu đồ 7 kênh & Luật tự động hóa | **Có** | `DashboardScreen.tsx`, `SensorChartScreen.tsx`, `AutomationRulesSection.tsx`, `rule-engine.service.ts` | Tab **Giám sát** xem thẻ + Hover SVG; tab **Biểu đồ** xem 7 chỉ số; tab **An ninh** tạo/sửa/bật luật tự động hoặc xem cơ chế tưới tự động ESP32 (`< 30% / >= 45%`). *(Không làm IR điều hòa/kWh).* |
| **4. Shades & Gates** | Kéo Rèm / Cổng Servo `0–100%` (`0°–180°`) + mở chốt Relay `5s` | **Có (`GPIO 15` & `23`)** | `SmartShadeCard.tsx`, `SmartHome25DView.tsx`, `sketch.ino` (`shadeServo`, `UNLOCK_RELAY_MS`) | Tab **Điều khiển** $\rightarrow$ card **Rèm & Cổng Servo** chọn mức `0%..100%` (hoặc chạm pill trên ngôi nhà 2.5D); nhập đúng PIN trên Wokwi mở chốt Relay `5s`. |
| **5. Safety Sensors** | Cảnh báo Gas / Khói `MQ2 (> 600 ppm)`, Bụi `PM2.5 (> 150)`, Sụt áp `UPS (< 3.3V)`, Nhiệt độ cao `HIGH_TEMP (> 38 °C)` | **Có** | `SafetyAlertBanner.tsx`, `sketch.ino`, `rule-engine.service.ts`, `pushNotificationService.ts` | Kéo biến trở `Gas MQ2`, `PM2.5`, `UPS` hoặc `DHT22 > 38 °C` trên Wokwi (hoặc bấm `Gây đột biến ngay` ở chế độ Mô phỏng) $\rightarrow$ ghi Nhật ký + Sự kiện gần nhất + Toast/Push. |
| **6. Smart Scenes & 2.5D** | Kích hoạt đa thiết bị 1 chạm (`HOME`, `AWAY`, `NIGHT`) & Ngôi nhà 2.5D SVG | **Có** | `SmartScenesBar.tsx`, `SmartHome25DView.tsx`, `device.routes.ts` (`POST /scenes/:sceneId`) | Tab **Điều khiển** $\rightarrow$ chạm **Về nhà (HOME)**, **Ra ngoài (AWAY)** hoặc **Ban đêm (NIGHT)** để điều phối đồng bộ Relay, Armed, Đèn NeoPixel và Rèm Servo, quan sát trực tiếp trên Ngôi nhà 2.5D SVG. |

---

[← Chương trước](./05-uml-react-native-arch.md) | [Mục lục](./00-INDEX.md)
