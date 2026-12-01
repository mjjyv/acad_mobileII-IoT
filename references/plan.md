Kế hoạch đồng bộ hóa toàn diện được thiết kế theo 4 trụ cột MECE nhằm loại bỏ hoàn toàn các xung đột kỹ thuật giữa bộ tài liệu thiết kế với tiêu chí chấm điểm của học phần *Lập trình Di động 2* và đặc tả công cụ Wokwi.

### 1. Chuẩn hóa Kiến trúc & Công nghệ Lõi (Single Source of Truth)

Mọi tài liệu trong dự án phải thống nhất sử dụng một bộ tiêu chuẩn kỹ thuật duy nhất làm gốc đối chiếu trước khi chỉnh sửa nội dung chi tiết:

- **Tầng Ứng dụng Di động (60% trọng số điểm):** Chuyển đổi toàn bộ đặc tả từ Flutter sang **React Native (TypeScript)**. Áp dụng cấu trúc thư mục `src/` (thay cho `lib/`) theo mô hình Clean Architecture + MVVM, sử dụng `react-native-mqtt` (hoặc Paho MQTT) cho luồng dữ liệu thời gian thực và `@react-native-firebase/messaging` + `@notifee/react-native` để xử lý thông báo đẩy ở cả 3 trạng thái (*Foreground*, *Background*, *Killed*).
- **Tầng Server & Giao thức Truyền thông (20% trọng số điểm):** Áp dụng **kiến trúc lai (Hybrid MQTT + REST API)** thay vì chỉ dùng HTTP Polling. Triển khai **Eclipse Mosquitto** hoặc **EMQX Broker** (qua Docker) làm kênh giao tiếp chính cho ESP32 và React Native (hỗ trợ *Publish/Subscribe*, cấu hình *QoS 1*, cờ *Retain* cho trạng thái Relay/An ninh, và phân quyền *ACL theo Topic*). Backend Node.js/TypeScript đóng vai trò là một *MQTT Subscriber* đặc quyền để ghi log vào PostgreSQL, chạy Rule Engine và đẩy job cảnh báo qua BullMQ/Redis.
- **Tầng Thiết bị Biên Mô phỏng (20% trọng số điểm):** Giữ nguyên kiến trúc FreeRTOS Dual-Core (Core 1 xử lý I/O cục bộ, Core 0 xử lý mạng) và quy hoạch chân **ADC1** (`GPIO 32, 34, 35`). Chuẩn hóa khai báo phần cứng trên Wokwi dùng linh kiện `wokwi-membrane-keypad` (bàn phím ma trận 4x4 tiêu chuẩn của Wokwi) và ghi chú rõ việc nối 7 chân (`R1..R4`, `C1..C3`), bỏ trống chân `C4` để mô phỏng bàn phím 3x4.
- **Danh mục Bàn giao (Deliverables):** Mở rộng từ 3 link kỹ thuật lên **6 hạng mục bắt buộc** khớp 100% với phiếu chấm: (1) Source React Native, (2) Source/Cấu hình Broker & Backend, (3) Source ESP32 & `diagram.json` Wokwi, (4) Báo cáo Word/PDF, (5) Slide thuyết trình, và (6) Video demo.

### 2. Ma trận Đồng bộ hóa Từng Tệp Tài liệu

Bảng dưới đây xác định chính xác phạm vi cập nhật cho từng tệp trong bộ hồ sơ hiện tại để đảm bảo tính nhất quán tuyệt đối:

| Tệp tài liệu          | Trạng thái hiện tại                        | Nội dung cần sửa đổi / bổ sung để đồng bộ                                                                                                                                                                                                                                           |
| --------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`phieu-cham.md`**   | Chuẩn gốc (Không sửa đổi)                  | <br>Đóng vai trò là bộ tiêu chuẩn nghiệm thu bắt buộc cho toàn bộ các tệp còn lại.<br>                                                                                                                                                                                              |
| **`WOKWI...SPEC.md`** | Chuẩn tham chiếu (Không sửa đổi)           | <br>Đóng vai trò từ điển chuẩn cho tên linh kiện (`diagram.json`), thư viện (`libraries.txt`) và cấu hình mạng `Wokwi-GUEST`.<br>                                                                                                                                                   |
| **`OVERVIEW.md`**     | Lệch giao thức & thiếu hạng mục nộp        | <br>Loại bỏ phương án làm mạch vật lý (chốt 100% mô phỏng Wokwi); cập nhật phần *Deliverables* từ 3 link lên bảng 6 sản phẩm nộp bài; bổ sung vai trò của MQTT Broker bên cạnh Cloud API.<br>                                                                                       |
| **`TECHNICAL.md`**    | Sai framework Mobile & thiếu đặc tả Broker | <br>Thay thế toàn bộ mã nguồn/sơ đồ Dart/Flutter ở Chương 4 & 5 sang **React Native (TypeScript)**; bổ sung mục thiết kế **MQTT Topic Tree, QoS, Retain Flag và ACL** vào Chương 3; chỉnh sửa bảng ánh xạ Keypad ở Chương 2 khớp với `wokwi-membrane-keypad`.<br>                   |
| **`GUIDE.md`**        | Lệch cấu trúc thư mục & Checklist build    | <br>Cập nhật cây thư mục `/docs` (đổi tên chương 3 thành *MQTT Broker & Cloud API*, chương 5 thành *UML & React Native Architecture*); sửa lại Checklist Giai đoạn 1, 2, 3 từ cài đặt Dart/HTTP sang cài đặt `PubSubClient` (ESP32), Mosquitto Broker và React Native CLI/Expo.<br> |

