# Phân hệ ➔ Module ➔ Chức năng.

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

---

# 6 nhóm chức năng cốt lõi

`````markdown
Tổng hợp toàn diện chức năng mà người dùng có thể tương tác trên Mobile App. Tổng hợp và đánh giá mức độ khả thi của từng nhóm (thang điểm 100)
`````

**Tệp đính kèm:**
- [DOCUMENT] 01: acad_mobileII-final-project-functions

Hệ thống chức năng tương tác trên ứng dụng di động (React Native) được tổng hợp từ đặc tả nghiệp vụ Smart Home và đối chiếu trực tiếp với hạ tầng mô phỏng Wokwi + Backend hiện có thành **6 nhóm chức năng cốt lõi**:

### 1. Tổng hợp Chức năng Tương tác của Người dùng trên Mobile App

- **Nhóm 1: Điều khiển chiếu sáng thông minh (Smart Lighting)**
    - **Điều khiển trạng thái & cường độ:** Bật/tắt từ xa từng bóng đèn hoặc cụm đèn qua nút gạt trên giao diện App, điều khiển bằng giọng nói và kéo thanh trượt tăng/giảm độ sáng (Dimming).
    - **Tùy chỉnh sắc độ & ngữ cảnh:** Chuyển đổi linh hoạt giữa 3 dải nhiệt độ màu (ánh sáng trắng, trung tính, vàng) và kích hoạt chế độ chiếu sáng sinh học tự động (HCL) mô phỏng ánh sáng mặt trời theo khung giờ.

- **Nhóm 2: An ninh và cảnh báo chống trộm (Smart Security)**
    - **Quản trị khóa cửa thông minh:** Mở khóa cửa từ xa trên App, tạo/đổi mã PIN sử dụng cho bàn phím Keypad tại cửa, cấp mật khẩu tạm thời cho khách và quản lý dữ liệu sinh trắc học (vân tay, khuôn mặt, thẻ từ).
    - **Giám sát Camera AI:** Xem luồng video trực tiếp, thiết lập vùng khoanh cảnh báo xâm nhập trên khung hình và nhận phân loại đối tượng (người/vật).
    - **Kiểm soát cảm biến & báo động:** Bật/tắt chế độ bảo vệ (Armed/Disarmed), theo dõi trạng thái đóng/mở của các cửa, cảm biến chuyển động/vỡ kính, tra cứu nhật ký ra vào và nhận thông báo đẩy (Push Notification) khẩn cấp khi có đột nhập.

- **Nhóm 3: Điều hòa không khí và quản lý điện năng (Climate Control)**
    - **Giám sát vi khí hậu:** Xem thông số thời gian thực (nhiệt độ, độ ẩm không khí, nồng độ bụi mịn PM2.5, độ ẩm đất) kèm biểu đồ biến thiên lịch sử.
    - **Tự động hóa & điều khiển tải:** Thiết lập ngưỡng nhiệt độ/độ ẩm để tự động bật/tắt điều hòa, máy cấp gió tươi, máy lọc không khí hoặc hệ thống tưới; bật/tắt từ xa các thiết bị gia dụng (bình nóng lạnh, tivi, thiết bị qua Relay) và cài đặt tự ngắt tiết kiệm điện.

- **Nhóm 4: Điều khiển rèm cửa và cổng tự động (Motorized Shades & Gates)**
    - **Điều khiển đóng/mở trực tiếp:** Thao tác đóng, mở, dừng hoặc kéo theo tỷ lệ phần trăm độ mở của rèm cửa, cổng và giếng trời.
    - **Tự động hóa theo lịch & thời tiết:** Thiết lập lịch trình đóng/mở theo khung giờ cố định (ví dụ: 6h30 mở, 12h00 đóng) và bật chế độ tự đóng cửa sổ/mái che khi cảm biến phát hiện trời mưa.

- **Nhóm 5: Cảnh báo an toàn môi trường (Safety Sensors)**
    - **Giám sát sự cố khẩn cấp:** Theo dõi trạng thái cảm biến khói, khí gas, cảm biến rò rỉ nước và mức điện áp nguồn dự phòng (UPS).
    - **Phản ứng nhanh tại chỗ:** Nhận cảnh báo khẩn cấp mức ưu tiên cao nhất (vượt qua chế độ im lặng của điện thoại) khi phát hiện cháy nổ hoặc tràn nước, kèm nút thao tác nhanh ngắt nguồn điện tổng hoặc kích hoạt hệ thống phun nước/van khóa.

