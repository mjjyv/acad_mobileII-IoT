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
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | GitHub Repo (`mobile/`) | `[Chèn Link GitHub / Google Drive]` | **6,0đ (60%)** |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | GitHub Repo (`server/`) + Render Swagger URL | `[Chèn Link GitHub + Swagger URL]` | **2,0đ (20%)** |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | Wokwi Public Project + GitHub (`firmware/`) | [https://wokwi.com/projects/482193135723911169](https://wokwi.com/projects/482193135723911169) | **2,0đ (20%)** |
| **4** | **Báo cáo đồ án (Word/PDF)** | Word/PDF + Thư mục `/docs` | `[Chèn Link Báo cáo Word/PDF]` | *Gồm trong A,B,C* |
| **5** | **Slide thuyết trình** | PowerPoint/PDF (12–15 slides) | `[Chèn Link Slide thuyết trình]` | *Gồm trong A,B,C* |
| **6** | **Video demo sản phẩm (nếu có)** | MP4 / YouTube Unlisted / Drive | `[Chèn Link Video Demo]` | *Minh chứng* |

### Checklist rà soát trước khi nộp bài
- [x] Dự án Wokwi (`https://wokwi.com/projects/482193135723911169`) ở chế độ **Public**, mở được ở tab ẩn danh, `sketch.ino` kết nối TLS `:8883` (đã có fix `esp_task_wdt` 30s) và `diagram.json` khớp 100% bảng Pinout Chương 2.
- [ ] Đã lưu **ảnh chụp Overview, Authentication (3 tài khoản) & Authorization ACL trên EMQX Cloud Console (`yfdc22a2`)**, log kiểm thử `mosquitto_sub`/`mosquitto_pub` TLS (QoS 1, Retain, ACL) và **URL Swagger trên Render** đang hoạt động (kèm ping `GET /health` giữ uptime).
- [ ] Đã nạp seed data trên **Neon PostgreSQL** (`ESP32_SH_01`, PIN `2580` đã băm) và xác nhận BullMQ chạy ổn định trên **Upstash Redis**.
- [ ] Ứng dụng React Native kết nối thành công qua `WSS :8084`, cập nhật dữ liệu real-time, điều khiển được Relay/Armed, tự reconnect và validate đầu vào.
- [ ] Toàn bộ 06 liên kết đều bật quyền *"Bất kỳ ai có liên kết đều xem được"* và không rò rỉ khóa bí mật thật trong Git history.

---

## 6.4. Kiểm chứng Thực tế trên Web (`http://localhost:8081/`) & Hướng dẫn Sử dụng 6 Nhóm Chức năng

Đợt kiểm thử trực tiếp trên trình duyệt tại `http://localhost:8081/` (kết nối Backend `:3100` + EMQX Cloud `WSS :8084` + Wokwi `ESP32_SH_01`) ghi nhận:
- **Trạng thái kết nối thực tế:** Banner kép hiển thị `EMQX Broker WSS: CONNECTED` (xanh) và `Thiết bị ESP32_SH_01: ONLINE (LWT)` (xanh); Console Web không còn lỗi `ExpoNotifications`.
- **Các luồng đã test PASS trực tiếp:** Đăng nhập JWT + Preset `Local (:3100)` / `Render Cloud`, Mô hình Ngôi nhà 2.5D Isometric SVG đồng bộ số liệu (`28.5 °C`, `65.0 %`, `58 µg/m³`, `Đất 54%`, `121 cm`, `UPS 3.90 V`), Smart Scenes `Về nhà` (`HOME`) ↔ `Ra ngoài` (`AWAY`), Biểu đồ SVG 5 chỉ số, Rule Builder (`+ Thêm Rule`), bộ lọc Nhật ký, màn `Chi tiết Cảnh báo` (`AlertDetail`) và nút `Gửi thử Notification Cảnh báo` trên Web.

### Bảng Đối chiếu Minh chứng & Hướng dẫn Sử dụng 6 Nhóm Chức năng

| Nhóm | Chức năng theo `acad_mobileII-final-project-functions.md` | Tồn tại? | Minh chứng & Vị trí | Cách sử dụng trên Hệ thống |
| :--- | :--- | :---: | :--- | :--- |
| **1. Smart Lighting** | Bật/tắt cụm đèn | **Có (1 tải Relay)** | `DashboardScreen.tsx`, `SmartHomeVisualCard.tsx`, `diagram.json` (`relay` + `led_load`) | Mở tab **Giám sát** $\rightarrow$ chạm nút `Đèn/Relay` dưới ngôi nhà 2.5D hoặc gạt switch **Relay Tải** (cửa sổ ngôi nhà sáng vàng, LED xanh trên Wokwi bật). |
| **1. Smart Lighting** | Tăng/giảm độ sáng (Dimming), đổi nhiệt độ màu, HCL, Giọng nói | **Không (Chủ đích loại)** | — | Không triển khai để tránh phình độ phức tạp ngoài trọng tâm phiếu chấm (`60/20/20`). |
| **2. Smart Security** | Khóa cửa bằng mã số, cấp mã từ xa | **Có (PIN 4 số)** | `SecurityScreen.tsx` (`Đổi mã PIN`), `sketch.ino` (Keypad 3x4), `mqtt.service.ts` | **Tại cửa Wokwi:** bấm 4 số (mặc định `2580`) + `#` (sai 3 lần khóa `30s` + Push). **Từ xa:** tab **An ninh** $\rightarrow$ nhập 4 số $\rightarrow$ **Đổi PIN**. |
| **2. Smart Security** | Cảm biến cửa, chuyển động/tiếp cận, bật/tắt Armed, nhật ký & cảnh báo | **Có** | `SmartHomeVisualCard.tsx`, `DashboardScreen.tsx`, `SecurityScreen.tsx`, `AlertDetailScreen.tsx` | Tab **Giám sát** gạt **Chế độ An ninh (Armed)**; xem 2 cửa (`Door 1`, `Door 2`) & radar `HC-SR04`; tab **An ninh** lọc nhật ký và chạm 1 dòng để mở **Chi tiết Cảnh báo**. |
| **2. Smart Security** | Camera AI, vân tay/khuôn mặt/thẻ từ, mật khẩu khách tạm thời | **Không** | — | Wokwi không có camera stream/sinh trắc học thật; DB `Device` hiện lưu 1 `keypadPinHash`. |
| **3. Climate Control** | Giám sát nhiệt độ, độ ẩm, PM2.5, độ ẩm đất & biểu đồ lịch sử | **Có** | `DashboardScreen.tsx`, `SensorChartScreen.tsx`, `device.routes.ts` | Tab **Giám sát** xem 6 card chỉ số; tab **Biểu đồ** chọn chip `Nhiệt độ` / `Độ ẩm` / `PM2.5` / `Độ ẩm đất` / `UPS` xem đường SVG + Min/Avg/Max. |
| **3. Climate Control** | Tự động bật/tắt theo ngưỡng & điều khiển tải gia dụng | **Có** | `SecurityScreen.tsx` (Rules), `rule-engine.service.ts`, `sketch.ino` (`< 30% / >= 45%`) | Tab **An ninh** $\rightarrow$ mục **Luật Tự động hóa** sửa ngưỡng + **Lưu ngưỡng**, gạt công tắc bật/tắt rule, hoặc bấm **`+ Thêm Rule`** để tạo luật mới. |
| **3. Climate Control** | Điều khiển điều hòa/TV qua hồng ngoại (IR) & đo kWh | **Không** | — | Chỉ mô phỏng đóng/ngắt tải chung qua Module Relay 1 kênh. |
| **4. Shades & Gates** | Mở khóa chốt cửa/cổng tạm thời | **Có (Chốt Relay 5s)** | `sketch.ino` (`UNLOCK_RELAY_MS = 5000`) | Nhập đúng PIN 4 số + `#` trên Keypad Wokwi $\rightarrow$ Relay mở chốt `5s` rồi tự khóa lại. |
| **4. Shades & Gates** | Kéo rèm % (Servo), lịch giờ cố định, cảm biến mưa | **Không** | — | Không gắn thêm Servo/cảm biến mưa để tránh xung đột/chật GPIO ESP32. |
| **5. Safety Sensors** | Cảnh báo ô nhiễm PM2.5 & mất điện nguồn dự phòng UPS (`< 3.3V`) | **Có** | `DashboardScreen.tsx`, `SmartHomeVisualCard.tsx`, `AlertDetailScreen.tsx`, `seed.ts` | Vặn biến trở `pot_pm25` (`> 150`) hoặc `pot_ups` (`< 3.3V`) trên Wokwi $\rightarrow$ thẻ trên ngôi nhà 2.5D & Dashboard chuyển đỏ; bấm vào banner cảnh báo để tắt nhanh Relay. |
| **5. Safety Sensors** | Cảm biến khói/gas `MQ2` riêng, cảm biến rò nước, van khóa nước | **Không** | — | Hiện dùng `pot_pm25` + `pot_ups` + `pot_soil` đại diện chỉ số môi trường. |
| **6. Smart Scenes** | Kích hoạt đa thiết bị 1 chạm (*Về nhà*, *Ra ngoài*, *Ban đêm*) | **Có** | `SmartScenesCard.tsx`, `device.routes.ts` (`POST /scenes/:sceneId`) | Tại tab **Giám sát** $\rightarrow$ khối **Kịch bản Sống 1 chạm**, bấm **🏠 Về nhà** (Bật đèn + Tắt bảo vệ), **🚪 Ra ngoài** (Tắt tải + Bật bảo vệ), hoặc **🌙 Ban đêm** (Tắt đèn + Bật bảo vệ). |

---

[← Chương trước](./05-uml-react-native-arch.md) | [Mục lục](./00-INDEX.md)
