# functions - overview

`````markdown
Tổng hợp toàn diện chức năng cốt lõi của dự án, đi từ Phân hệ ➔ Module ➔ Chức năng.
`````

### Phân hệ 1: Thiết bị biên & Mô phỏng phần cứng (Wokwi Edge Node)

- **Module 1.1: Thu thập & Xử lý dữ liệu cảm biến (Sensor Acquisition)**
    - Đo nhiệt độ và độ ẩm không khí thông qua cảm biến DHT11/DHT22 (chu kỳ lấy mẫu `2000ms`, tích hợp bộ lọc loại bỏ gói tin lỗi `isnan()`).
    - Đo nồng độ bụi mịn PM2.5 và độ ẩm đất qua các biến trở giả lập tín hiệu tương tự 12-bit đấu nối vào bộ chuyển đổi **ADC1** (`GPIO 35`, `GPIO 34`) để tránh xung đột với kết nối Wi-Fi.
    - Đo khoảng cách vật cản hoặc phát hiện chuyển động ở hành lang thông qua cảm biến siêu âm HC-SR04 (phát xung `TRIG` và đo độ rộng xung phản hồi `ECHO`).
    - Giám sát điện áp nguồn dự phòng UPS 5V1A qua kênh `ADC1` (`GPIO 32`) nhằm phát hiện sự cố mất điện lưới.

- **Module 1.2: Kiểm soát vào ra & Chấp hành tại chỗ (Local Security & Actuation)**
    - Quét ma trận bàn phím Keypad (`TaskFastIO`, chu kỳ `50ms` không gây nghẽn lệnh) để tiếp nhận chuỗi mã PIN mở khóa cửa trực tiếp.
    - Giám sát trạng thái đóng/mở của cửa chính và cửa sổ thông qua 2 công tắc gạt giả lập cảm biến từ Hall (`GPIO 25`, `GPIO 27`).
    - Đóng/ngắt tải điện công suất (đèn, quạt, máy bơm) qua Module Relay 1 kênh (`GPIO 23`), tích hợp cơ chế tự động bật bơm tưới khi độ ẩm đất giảm dưới ngưỡng `30%`.
    - Hiển thị trực quan thông số môi trường, trạng thái đóng/mở cửa, trạng thái Relay và ký tự che mật khẩu (`*`) lên màn hình OLED SSD1306 (giao tiếp I2C, chu kỳ làm mới `500ms`).

- **Module 1.3: Điều phối đa nhiệm & Truyền thông mạng (FreeRTOS & Cloud Sync)**
    - Phân tách tác vụ trên kiến trúc lõi kép ESP32: **Core 1** xử lý toàn bộ ngoại vi phần cứng thời gian thực; **Core 0** chuyên trách kết nối Wi-Fi (`Wokwi-GUEST`) và truyền nhận dữ liệu mạng.
    - Bảo vệ vùng nhớ dùng chung (`SystemState`) bằng khóa truy cập độc quyền `xSensorMutex` và chuyển tiếp ngay lập tức các sự kiện đột nhập khẩn cấp qua hàng đợi ưu tiên `xAlertQueue`.
    - Gửi (Publish) gói tin Telemetry định kỳ (`5000ms`), đẩy cảnh báo tức thì và nhận (Subscribe/Poll) lệnh điều khiển Relay cũng như đồng bộ mã PIN mới từ Server, kèm cơ chế tự động tái kết nối khi rớt mạng.

### Phân hệ 2: Hạ tầng Giao tiếp & Máy chủ Xử lý Trung tâm (Broker & Cloud Backend)

- **Module 2.1: Định tuyến bản tin thời gian thực (MQTT Broker)**
    - Quản lý kết nối đồng thời của nhiều client (ESP32 Wokwi, Backend Worker, Ứng dụng di động) theo cơ chế Publish/Subscribe.
    - Đảm bảo độ tin cậy truyền tin qua cấu hình mức chất lượng dịch vụ (QoS) và lưu giữ trạng thái thiết bị cuối cùng bằng cờ Retain.
    - Xác thực danh tính client và phân quyền truy cập chi tiết theo từng nhánh Topic (ACL) nhằm ngăn chặn truy cập trái phép.