- **Nhóm 6: Thiết lập kịch bản sống (Smart Scenes)**
    - **Điều phối đa thiết bị một chạm:** Tạo, chỉnh sửa và kích hoạt đồng thời nhiều thiết bị qua một nút bấm hoặc câu lệnh (ví dụ: kịch bản *"Về nhà"* bật đèn, mở rèm, hạ điều hòa 25°C; kịch bản *"Ra ngoài"* tắt toàn bộ thiết bị điện và kích hoạt hệ thống an ninh).

### 2. Đánh giá Mức độ Khả thi (Thang điểm 100)

Mức độ khả thi được chấm dựa trên điều kiện thực tế của đồ án học phần *Lập trình Di động 2*: **triển khai 100% trên môi trường mô phỏng Wokwi**, sử dụng bộ linh kiện chuẩn ESP32 (DHT11/22, biến trở ADC1, công tắc cửa, siêu âm HC-SR04, Keypad, Relay 1 kênh, OLED) kết hợp kiến trúc MQTT/REST và React Native.

| Nhóm chức năng                                     | Điểm khả thi | Đánh giá chi tiết & Cơ sở kỹ thuật                                                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Nhóm 2: An ninh & Cảnh báo chống trộm**          | **95 / 100** | <br>**Rất cao.** Wokwi hỗ trợ sẵn công tắc cửa (giả lập Hall), siêu âm HC-SR04, bàn phím ma trận Keypad, Relay chốt khóa và kiến trúc Push Notification 3 trạng thái đã thiết kế hoàn chỉnh. Chỉ trừ 5 điểm do tính năng *Camera AI nhận diện khuôn mặt/vật thể* không thể truyền luồng video thực từ Wokwi (chỉ giả lập bằng nút nhấn kích hoạt sự kiện cảnh báo).<br>                               |
| **Nhóm 3: Điều hòa không khí & Quản lý điện năng** | **90 / 100** | <br>**Rất cao.** Cảm biến nhiệt độ/độ ẩm (DHT22), biến trở giả lập bụi PM2.5/độ ẩm đất và đóng/ngắt tải qua Relay hoạt động ổn định 100% trên Wokwi. Trừ 10 điểm vì việc điều khiển chuyên sâu điều hòa/TV (hồng ngoại IR) hoặc đo công suất điện tiêu thụ thực tế chỉ dừng ở mức mô phỏng bật/tắt Relay.<br>                                                                                         |
| **Nhóm 5: Cảnh báo an toàn môi trường**            | **85 / 100** | <br>**Cao.** Thư viện Wokwi tích hợp sẵn cảm biến khói/khí gas (`wokwi-gas-sensor` MQ2), biến trở giám sát nguồn UPS và luồng đẩy cảnh báo khẩn cấp qua BullMQ/FCM. Trừ 15 điểm do thiếu cảm biến rò rỉ nước chuyên dụng và van khóa nước vật lý (cần quy đổi sang biến trở và đèn LED báo hiệu).<br>                                                                                                 |
| **Nhóm 6: Thiết lập kịch bản sống (Smart Scenes)** | **85 / 100** | <br>**Cao.** Logic kịch bản được xử lý hoàn toàn trên Backend (Rule Engine) và giao diện React Native bằng cách gửi danh sách lệnh MQTT/API đồng thời. Trừ 15 điểm vì sơ đồ phần cứng hiện tại chỉ có 1 Relay đơn nên hiệu ứng trực quan khi chạy kịch bản đa thiết bị trên Wokwi còn hạn chế nếu không gắn thêm LED RGB hoặc Servo.<br>                                                              |
| **Nhóm 1: Điều khiển chiếu sáng thông minh**       | **75 / 100** | <br>**Trung bình – Khá.** Bật/tắt và điều chỉnh độ sáng (PWM) thực hiện dễ dàng với `LED` hoặc `RGB LED` trên Wokwi. Trừ 25 điểm do tính năng *chiếu sáng sinh học (HCL)* và *điều khiển giọng nói* đòi hỏi tích hợp thêm thư viện nhận diện giọng nói (Speech-to-Text) trên React Native cùng thuật toán nội suy dải màu theo thời gian thực, làm tăng khối lượng lập trình ngoài trọng tâm IoT.<br> |
| **Nhóm 4: Điều khiển rèm cửa và cổng tự động**     | **70 / 100** | <br>**Trung bình.** Có thể mô phỏng góc mở rèm/cổng bằng động cơ `Servo` (`0°–180°`) hoặc `Stepper Motor` có sẵn trên Wokwi. Trừ 30 điểm vì bảng phân chân ESP32 hiện tại chưa quy hoạch chân PWM cho động cơ, đồng thời thiếu cảm biến mưa trực quan (phải dùng biến trở/công tắc thay thế), dễ phát sinh xung đột chân nếu đấu nối thêm.<br>                                                        |