### 3. Cấu trúc Kho lưu trữ & Hệ thống `/docs` Sau Đồng bộ

Sau khi đồng bộ, toàn bộ dự án được tổ chức thống nhất thành một Monorepo chuẩn với 4 phân vùng mã nguồn và 7 tệp tài liệu kỹ thuật liên kết chéo:

```plaintext
smarthome-iot-project/
├── README.md                          # Bảng 06 Link bàn giao (theo phieu-cham.md) & Kiến trúc tổng quan
├── docker-compose.yml                 # Khởi chạy đồng bộ: Mosquitto Broker, Node.js API, PostgreSQL, Redis
├── firmware/                          # Bài Lab 1: Mã nguồn ESP32 FreeRTOS (PubSubClient MQTT) & diagram.json
├── server/                            # Bài Lab 2: Cấu hình Mosquitto (mosquitto.conf, acl) & Backend Node.js/TS
├── mobile/                            # Bài Lab 3: Ứng dụng React Native (TypeScript, Clean Arch + MVVM)
└── docs/                              # Hồ sơ kỹ thuật đồng bộ 100% với mã nguồn
    ├── 00-INDEX.md                    # Mục lục tổng thể & Bảng đối chiếu tiêu chí Phiếu chấm (Rubric Mapping)
    ├── 01-system-overview.md          # Chương 1: Phạm vi mô phỏng Wokwi, Kiến trúc 3 tầng Hybrid MQTT/REST
    ├── 02-hardware-wokwi.md           # Chương 2: Ánh xạ linh kiện Wokwi, Pinout ADC1/GPIO & FreeRTOS Dual-Core
    ├── 03-broker-backend-api.md       # Chương 3: Thiết kế MQTT Broker (Topics, QoS, Retain, ACL), ERD & REST API
    ├── 04-push-notification.md        # Chương 4: Kiến trúc FCM/APNs, BullMQ/Redis & Xử lý 3 trạng thái App
    ├── 05-uml-react-native-arch.md    # Chương 5: Sơ đồ UML (Use Case, Activity, Class) & Kiến trúc React Native
    └── 06-testing-handover.md         # Chương 6: Kịch bản Test E2E (MQTT + Push), Ngắt mạng & Checklist nộp bài
```

### 4. Lộ trình Thực thi Đồng bộ (4 Bước Tuần tự)

1. **Bước 1 — Chốt Đặc tả Giao diện Tiếp xúc (Interface Contract):** Định nghĩa hoàn chỉnh bảng quy hoạch **MQTT Topics** (ví dụ: `smarthome/ESP32_SH_01/telemetry`, `smarthome/ESP32_SH_01/cmd/relay`, `smarthome/ESP32_SH_01/alerts`) kèm mức QoS, cờ Retain và cấu trúc JSON Payload dùng chung cho cả 3 tầng (ESP32, Server, React Native).
2. **Bước 2 — Cập nhật Tài liệu Kỹ thuật (`TECHNICAL.md` $\rightarrow$ `/docs`):** Viết lại các phần bị xung đột trong `TECHNICAL.md` (chuyển sang React Native, bổ sung Mosquitto Broker và sửa chi tiết Keypad 4x4), sau đó tách thành 7 tệp độc lập trong thư mục `/docs` kèm thanh điều hướng liên tệp.
3. **Bước 3 — Cập nhật Kế hoạch Thực thi (`GUIDE.md` & `README.md`):** Đồng bộ lại toàn bộ danh sách kiểm tra (Checklist) trong `GUIDE.md` theo đúng công nghệ mới và tạo tệp `README.md` gốc chứa bảng 6 đường link bàn giao chuẩn theo `phieu-cham.md`.
4. **Bước 4 — Kiểm tra Chéo Trước Khi Sinh Mã Nguồn (Pre-Code Audit):** Đối chiếu từng dòng trong `/docs` với bảng tiêu chí điểm của `phieu-cham.md` (đảm bảo đủ minh chứng cho mục *QoS/Retain/ACL* của Server và *Subscribe/Publish/Reconnection* của React Native) trước khi lệnh cho AI Agent khởi tạo mã nguồn.