- **Module 2.2: Tiếp nhận dữ liệu & Lưu trữ chuỗi thời gian (Ingestion & Persistence)**
    - Tiếp nhận gói tin JSON từ thiết bị biên và kiểm định cấu trúc dữ liệu đầu vào (Schema Validation) để loại bỏ bản tin sai định dạng.
    - Cập nhật trạng thái tức thời của cảm biến và thiết bị chấp hành lên bộ nhớ đệm Redis Cache phục vụ truy vấn độ trễ thấp.
    - Lưu trữ lịch sử thông số môi trường (`SENSOR_LOGS`), nhật ký đóng/mở cửa (`ACCESS_LOGS`) và cấu hình thiết bị vào cơ sở dữ liệu PostgreSQL (đánh chỉ mục kết hợp tối ưu truy vấn biểu đồ).

- **Module 2.3: Tự động hóa, Xác thực & Giao diện lập trình (Rule Engine & REST API)**
    - Đối chiếu liên tục các chỉ số (`pm25`, `soil_moisture`, `ups_voltage`) với bảng luật cấu hình (`AUTOMATION_RULES`) để tự động sinh lệnh điều khiển Relay hoặc kích hoạt cảnh báo.
    - Đối chiếu mã PIN đã băm nhận từ bàn phím Keypad; tự động khóa tạm thời bàn phím `30 giây` và kích hoạt báo động đột nhập nếu nhập sai liên tiếp `3 lần`.
    - Cung cấp hệ thống RESTful API (tài liệu hóa qua Swagger UI) phục vụ truy vấn biểu đồ lịch sử, điều khiển thiết bị, đổi mã PIN từ xa và xác thực người dùng qua JWT/API-Key.

### Phân hệ 3: Hệ thống Cảnh báo Thời gian thực (Push Notification Pipeline)

- **Module 3.1: Hàng đợi bất đồng bộ & Điều phối gửi tin (BullMQ & Redis Worker)**
    - Tách rời tác vụ gửi thông báo khẩn cấp khỏi luồng tiếp nhận Telemetry thông qua hàng đợi BullMQ để tránh nghẽn cổ chai máy chủ.
    - Gom nhóm danh sách thiết bị nhận tin theo từng lô (tối đa `500 tokens/lượt`) và tự động thử lại theo cơ chế lũy tiến (Exponential Backoff) khi gặp lỗi kết nối Gateway.
    - Đóng gói bản tin lưỡng tính (kết hợp đồng thời khối `notification` và `data` ở mức ưu tiên cao nhất) để gửi qua Google FCM và Apple APNs.

- **Module 3.2: Quản trị vòng đời mã định danh thiết bị (Device Token Lifecycle)**
    - Đăng ký mới và tự động cập nhật `DeviceToken` vào cơ sở dữ liệu ngay khi hệ điều hành cấp lại chứng chỉ (`onTokenRefresh`).
    - Vô hiệu hóa mềm (`is_active = false`) khi người dùng đăng xuất khỏi ứng dụng và tự động xóa bỏ các token lỗi khi nhận mã phản hồi `UNREGISTERED` từ FCM/APNs.

### Phân hệ 4: Ứng dụng Giám sát & Điều khiển Di động (React Native Client)

- **Module 4.1: Giám sát trực quan & Phân tích lịch sử (Monitoring & Analytics)**
    - Hiển thị bảng điều khiển (Dashboard) cập nhật theo thời gian thực toàn bộ thông số nhiệt độ, độ ẩm, nồng độ bụi mịn PM2.5, độ ẩm đất, khoảng cách và điện áp pin UPS.
    - Truy vấn dữ liệu quá khứ và vẽ biểu đồ trực quan hóa xu hướng biến thiên của các chỉ số môi trường theo mốc thời gian.

- **Module 4.2: Điều khiển từ xa & Quản trị an ninh (Remote Control & Security)**
    - Gửi lệnh đóng/ngắt thiết bị chấp hành (Relay) và bật/tắt chế độ bảo vệ an ninh (Armed/Disarmed) từ xa với trạng thái đồng bộ hai chiều.
    - Tra cứu nhật ký lịch sử ra vào nhà (mở khóa thành công, mở cửa trái phép, nhập sai mật khẩu) và cập nhật mã PIN mới cho bàn phím Keypad tại cửa.