Để tối ưu điểm số theo phiếu chấm học phần (60% React Native, 20% Server/Broker, 20% ESP32), đồ án nên tập trung hoàn thiện triệt để **Nhóm 2, Nhóm 3, Nhóm 5 và Nhóm 6** (đạt mức khả thi 85–95/100), đồng thời bổ sung thêm một đèn `RGB LED` hoặc `Servo` đơn giản trên Wokwi để minh họa trực quan cho Nhóm 1 và Nhóm 4 khi chạy kịch bản sống.

---

# quy trình - update

`````markdown
Vậy quy trình vẫn bắt đầu từ wokwi? Test toàn bộ ở đó rồi dựng app? Hay quy trình thế nào?
`````

Không nên làm xong hoàn toàn Wokwi rồi mới dựng App, vì ESP32 trên Wokwi cần một máy chủ trung gian công khai trên Internet để gửi và nhận dữ liệu mạng. Quy trình triển khai chuẩn và nhanh nhất là **làm từ lõi ra ngoài (Contract-First)**, chia thành **4 giai đoạn tuần tự nhưng tách nhánh song song ở giữa**:

### Giai đoạn 1: Chốt Giao thức & Dựng "Trạm trung chuyển" (Server + Broker)

Đây là bước bắt buộc làm đầu tiên để cả Wokwi và Mobile App có điểm kết nối chung:

- **Chốt hợp đồng dữ liệu (Interface Contract):** Thống nhất tên các nhánh MQTT Topic (ví dụ: `smarthome/ESP32_SH_01/telemetry`, `.../cmd/relay`, `.../alerts`) và cấu trúc gói tin JSON.
- **Triển khai MQTT Broker & Backend lên Cloud:** Cài đặt Mosquitto Broker, Node.js Backend, PostgreSQL và Redis lên một máy chủ có tên miền công khai (Render, Railway hoặc VPS). Lưu ý rằng Wokwi bản miễn phí chạy trên trình duyệt nên không thể kết nối tới `localhost` trên máy cá nhân.

### Giai đoạn 2: Phát triển Song song Hai đầu (Wokwi & React Native)

Khi Broker và API đã chạy trực tuyến, bạn (hoặc các thành viên trong nhóm) có thể làm đồng thời hai phần mà không phải chờ nhau:

- **Nhánh A — Thiết bị biên Wokwi (Bài Lab 1):**
    1. Lắp sơ đồ mạch ảo (`diagram.json`) và test riêng từng linh kiện cục bộ (OLED, Keypad, biến trở, công tắc cửa) bằng FreeRTOS.
    2. Kết nối Wi-Fi `Wokwi-GUEST` và trỏ thẳng vào MQTT Broker/Cloud API đã dựng ở Giai đoạn 1 để kiểm tra dữ liệu đẩy lên Database.

- **Nhánh B — Ứng dụng React Native (Bài Lab 3):**
    1. Dựng giao diện Dashboard, biểu đồ lịch sử và màn hình điều khiển theo kiến trúc Clean Architecture + MVVM.
    2. Kết nối App vào cùng MQTT Broker đó. Trong lúc Wokwi chưa hoàn thiện, bạn dùng phần mềm **MQTTX** (trên máy tính) để tự bắn các gói tin JSON giả lập vào Broker nhằm kiểm tra giao diện App nhảy số và nút gạt Relay hoạt động.

### Giai đoạn 3: Hợp nhất Đầu cuối & Tích hợp Push Notification

Khi cả hai nhánh ở Giai đoạn 2 đã chạy ổn định độc lập, tiến hành ghép nối thành một luồng khép kín:

- **Chạy thông luồng Wokwi $\leftrightarrow$ Broker $\leftrightarrow$ App:** Thao tác gạt công tắc cửa hoặc vặn biến trở trên Wokwi và kiểm tra độ trễ cập nhật trên màn hình điện thoại.
- **Tích hợp cảnh báo khẩn cấp:** Cấu hình Firebase Cloud Messaging (FCM) cùng hàng đợi BullMQ trên Server, sau đó kiểm tra khả năng nhận thông báo đẩy trên React Native ở đủ 3 trạng thái: đang mở App (*Foreground*), chạy ngầm (*Background*) và tắt hẳn App (*Terminated/Killed*).

### Giai đoạn 4: Kiểm thử Biên & Đóng gói Bàn giao

- **Kiểm thử chịu lỗi:** Ngắt kết nối Wi-Fi ảo trên Wokwi để chứng minh màn hình OLED và bàn phím Keypad tại cửa vẫn hoạt động mượt mà (nhờ tách Core 0 và Core 1 trên FreeRTOS), sau đó bật lại mạng để xác nhận tự động kết nối lại.
- **Hoàn thiện hồ sơ nghiệm thu:** Quay video demo chia đôi màn hình (một bên là Wokwi, một bên là màn hình điện thoại/Swagger), cập nhật đủ 6 đường link sản phẩm vào `README.md` và đối chiếu lại toàn bộ tiêu chí trên phiếu chấm điểm.

---

# wokwi - info01

`````markdown
Phân tích dự án wokwi vừa triển khai giai đoạn 0, 1. Tôi cần cung cấp thông tin nào? Lấy ở đâu?
Debian xfce, hướng dẫn kiểm tra những công cụ đang có.
`````

**Tệp đính kèm:**
- [DOCUMENT] 01: diagram
- [DOCUMENT] 02: libraries.TXT
- [MD] 03: README
- [DOCUMENT] 04: sketch.INO

### 1. Phân tích Dự án Wokwi (Giai đoạn 0 & 1)

Bộ 4 tệp mã nguồn và cấu hình hiện tại đã hoàn thiện phần thiết bị biên mô phỏng, khắc phục toàn bộ xung đột phần cứng và giao thức so với bản nháp ban đầu:

- **Đồng bộ Phần cứng – Mã nguồn (100% Parity):**
    - Toàn bộ 10 linh kiện trong `diagram.json` khớp chính xác từng chân GPIO với phần khai báo trong `sketch.ino`.
    - 3 biến trở giả lập (`pot_soil`, `pot_pm25`, `pot_ups`) được đấu nối chuẩn vào bộ **ADC1** (`GPIO 34, 35, 32`), loại bỏ hoàn toàn lỗi xung đột ADC2 khi ESP32 bật Wi-Fi.
    - Bàn phím `wokwi-membrane-keypad` (ma trận 4x4) được cấu hình bỏ trống cột `C4`, khớp với mảng `3x4` trong code và có thêm mạch tải giả lập (`led_load` + điện trở `220Ω`) nối vào tiếp điểm thường mở `NO` của Relay để quan sát trực quan trạng thái đóng/ngắt.

- **Kiến trúc Nhúng FreeRTOS Dual-Core:**
    - **Core 1 (`APP_CPU`):** Tách bạch 3 tác vụ thời gian thực gồm `TaskFastIO` (`50ms` quét phím, 2 công tắc cửa và bộ đếm tự khóa sau 5 giây), `TaskSensors` (`2000ms` đọc DHT22, siêu âm HC-SR04, 3 kênh ADC1 và tự động bơm tưới theo ngưỡng trễ Hysteresis `< 30%` bật / `>= 45%` tắt), và `TaskOLED` (`500ms` cập nhật màn hình I2C).
    - **Core 0 (`PRO_CPU`):** `TaskCloudSync` xử lý kết nối Wi-Fi `Wokwi-GUEST` và MQTT bất đồng bộ (non-blocking), sử dụng `xSensorMutex` chống tranh chấp dữ liệu và 2 hàng đợi ưu tiên (`xAlertQueue`, `xPinQueue`) để đẩy cảnh báo đột nhập/xác thực PIN ngay lập tức.