- **Module 4.3: Tiếp nhận cảnh báo đa trạng thái & Quản lý kết nối (Alert Handling & Resilience)**
    - Xử lý hiển thị thông báo cảnh báo đồng nhất trên cả 3 trạng thái vòng đời ứng dụng: vẽ banner nổi khi ứng dụng đang mở (*Foreground*), kích hoạt điều hướng khi chạy ngầm (*Background*), và khởi động nguội mở thẳng màn hình chi tiết cảnh báo khi ứng dụng đã bị tắt hoàn toàn (*Terminated/Cold Start*).
    - Tự động kết nối lại Broker/Server khi mất mạng di động, kiểm tra tính hợp lệ của dữ liệu nhập và phân tách mã nguồn theo kiến trúc Clean Architecture + MVVM.

# functions - mobile app

Một hệ thống nhà thông minh (Smart Home) mang lại sự tiện nghi vượt trội nhờ vào các nhóm chức năng cốt lõi sau đây:

## 💡 Điều khiển hệ thống chiếu sáng thông minh (Smart Lighting)

- **Bật/tắt và tăng giảm độ sáng:** Điều khiển từ xa từng bóng đèn hoặc cả cụm đèn qua điện thoại hoặc giọng nói.
- **Thay đổi nhiệt độ màu:** Chuyển đổi linh hoạt giữa ánh sáng trắng (làm việc), ánh sáng trung tính (sinh hoạt) và ánh sáng vàng (thư giãn).
- **Chiếu sáng sinh học (HCL):** Tự động điều chỉnh ánh sáng trong nhà mô phỏng theo ánh sáng mặt trời tự nhiên để bảo vệ sức khỏe và giấc ngủ.

## 🔒 An ninh và cảnh báo chống trộm (Smart Security)

- **Khóa cửa thông minh:** Mở khóa bằng vân tay, khuôn mặt, mã số, thẻ từ hoặc cấp mật khẩu từ xa cho khách.
- **Hệ thống camera AI:** Nhận diện người hay vật, khoanh vùng cảnh báo xâm nhập và gửi thông báo khẩn cấp đến điện thoại.
- **Cảm biến an toàn:** Cảm biến cửa (phát hiện cạy cửa), cảm biến chuyển động và cảm biến vỡ kính giúp kích hoạt loa báo động khi có đột nhập.

## 🌡️ Điều hòa không khí và quản lý điện năng (Climate Control)

- **Tự động cân bằng nhiệt độ:** Kết hợp cảm biến nhiệt độ - độ ẩm để tự động bật/tắt hoặc tăng/giảm điều hòa, máy cấp gió tươi.
- **Điều khiển đa thiết bị:** Quản lý bình nóng lạnh, tivi, máy lọc không khí từ xa, tự động ngắt khi không có người trong phòng để tiết kiệm điện.

## 🪟 Điều khiển rèm cửa và cổng tự động (Motorized Shades & Gates)

- **Đóng mở theo ngữ cảnh:** Rèm tự động mở vào 6h30 sáng để đón bình minh và tự đóng lúc 12h trưa để tránh nắng gắt.
- **Tự động theo thời tiết:** Hệ thống tự đóng giếng trời, rút mái che hoặc đóng cửa sổ khi cảm biến phát hiện trời mưa.

🚨 Cảnh báo an toàn môi trường (Safety Sensors)

- **Cảnh báo cháy nổ:** Cảm biến khói và cảm biến khí gas phát hiện sự cố sớm, lập tức ngắt điện nguồn và kích hoạt hệ thống phun nước.
- **Cảnh báo ngập nước:** Cảm biến rò rỉ nước đặt ở nhà vệ sinh, gầm tủ bếp giúp phát hiện sự cố tràn nước kịp thời.

## 🎭 Thiết lập kịch bản sống (Smart Scenes)

Đây là chức năng nâng cao giúp liên kết tất cả các thiết bị đơn lẻ kể trên để vận hành cùng lúc chỉ bằng một nút bấm hoặc câu lệnh:

- **Kịch bản "Về nhà":** Đèn phòng khách bật, rèm mở, điều hòa hạ xuống 25 độ C và loa phát bản nhạc yêu thích.
- **Kịch bản "Ra ngoài":** Toàn bộ đèn và điều hòa tự tắt, robot hút bụi bắt đầu làm việc, hệ thống an ninh được kích hoạt.