- **Điểm lưu ý kỹ thuật trước khi chạy thử:**
    - **Chế độ test offline:** Biến `#define ENABLE_OFFLINE_PIN_FALLBACK` đang đặt bằng `0`. Nếu chạy mô phỏng trên Wokwi khi chưa dựng MQTT Broker công khai, nhấn `#` trên Keypad sẽ báo `"BROKER OFFLINE!"`; cần đổi thành `1` nếu muốn test mở khóa cục bộ với mã mặc định `2580`.
    - **Giới hạn QoS của `PubSubClient`:** Thư viện `PubSubClient` trong `libraries.txt` hỗ trợ nhận tin (Subscribe) ở mức `QoS 1` và gửi bản tin lưu trạng thái (`Retain = true` cho `/status`, `/state/relay`, `/state/security`), nhưng mặc định chỉ gửi (Publish) ở mức `QoS 0`. Điều này hoàn toàn bình thường với ESP32 trên Arduino Core, chỉ cần lưu ý khi giải thích trước hội đồng chấm điểm.

### 2. Danh sách Thông tin Cần Cung cấp & Nguồn Lấy (MECE)

Để nối thông luồng từ Wokwi sang Server và Mobile App ở các giai đoạn tiếp theo, bạn cần chuẩn bị **4 nhóm thông số cấu hình** sau:

| Nhóm cấu hình               | Tham số cụ thể                                                                                                   | Nơi lấy / Cách tạo                                                                                                                                                                                                                                                     | Nơi sử dụng                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **1. Kết nối MQTT Broker**  | <br>`MQTT_BROKER` (Domain/IP)<br>`MQTT_PORT` (`1883` / `8883`)<br>`MQTT_USER`, `MQTT_PASS`<br>                   | Lấy từ máy chủ chạy Mosquitto/EMQX ở Giai đoạn 2 (có thể dùng miễn phí **HiveMQ Cloud** hoặc VPS cá nhân). Mật khẩu tạo bằng công cụ `mosquitto_passwd`.                                                                                                               | <br>`sketch.ino` (dòng 15–19), `.env` của Server, và Mobile App.<br>                 |
| **2. Hạ tầng Backend & DB** | <br>`DATABASE_URL` (PostgreSQL)<br>`REDIS_URL` (Redis)<br>`JWT_SECRET`<br>                                       | Lấy từ dịch vụ Cloud miễn phí (**Neon** / **Supabase** cho PostgreSQL; **Upstash** cho Redis) hoặc Docker trên VPS. `JWT_SECRET` tự tạo ngẫu nhiên bằng lệnh terminal.                                                                                                 | Tệp `.env` của thư mục `server/` (Node.js Backend).                                  |
| **3. Dịch vụ Push (FCM)**   | <br>`FIREBASE_PROJECT_ID`<br>`FIREBASE_CLIENT_EMAIL`<br>`FIREBASE_PRIVATE_KEY`<br>Tệp `google-services.json`<br> | Truy cập **Firebase Console** (`console.firebase.google.com`) $\rightarrow$ Tạo dự án $\rightarrow$ *Project Settings* $\rightarrow$ Tab *Service accounts* (bấm **Generate new private key**) và tab *General* (thêm ứng dụng Android để tải `google-services.json`). | Tệp `.env` của Server (`firebase-admin`) và thư mục `android/app/` của React Native. |
| **4. Liên kết Bàn giao**    | Wokwi Public Project URL                                                                                         | <br>Đăng nhập `wokwi.com`, tạo dự án ESP32 mới, dán 3 tệp (`sketch.ino`, `diagram.json`, `libraries.txt`), bấm **Save** và chuyển quyền chia sẻ sang **Public**.<br>                                                                                                   | <br>Cập nhật vào bảng nộp bài trong tệp `README.md` gốc.<br>                         |

### 3. Kiểm tra Công cụ Hiện có trên Debian Xfce

Mở `xfce4-terminal` và chạy các lệnh kiểm tra chỉ đọc (an toàn, không thay đổi hệ thống) dưới đây để rà soát môi trường hiện tại trước khi cài đặt thêm cho Giai đoạn 2 (Server) và Giai đoạn 3 (Mobile):

#### A. Kiểm tra công cụ cốt lõi (Git, Docker, Node.js, Python)

Chạy một khối lệnh kiểm tra phiên bản của các trình biên dịch và dịch vụ nền:

```bash
for cmd in git docker node npm python3 java adb; do
  if command -v "$cmd" >/dev/null 2>&1; then
    printf "[CÓ]    %-10s -> %s\n" "$cmd" "$($cmd --version 2>&1 | head -n 1)"
  else
    printf "[THIẾU] %-10s\n" "$cmd"
  fi
done
```

- **Giải thích cú pháp:**
    - `for cmd in ...; do ... done`: Vòng lặp duyệt qua từng tên lệnh trong danh sách.
    - `command -v "$cmd"`: Kiểm tra xem tệp thực thi của lệnh có nằm trong biến môi trường `$PATH` hay không.
    - `>/dev/null 2>&1`: Ẩn thông báo đường dẫn thừa ra màn hình, chỉ giữ lại trạng thái tìm thấy hoặc không.
    - `| head -n 1`: Dấu gạch đứng (`|`) chuyển kết quả đầu ra của lệnh `--version` sang lệnh `head` để chỉ lấy dòng đầu tiên cho gọn.

#### B. Kiểm tra dịch vụ nền & Công cụ mạng (Mosquitto, PostgreSQL, Redis, OpenSSL)

Kiểm tra xem máy đã có sẵn trình khách MQTT hoặc công cụ tạo khóa bảo mật chưa:

```bash
dpkg -l | grep -E "mosquitto|postgresql|redis|openssl|curl"
```

- **Giải thích cú pháp:**
    - `dpkg -l`: Liệt kê toàn bộ các gói phần mềm (`.deb`) đang được cài đặt trên Debian.
    - `| grep -E "..."`: Lọc các dòng khớp với danh sách từ khóa phân tách bởi dấu `|` (`-E` bật chế độ biểu thức chính quy mở rộng).

#### C. Kiểm tra dung lượng ổ đĩa & RAM trống (Chuẩn bị cho Docker & Android Build)

Biên dịch React Native và chạy Docker container tốn nhiều dung lượng và bộ nhớ, kiểm tra nhanh bằng:

```bash
df -h /home && free -h
```

- **Giải thích cú pháp:**
    - `df -h /home`: Hiển thị dung lượng đĩa trống của phân vùng chứa thư mục cá nhân theo đơn vị dễ đọc (`-h`: GB/MB).
    - `&&`: Chỉ chạy lệnh phía sau nếu lệnh phía trước thành công.
    - `free -h`: Hiển thị tổng lượng RAM và dung lượng RAM khả dụng hiện tại.

Sau khi chạy các lệnh trên, bạn có thể gửi kết quả terminal (hoặc cho biết bạn định triển khai Backend/Broker trên máy cục bộ qua Docker hay đẩy thẳng lên Cloud miễn phí) để tiếp tục bước cấu hình Giai đoạn 2.

---

# info02

`````markdown
- Từng nhóm cấu hình bên trên là gì? Có vai trò gì?
- Mosquitto Broker, HiveMQ khác gì với render, railway?
- Có thể dùng render để deploy và lấy MQTT_BROKER  - "broker.example.com" không?
Hãy tổng hợp những hướng đi (kèm công nghệ) của tôi.
`````

### 1. Vai trò của 4 nhóm cấu hình hệ thống

Mỗi nhóm tham số đóng vai trò như một "chìa khóa kết nối" để 3 tầng (ESP32 Wokwi, Server và React Native) nhận diện và giao tiếp được với nhau:

- **Nhóm 1: Kết nối MQTT Broker (`MQTT_BROKER`, `MQTT_PORT`, `MQTT_USER`, `MQTT_PASS`)**
    - **Bản chất:** Địa chỉ mạng và tài khoản đăng nhập của trạm trung chuyển bản tin thời gian thực.
    - **Vai trò:** Giúp ESP32 trên Wokwi, Server và Mobile App cùng kết nối vào một "phòng giao tiếp" chung để gửi dữ liệu cảm biến (`Publish`) và nhận lệnh bật/tắt Relay (`Subscribe`) ngay lập tức mà không cần biết địa chỉ IP của nhau.

- **Nhóm 2: Hạ tầng Backend & Cơ sở dữ liệu (`DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`)**
    - **Bản chất:** Chuỗi kết nối tới kho lưu trữ dữ liệu và khóa mã hóa bảo mật của máy chủ Node.js.
    - **Vai trò:** `DATABASE_URL` (PostgreSQL) dùng để lưu lịch sử nhiệt độ, độ ẩm, nhật ký mở cửa; `REDIS_URL` dùng làm bộ nhớ đệm trạng thái tức thời và hàng đợi gửi cảnh báo BullMQ; `JWT_SECRET` dùng để ký và xác thực phiên đăng nhập của người dùng trên Mobile App.

- **Nhóm 3: Dịch vụ Push Notification (`FIREBASE_*`, `google-services.json`)**
    - **Bản chất:** Chứng chỉ xác thực giữa máy chủ của bạn với hạ tầng thông báo đẩy của Google (FCM).
    - **Vai trò:** Cấp quyền cho Backend gửi cảnh báo khẩn cấp (đột nhập, cháy nổ, mất điện) xuyên qua hệ điều hành để đánh thức màn hình điện thoại ngay cả khi người dùng đã vuốt tắt hoàn toàn ứng dụng React Native.

- **Nhóm 4: Liên kết Bàn giao (`Wokwi Public Project URL`)**
    - **Bản chất:** Đường dẫn công khai của mạch mô phỏng trên trình duyệt.
    - **Vai trò:** Phục vụ việc lưu trữ, chia sẻ và làm minh chứng chấm điểm trực tiếp cho phần thiết kế phần cứng & firmware (Bài Lab 1) theo yêu cầu của phiếu chấm.

### 2. Phân biệt Mosquitto / HiveMQ với Render / Railway

Hai nhóm này thuộc hai tầng hoàn toàn khác nhau trong hạ tầng phần mềm (tương tự như **phần mềm ứng dụng** và **máy chủ cho thuê để chạy phần mềm đó**):

| Tiêu chí          | Mosquitto / HiveMQ                                                                                                                                                 | Render / Railway                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Bản chất**      | <br>**Phần mềm / Dịch vụ MQTT Broker** (chuyên xử lý giao thức IoT Publish/Subscribe, QoS, Retain, ACL).<br>                                                       | <br>**Nền tảng Cloud Hosting (PaaS)** (cung cấp máy chủ ảo/container trên Internet để chạy code Node.js, Docker, Database).<br>                   |
| **Cách vận hành** | **Mosquitto** là phần mềm mã nguồn mở (bạn tự tải về cài lên máy hoặc Docker). **HiveMQ Cloud** là dịch vụ Broker đã cài sẵn trên mây, tạo tài khoản là dùng ngay. | <br>Bạn đưa mã nguồn Backend (Node.js) hoặc file cấu hình Docker lên đây để chúng chạy trực tuyến 24/7 và cấp cho bạn một tên miền công khai.<br> |
| **Mối quan hệ**   | Là **ứng dụng chạy bên trong** hạ tầng.                                                                                                                            | Là **nơi chứa** để chạy Mosquitto Broker và Node.js Backend.                                                                                      |

### 3. Có thể dùng Render để deploy Mosquitto và lấy `MQTT_BROKER` không?

**Không nên (và không chạy được trực tiếp với code ESP32 hiện tại nếu dùng gói miễn phí của Render).**

- **Nguyên nhân kỹ thuật:**
    1. **Chặn cổng TCP thô (Raw TCP):** Gói miễn phí (*Free Web Service*) của Render chỉ mở cổng web **HTTP/HTTPS (`80`/`443`)**, không cho phép mở cổng TCP tiêu chuẩn của MQTT (`1883` hoặc `8883`). Trong khi đó, thư viện `PubSubClient` trong tệp `sketch.ino` của bạn giao tiếp qua Raw TCP ở cổng `1883`.
    2. **Tự động ngủ đông (Spin-down):** Gói miễn phí của Render sẽ tự tắt máy chủ sau 15 phút không có truy cập HTTP, làm ngắt kết nối liên tục của ESP32.

- **Giải pháp thay thế chuẩn xác:**
    - Dùng **HiveMQ Cloud (gói Serverless miễn phí)** để lấy thẳng địa chỉ `MQTT_BROKER` chạy 24/7 không tốn phí, **HOẶC** dùng **Railway** (hỗ trợ tính năng *TCP Proxy* để mở cổng `1883` cho container Docker chạy Mosquitto).
    - Vẫn dùng **Render** (hoặc Railway) để deploy phần **Backend Node.js/TypeScript** (vốn chạy qua giao thức HTTP REST API nên tương thích 100% với Render).

### 4. Tổng hợp các hướng đi triển khai (kèm bộ công nghệ)

Tùy vào điều kiện tài khoản và mục tiêu kiểm soát hệ thống, bạn có **3 hướng triển khai (MECE)** dưới đây. Cả 3 hướng đều giữ nguyên mã nguồn ESP32 (`sketch.ino`), Backend Node.js và Mobile App React Native, chỉ khác nhau ở nơi đặt Server/Broker:

#### Hướng 1: Đám mây Miễn phí Toàn phần (Khuyên dùng — Nhanh, ổn định, không tốn chi phí)

Sử dụng các dịch vụ Cloud miễn phí chuyên biệt cho từng thành phần, không cần tự quản trị máy chủ Linux:

- **Thiết bị biên (Lab 1):** Wokwi Web (`sketch.ino` + `diagram.json` + `libraries.txt`).
- **MQTT Broker (Lab 2):** **HiveMQ Cloud** (gói *Serverless Free* — cấp sẵn URL Broker, cổng kết nối và tài khoản xác thực User/Pass).
- **Backend & Database:**
    - Máy chủ API Node.js/TypeScript deploy trên **Render** hoặc **Koyeb**.
    - PostgreSQL tạo miễn phí trên **Neon.tech** hoặc **Supabase**.
    - Redis (cho BullMQ) tạo miễn phí trên **Upstash**.

- **Push & Mobile (Lab 3):** **Firebase Cloud Messaging (FCM)** + **React Native (TypeScript)**.

#### Hướng 2: Đóng gói Docker Tập trung trên Một Nền tảng (All-in-One PaaS)

Gom toàn bộ Broker, Backend, PostgreSQL và Redis vào một tệp `docker-compose.yml` duy nhất và đưa lên một nhà cung cấp hỗ trợ TCP Proxy:

- **Hạ tầng chạy chung:** **Railway** (gói Trial/Hobby) hoặc **VPS cá nhân** (Ubuntu/Debian).
- **Các container bên trong:**
    - `eclipse-mosquitto`: Chạy MQTT Broker, mở cổng TCP `1883`, cấu hình tệp `mosquitto.conf`, `passwd` và `acl` (đáp ứng trọn vẹn tiêu chí tự cấu hình Broker ở mục B phiếu chấm).
    - `node-backend`: Chạy REST API + Worker BullMQ.
    - `postgres` & `redis`: Chạy cơ sở dữ liệu và hàng đợi cục bộ trong mạng nội bộ Docker.

- **Thiết bị biên & Mobile:** Wokwi Web và React Native trỏ cùng về tên miền/cổng TCP do Railway hoặc VPS cấp.

#### Hướng 3: Chạy Cục bộ trên Debian Xfce + Mở đường hầm Internet (Local Docker + Tunnel)

Dùng chính máy tính Debian 13 của bạn làm máy chủ chạy Docker và mở cổng ra Internet để Wokwi kết nối vào (chỉ bật khi lập trình hoặc quay video demo):

- **Hạ tầng chạy tại máy Debian:** Cài đặt `docker` và `docker-compose` để chạy cụm 4 container (`mosquitto`, `backend`, `postgres`, `redis`).
- **Công cụ mở cổng ra Internet:** Dùng **Cloudflare Tunnel (`cloudflared`)** hoặc **Ngrok** (gói miễn phí hỗ trợ TCP tunnel) để ánh xạ cổng `1883` (MQTT) và `3000` (HTTP API) trên máy Debian thành địa chỉ công khai cho Wokwi truy cập.
- **Ưu điểm:** Toàn quyền kiểm soát log, sửa code và cấu hình Broker tức thì trên máy mà không phụ thuộc bên thứ ba; **nhược điểm** là tắt máy tính thì hệ thống ngừng hoạt động.