## WOKWI ONLINE ESP32 SIMULATOR — TECHNICAL SPECIFICATION DOCUMENT

*(Tài liệu Đặc tả Kỹ thuật Toàn diện Nền tảng Mô phỏng ESP32 Trực tuyến Wokwi)*

### 1. Portal & Project Initialization Specification (Đặc tả Cổng thông tin & Khởi tạo Dự án)

#### 1.1. Global Header & Landing Identity (Thanh điều hướng toàn cục & Nhận diện trang chủ)

- **Brand Title:** `WOKWI` — *World's most advanced ESP32 simulator* (Tiêu đề thương hiệu và khẩu hiệu định vị hệ thống mô phỏng vi điều khiển ESP32).
- **Primary Navigation Links (Liên kết điều hướng chính):**
    - `Discord Community` (Liên kết ngoài dẫn tới máy chủ cộng đồng hỗ trợ kỹ thuật trên Discord).
    - `LinkedIn Group` (Liên kết ngoài dẫn tới nhóm người dùng chuyên nghiệp trên LinkedIn).
    - `Pricing` (Trang thông tin các gói cước tài khoản miễn phí và trả phí).
    - `Docs` (Hệ thống tài liệu hướng dẫn lập trình, sơ đồ chân và API của Wokwi).
    - `User Profile Avatar` (Nút quản lý phiên đăng nhập, danh sách dự án cá nhân — *My Projects*, và cài đặt tài khoản).

- **Hero Banner (Khu vực giới thiệu trung tâm):**
    - **Heading:** `Online ESP32 Simulator` (Tiêu đề chính của phân hệ mô phỏng dòng chip ESP32).
    - **Subheading:** `A faster way to prototype IoT projects with the ESP32 microcontrollers` (Mô tả giá trị cốt lõi: tạo mẫu nhanh các dự án Internet vạn vật).

#### 1.2. Project Templates & Community Catalog (Danh mục Dự án mẫu & Kho cộng đồng)

##### A. Featured projects (Dự án nổi bật được tuyển chọn)

Các dự án mẫu hoàn chỉnh (bao gồm cả mã nguồn và sơ đồ nối dây) dùng để kiểm thử nhanh các giao thức ngoại vi và mạng:

- `WiFi Scanning` (Quét các điểm truy cập WiFi xung quanh và xuất danh sách SSID/RSSI ra Serial Monitor).
- `NTP Clock` (Kết nối WiFi ảo để đồng bộ thời gian thực qua giao thức Network Time Protocol và hiển thị lên màn hình LCD).
- `ESP32 HTTP Server` (Khởi tạo máy chủ Web nội bộ trên ESP32 để điều khiển thiết bị qua trình duyệt).
- `Joke Machine` (Ứng dụng gọi REST API lấy nội dung từ Internet và hiển thị lên màn hình màu TFT ILI9341 khi nhấn nút).
- `MicroPython OLED Display` (Dự án mẫu chạy trình thông dịch MicroPython điều khiển màn hình OLED SSD1306).
- `MicroPython MQTT Weather Logger` (Đọc dữ liệu nhiệt độ/độ ẩm từ cảm biến DHT22 và gửi lên MQTT Broker bằng MicroPython).
- `Simon Says on ESP32-C3` (Trò chơi ghi nhớ chuỗi tín hiệu đèn LED và âm thanh trên kiến trúc RISC-V ESP32-C3).
- `Bitcoin Price Tracker` (Truy vấn tỷ giá tiền điện tử trực tuyến qua HTTP/HTTPS và hiển thị lên màn hình).
- `ESP32-C3 Alarm Clock` (Đồng hồ báo thức tích hợp bàn phím ma trận Keypad, màn hình LCD và còi Buzzer trên ESP32-C3).

##### B. Starter Templates (Mẫu khởi tạo trống — Môi trường Arduino / MicroPython)

Các bo mạch phát triển (Development Boards) được cấu hình sẵn sơ đồ chân mặc định để bắt đầu lập trình ngay lập tức:

- `ESP32` (Bo mạch tiêu chuẩn sử dụng chip ESP32-WROOM-32, lõi kép Xtensa LX6).
- `ESP32-S2` (Bo mạch sử dụng chip ESP32-S2, lõi đơn Xtensa LX7, hỗ trợ USB OTG).
- `ESP32-S3` (Bo mạch sử dụng chip ESP32-S3, lõi kép Xtensa LX7, hỗ trợ AI/Vector instructions).
- `ESP32-C3` (Bo mạch sử dụng chip ESP32-C3, lõi đơn kiến trúc mở RISC-V).
- `ESP32-C6` (Bo mạch sử dụng chip ESP32-C6, kiến trúc RISC-V, hỗ trợ Wi-Fi 6, Bluetooth 5 và IEEE 802.15.4).
- `ESP32-H2` (Bo mạch sử dụng chip ESP32-H2, kiến trúc RISC-V, chuyên dụng cho Bluetooth LE và Zigbee/Thread).
- `ESP32-S3-BOX-3` (Bộ kit phát triển AIoT tích hợp màn hình cảm ứng, micro và loa).
- `M5Stack Core S3` (Bộ kit phát triển công nghiệp dạng mô-đun đóng hộp có sẵn màn hình và nút bấm).
- `XIAO ESP32-C3` (Bo mạch siêu nhỏ gọn chuẩn Seeed Studio XIAO dùng chip ESP32-C3).
- `XIAO ESP32-C6` (Bo mạch siêu nhỏ gọn chuẩn Seeed Studio XIAO dùng chip ESP32-C6).
- `XIAO ESP32-S3` (Bo mạch siêu nhỏ gọn chuẩn Seeed Studio XIAO dùng chip ESP32-S3).
- `ESP32-2432S028R` (Bo mạch tích hợp sẵn màn hình TFT cảm ứng 2.8 inch, tên gọi phổ biến trong cộng đồng là *Cheap Yellow Display*).

##### C. ESP-IDF Templates (Mẫu khởi tạo sử dụng Framework chính hãng Espressif)

Các bo mạch cấu hình sẵn trình biên dịch C/C++ thuần túy dựa trên hệ điều hành thời gian thực FreeRTOS và thư viện ESP-IDF:

- `ESP32`
- `ESP32-S2`
- `ESP32-S3`
- `ESP32-C3`
- `ESP32-C6`
- `ESP32-H2`

##### D. Latest projects (Dự án mới nhất do cộng đồng chia sẻ)

- **System Metric Counter (Bộ đếm thống kê hệ thống):** `Total of 897686 ESP32 projects` (Hiển thị tổng số lượng dự án ESP32 công khai đang lưu trữ trên máy chủ Wokwi).
- **Dynamic Feed Items (Danh sách cập nhật động):** Hiển thị ảnh thu nhỏ sơ đồ mạch, biểu tượng ngôn ngữ lập trình (ví dụ: biểu tượng Python cho MicroPython) và tên dự án (như `Modulo 2 focos 1 venti`, `ssd1306_mpython_esp32.py`, `Smart Plant Watering System`).

### 2. Simulation Workspace & IDE Specification (Đặc tả Không gian làm việc & Môi trường lập trình)

#### 2.1. Split-Pane User Interface (Giao diện chia đôi màn hình)

- **Left Pane — Code & Configuration Editor (Khung soạn thảo mã & cấu hình bên trái):**
    - Tích hợp trình soạn thảo Monaco Editor (nhân của VS Code) hỗ trợ tô màu cú pháp (syntax highlighting), tự động hoàn thành lệnh (autocomplete) và báo lỗi biên dịch trực tiếp trên dòng mã.
    - Thanh chuyển đổi tệp tin (File Tabs) cho phép mở, tạo mới, đổi tên hoặc tải lên các tệp mã nguồn và thư viện.

- **Right Pane — Interactive Schematic Canvas (Khung vẽ sơ đồ mạch tương tác bên phải):**
    - Không gian thiết kế mạch điện tử 2D dạng vector (SVG), cho phép kéo thả linh kiện, xoay góc (`R`), lật đối xứng, và vẽ dây dẫn kết nối giữa các chân cắm (pins).
    - Hỗ trợ thao tác tương tác trực tiếp trong lúc mô phỏng đang chạy (nhấn nút, vặn biến trở, gạt công tắc, thay đổi giá trị cảm biến).

#### 2.2. Project File Architecture (Cấu trúc tệp tin của một dự án Wokwi)

| File Name                   | Format / Language | Functional Role & Specification (Vai trò chức năng & Đặc tả kỹ thuật)                                                                                                               |
| --------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sketch.ino`                | C++ (Arduino)     | Tệp mã nguồn chính cho các dự án dùng Arduino Core. Chứa hai hàm bắt buộc `setup()` và `loop()`.                                                                                    |
| `main.py`                   | Python 3          | Tệp mã nguồn chính cho các dự án chạy firmware MicroPython.                                                                                                                         |
| `main.c` / `CMakeLists.txt` | C / CMake         | Tệp mã nguồn chính và cấu hình build cho các dự án sử dụng framework `ESP-IDF`.                                                                                                     |
| `diagram.json`              | JSON              | Tệp định nghĩa toàn bộ phần cứng trên Canvas: danh sách linh kiện (`parts`), tọa độ `(top, left)`, góc xoay (`rotate`), thuộc tính (`attrs`), và danh sách dây nối (`connections`). |
| `libraries.txt`             | Plain Text        | Danh sách tên các thư viện Arduino bên thứ ba (mỗi thư viện một dòng) để hệ thống tự động tải và liên kết khi biên dịch.                                                            |
| `wokwi.toml`                | TOML              | Tệp cấu hình nâng cao: chỉ định đường dẫn tệp nhị phân `.bin` / `.elf`, cấu hình cổng RFC2217 Serial, và ánh xạ cổng mạng TCP/HTTP.                                                 |

#### 2.3. Simulation Control Toolbar & Canvas Tools (Thanh công cụ điều khiển & Thao tác khung vẽ)

- **Simulation Execution Controls (Điều khiển thực thi mô phỏng):**
    - `Start Simulation` (Nút màu xanh lá, phím tắt `F5`): Biên dịch mã nguồn, nạp firmware vào bộ nhớ Flash ảo của ESP32 và bắt đầu chạy mô phỏng.
    - `Stop Simulation` (Nút dừng): Ngắt nguồn điện ảo và dừng toàn bộ tiến trình mô phỏng.
    - `Restart Simulation` (Nút khởi động lại): Gửi tín hiệu Reset phần cứng (`EN` pin) tới vi điều khiển mà không cần biên dịch lại mã nguồn.
    - `Simulation Clock & Speed Indicator` (Bộ đếm thời gian & Tốc độ mô phỏng): Hiển thị thời gian thực tế đã trôi qua trong môi trường ảo (tính đến mili-giây) và tỷ lệ phần trăm tốc độ thực thi (`%`) so với phần cứng thật.

- **Canvas Editing Tools (Công cụ chỉnh sửa sơ đồ mạch):**
    - `Add a new part` (Nút dấu cộng `+`): Mở danh sách thư viện linh kiện để thêm vào sơ đồ.
    - `Zoom In / Zoom Out / Fit to View`: Phóng to, thu nhỏ và căn giữa toàn bộ sơ đồ mạch.
    - `Grid Toggle & Snap`: Bật/tắt lưới tọa độ và chế độ tự động bắt điểm khi di chuyển linh kiện hoặc bẻ góc dây dẫn.
    - `Wire Color Picker`: Đổi màu sắc dây dẫn (Đỏ cho nguồn dương, Đen cho GND, Vàng/Xanh/Trắng cho tín hiệu) ngay khi chọn đoạn dây.

### 3. Comprehensive Component Library Specification (Đặc tả Chi tiết Thư viện Linh kiện Mô phỏng)

Menu thêm linh kiện (`Add Component Menu`) tích hợp ô nhập liệu tìm kiếm (`Search input` kèm biểu tượng kính lúp ở góc trên bên phải) cho phép lọc nhanh theo tên linh kiện hoặc mã IC, và phân chia toàn bộ danh mục thành **8 nhóm chức năng (MECE)** dưới đây.

#### 3.1. Basic (Nhóm linh kiện điện tử cơ bản)

| Component Name (Nguyên văn) | `diagram.json` Type    | Pinout (Sơ đồ chân)            | Configurable Attributes (`attrs`) & Vietnamese Note (Thuộc tính & Ghi chú)                                                                                      |
| --------------------------- | ---------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `LED`                       | `wokwi-led`            | `A` (Anode +), `C` (Cathode -) | `color` (red, green, yellow, blue, white, orange, purple), `flip`, `label`. Đèn LED đơn sắc tiêu chuẩn, độ sáng thay đổi theo dòng điện hoặc xung PWM.          |
| `Pushbutton`                | `wokwi-pushbutton`     | `1.l`, `1.r`, `2.l`, `2.r`     | `color` (red, green, blue, yellow, black, white), `key` (gán phím tắt bàn phím máy tính), `bounce` (bật/tắt nhiễu dội phím cơ học). Nút nhấn 4 chân tiêu chuẩn. |
| `Pushbutton 6mm`            | `wokwi-pushbutton-6mm` | `1.l`, `1.r`, `2.l`, `2.r`     | Giống `Pushbutton` nhưng kích thước thu gọn 6mm để cắm vừa khít trên Breadboard mà không chiếm nhiều hàng lỗ.                                                   |
| `Resistor`                  | `wokwi-resistor`       | `1`, `2`                       | `value` (giá trị điện trở tính bằng Ohm, ví dụ `"1000"` cho 1kΩ). Tự động cập nhật vạch màu trên thân điện trở theo chuẩn quốc tế.                              |

#### 3.2. Display (Nhóm linh kiện hiển thị hình ảnh & quang học)

| Component Name (Nguyên văn)                      | `diagram.json` Type       | Pinout (Sơ đồ chân)                                            | Configurable Attributes (`attrs`) & Vietnamese Note (Thuộc tính & Ghi chú)                                                                      |
| ------------------------------------------------ | ------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `RGB LED`                                        | `wokwi-rgb-led`           | `R`, `G`, `B`, `COM`                                           | `common` (`"cathode"` hoặc `"anode"`). Đèn LED 4 chân tích hợp 3 nhân màu Đỏ - Lục - Lam.                                                       |
| `SSD1306 OLED display`                           | `wokwi-ssd1306`           | `GND`, `VCC`, `SCL`, `SDA`                                     | `i2cAddress` (`"0x3C"` hoặc `"0x3D"`). Màn hình OLED đơn sắc độ phân giải 128x64 pixel giao tiếp I2C.                                           |
| `Grove SH1107 - OLED Display`                    | `wokwi-grove-oled-sh1107` | `GND`, `VCC`, `SDA`, `SCL`                                     | Màn hình OLED 128x128 pixel sử dụng chip điều khiển SH1107 với đầu cắm chuẩn Grove.                                                             |
| `LCD 16x2`                                       | `wokwi-lcd1602`           | `VSS`, `VDD`, `V0`, `RS`, `RW`, `E`, `D0`..`D7`, `A`, `K`      | `pins` (`"full"` hoặc `"i2c"`), `background` (`"green"` hoặc `"blue"`). Màn hình tinh thể lỏng 16 cột x 2 dòng giao tiếp song song 4-bit/8-bit. |
| `LCD 16x2 (I2C)`                                 | `wokwi-lcd1602`           | `GND`, `VCC`, `SDA`, `SCL`                                     | Cấu hình sẵn thuộc tính `pins: "i2c"` với địa chỉ mặc định `0x27`, giúp tiết kiệm chân GPIO.                                                    |
| `LCD 20x4`                                       | `wokwi-lcd2004`           | `VSS`, `VDD`, `V0`, `RS`, `RW`, `E`, `D0`..`D7`, `A`, `K`      | Màn hình tinh thể lỏng kích thước lớn 20 cột x 4 dòng giao tiếp song song.                                                                      |
| `LCD 20x4 (I2C)`                                 | `wokwi-lcd2004`           | `GND`, `VCC`, `SDA`, `SCL`                                     | Màn hình LCD 20x4 tích hợp sẵn mạch chuyển đổi giao tiếp I2C (địa chỉ `0x27`).                                                                  |
| `ILI9341 2.8" TFT-LCD display`                   | `wokwi-ili9341`           | `VCC`, `GND`, `CS`, `RST`, `D/C`, `MOSI`, `SCK`, `LED`, `MISO` | Màn hình màu TFT độ phân giải 240x320 pixel, 65.000 màu, giao tiếp tốc độ cao SPI.                                                              |
| `ILI9341 2.8" Touch Screen LCD`                  | `wokwi-ili9341`           | Các chân màn hình + `T_CLK`, `T_CS`, `T_DIN`, `T_DO`, `T_IRQ`  | Tích hợp thêm bộ điều khiển cảm ứng điện trở XPT2046, cho phép click chuột trực tiếp lên màn hình để mô phỏng chạm.                             |
| `LED Dot Matrix (MAX7219)`                       | `wokwi-max7219-matrix`    | `VCC`, `GND`, `DIN`, `CS`, `CLK`                               | `chain` (số lượng mô-đun 8x8 nối tiếp nhau, mặc định `1` đến `8`). Ma trận LED điểm điều khiển qua SPI.                                         |
| `NeoPixel Compatible LED (WS2812)`               | `wokwi-neopixel`          | `VDD`, `DIN`, `DOUT`, `VSS`                                    | Đèn LED RGB thông minh đơn lẻ tích hợp IC điều khiển WS2812B, truyền dữ liệu nối tiếp 1 dây.                                                    |
| `NeoPixel Compatible LED Ring (WS2812)`          | `wokwi-led-ring`          | `VCC`, `DIN`, `DOUT`, `GND`                                    | `pixels` (số lượng bóng LED trên vòng tròn, mặc định `16`). Vòng đèn LED RGB định địa chỉ.                                                      |
| `LED Strip (WS2812 / NeoPixel)`                  | `wokwi-neopixel-strip`    | `VDD`, `DIN`, `VSS`                                            | `pixels` (số lượng bóng LED trên dải dây). Dải đèn LED RGB WS2812 linh hoạt.                                                                    |
| `LED Matrix (WS2812 / NeoPixel)`                 | `wokwi-neopixel-matrix`   | `VCC`, `DIN`, `DOUT`, `GND`                                    | `rows`, `cols`, `layout`. Bảng ma trận LED RGB định địa chỉ từng điểm ảnh.                                                                      |
| `NeoPixel Meter`                                 | `wokwi-neopixel-meter`    | `VCC`, `DIN`, `GND`                                            | Công cụ đo và hiển thị trực quan khung hình/giá trị dữ liệu từ tín hiệu NeoPixel (thường dùng đo FPS).                                          |
| `Seven Segment Display`                          | `wokwi-7segment`          | `A`, `B`, `C`, `D`, `E`, `F`, `G`, `DP`, `COM.1`, `COM.2`      | `common` (`"anode"` hoặc `"cathode"`), `digits` (`"1"`). Đèn LED 7 đoạn đơn hiển thị 1 chữ số.                                                  |
| `Seven Segment Display (4 digits)`               | `wokwi-7segment`          | `A`..`G`, `DP`, `DIG1`..`DIG4`                                 | Cấu hình `digits: "4"` dùng phương pháp quét LED (multiplexing) để hiển thị 4 chữ số.                                                           |
| `Seven Segment Display (TM1637)`                 | `wokwi-tm1637-7segment`   | `CLK`, `DIO`, `VCC`, `GND`                                     | `color` (red, green, blue, yellow). Mô-đun LED 7 đoạn 4 chữ số có dấu hai chấm (`:`) ở giữa (dùng làm đồng hồ).                                 |
| `Seven Segment Display (TM1637, decimal points)` | `wokwi-tm1637-7segment`   | `CLK`, `DIO`, `VCC`, `GND`                                     | Biến thể của mô-đun TM1637 có dấu chấm thập phân (`.`) sau mỗi chữ số thay vì dấu hai chấm.                                                     |
| `LED Bar Graph`                                  | `wokwi-led-bar-graph`     | `A1`..`A10`, `C1`..`C10`                                       | `color` (`"green"`, `"red"`, `"yellow"`, `"BCYR"` đa màu). Thanh hiển thị mức gồm 10 đèn LED độc lập.                                           |
| `2.9" e-Paper Display (beta)`                    | `wokwi-epaper-2in9`       | `BUSY`, `RST`, `DC`, `CS`, `CLK`, `DIN`, `GND`, `VCC`          | Màn hình mực điện tử E-Ink 296x128 pixel (trạng thái thử nghiệm `beta`), giữ nguyên nội dung khi ngắt nguồn.                                    |
| `Nokia 5110 Screen`                              | `wokwi-nokia-5110`        | `RST`, `CE`, `DC`, `DIN`, `CLK`, `VCC`, `BL`, `GND`            | Màn hình LCD đồ họa đơn sắc độ phân giải 84x48 pixel (chip PCD8544) huyền thoại của điện thoại Nokia 5110.                                      |

#### 3.3. Input (Nhóm linh kiện đầu vào & Giao tiếp người dùng)

| Component Name (Nguyên văn)                  | `diagram.json` Type         | Pinout (Sơ đồ chân)                                               | Configurable Attributes (`attrs`) & Vietnamese Note (Thuộc tính & Ghi chú)                                        |
| -------------------------------------------- | --------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `Slide switch`                               | `wokwi-slide-switch`        | `1`, `2`, `3`                                                     | Công tắc gạt 3 chân (SPDT): nối chân chung `2` với `1` hoặc `3` khi click chuột.                                  |
| `Analog Joystick`                            | `wokwi-analog-joystick`     | `VCC`, `VERT`, `HORZ`, `SEL`, `GND`                               | Cần điều khiển 2 trục biến trở tương tự (`VERT`, `HORZ` xuất điện áp 0–VCC) kèm nút nhấn trục Z (`SEL`).          |
| `74HC595 Shift Register`                     | `wokwi-74hc595`             | `Q0`..`Q7`, `GND`, `VCC`, `DS`, `OE`, `STCP`, `SHCP`, `MR`, `Q7S` | IC ghi dịch 8-bit vào nối tiếp ra song song (SIPO) dùng mở rộng chân ngõ ra cho vi điều khiển.                    |
| `74HC165 Input Shift Register (PISO)`        | `wokwi-74hc165`             | `D0`..`D7`, `PL`, `CP`, `CE`, `DS`, `Q7`, `Q7N`, `VCC`, `GND`     | IC ghi dịch 8-bit vào song song ra nối tiếp (PISO) dùng mở rộng chân đọc nút nhấn/cảm biến số.                    |
| `DIP Switch 8`                               | `wokwi-dip-switch-8`        | `1a`..`8a`, `1b`..`8b`                                            | Cụm 8 công tắc gạt độc lập dạng nhúng (thường dùng cấu hình địa chỉ phần cứng hoặc chế độ hoạt động).             |
| `HX711 Load Cell (5kg)`                      | `wokwi-hx711`               | `VCC`, `SCK`, `DT`, `GND`                                         | `type` (`"5kg"`). Cảm biến cân nặng dạng thanh 5kg tích hợp mạch khuếch đại và chuyển đổi ADC 24-bit HX711.       |
| `HX711 Load Cell (50kg)`                     | `wokwi-hx711`               | `VCC`, `SCK`, `DT`, `GND`                                         | `type` (`"50kg"`). Bộ 4 cảm biến cân nặng nửa cầu 50kg (tổng tải 200kg) kèm mạch HX711.                           |
| `IR Receiver`                                | `wokwi-ir-receiver`         | `DAT`, `GND`, `VCC`                                               | Mắt thu tín hiệu hồng ngoại (tần số sóng mang 38kHz) giải mã các chuẩn giao thức như NEC.                         |
| `IR Remote`                                  | `wokwi-ir-remote`           | *(Không có chân vật lý — truyền không dây)*                       | Bộ điều khiển từ xa hồng ngoại ảo gửi mã phím trực tiếp tới mọi `IR Receiver` có mặt trên sơ đồ.                  |
| `Rotary Encoder (KY-040)`                    | `wokwi-ky-040`              | `CLK`, `DT`, `SW`, `VCC`, `GND`                                   | Cảm biến xoay vô cực xác định chiều quay và số bước xung kèm công tắc nhấn trục (`SW`).                           |
| `Keypad`                                     | `wokwi-membrane-keypad`     | `R1`..`R4`, `C1`..`C4`                                            | Bàn phím ma trận màng 4 hàng x 4 cột (16 phím: `0-9`, `A-D`, `*`, `#`), hỗ trợ gõ trực tiếp từ bàn phím máy tính. |
| `Potentiometer`                              | `wokwi-potentiometer`       | `GND`, `SIG`, `VCC`                                               | Biến trở xoay 3 chân xuất tín hiệu điện áp tương tự liên tục vào chân ADC của ESP32.                              |
| `Slide Potentiometer`                        | `wokwi-slide-potentiometer` | `GND`, `SIG`, `VCC`, `GND2`, `VCC2`                               | Biến trở trượt tuyến tính (thường dùng mô phỏng thanh điều chỉnh âm lượng hoặc mức ga).                           |
| `16 Channel Analog Multiplexer (CD74HC4067)` | `wokwi-cd74hc4067`          | `C0`..`C15`, `SIG`, `S0`..`S3`, `EN`, `VCC`, `GND`                | IC dồn/phân kênh 16 đường tín hiệu tương tự hoặc số sử dụng 4 chân điều khiển địa chỉ (`S0`–`S3`).                |

#### 3.4. Sensor (Nhóm cảm biến đo lường môi trường & chuyển động)

| Component Name (Nguyên văn)          | `diagram.json` Type            | Pinout (Sơ đồ chân)                                       | Configurable Attributes (`attrs`) & Vietnamese Note (Thuộc tính & Ghi chú)                                               |
| ------------------------------------ | ------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `HC-SR04 Ultrasonic Distance Sensor` | `wokwi-hc-sr04`                | `VCC`, `TRIG`, `ECHO`, `GND`                              | Cảm biến đo khoảng cách bằng sóng siêu âm (tầm đo ảo từ 2cm đến 400cm, chỉnh bằng thanh trượt khi chạy).                 |
| `MQ2 Gas Sensor`                     | `wokwi-gas-sensor`             | `VCC`, `GND`, `DOUT`, `AOUT`                              | Cảm biến phát hiện khí dễ cháy (LPG, Propane, Methane) và khói; xuất cả ngưỡng số (`DOUT`) và giá trị tương tự (`AOUT`). |
| `DHT22`                              | `wokwi-dht22`                  | `VCC`, `SDA`, `NC`, `GND`                                 | `temperature`, `humidity`. Cảm biến nhiệt độ (-40°C đến 80°C) và độ ẩm (0–100%) giao tiếp 1 dây chuẩn riêng.             |
| `DS18B20 Temperature Sensor (beta)`  | `wokwi-ds18b20`                | `GND`, `DQ`, `VCC`                                        | Cảm biến nhiệt độ kỹ thuật số độ chính xác cao giao tiếp chuẩn 1-Wire (trạng thái thử nghiệm `beta`).                    |
| `PIR Motion Sensor`                  | `wokwi-pir-motion-sensor`      | `VCC`, `OUT`, `GND`                                       | Cảm biến hồng ngoại thụ động phát hiện chuyển động; có nút nhấn `Simulate motion` để kích hoạt xung HIGH.                |
| `Analog Temperature Sensor (NTC)`    | `wokwi-ntc-temperature-sensor` | `VCC`, `OUT`, `GND`                                       | `beta` (mặc định `3950`). Cảm biến nhiệt điện trở hệ số âm xuất điện áp tương tự tỷ lệ nghịch với nhiệt độ.              |
| `Photoresistor (LDR) Sensor`         | `wokwi-photoresistor-sensor`   | `VCC`, `GND`, `DO`, `AO`                                  | Mô-đun cảm biến quang trở đo cường độ ánh sáng (đơn vị Lux) kèm mạch so sánh LM393.                                      |
| `MPU6050 Accelerometer + Gyroscope`  | `wokwi-mpu6050`                | `VCC`, `GND`, `SCL`, `SDA`, `XDA`, `XCL`, `AD0`, `INT`    | Cảm biến đo lường quán tính 6 trục (3 trục gia tốc kế + 3 trục con quay hồi chuyển) giao tiếp I2C (địa chỉ `0x68`).      |
| `BMP180 Barometric Pressure Sensor`  | `wokwi-bmp180`                 | `VCC`, `GND`, `SCL`, `SDA`                                | Cảm biến đo áp suất khí quyển (hPa), độ cao và nhiệt độ môi trường qua giao tiếp I2C.                                    |
| `MFRC522 RFID Reader`                | `wokwi-mfrc522`                | `SDA`, `SCK`, `MOSI`, `MISO`, `IRQ`, `GND`, `RST`, `3.3V` | Đầu đọc/ghi thẻ từ không tiếp xúc RFID tần số 13.56MHz giao tiếp SPI, cho phép giả lập quẹt thẻ với mã UID tùy chỉnh.    |
| `DS1307 RTC`                         | `wokwi-ds1307`                 | `5V`, `GND`, `SDA`, `SCL`, `SQW`                          | `initTime` (mặc định đồng bộ theo giờ hệ thống). Mô-đun đồng hồ thời gian thực giao tiếp I2C (địa chỉ `0x68`).           |

#### 3.5. Output (Nhóm cơ cấu chấp hành & Ngõ ra công suất)

| Component Name (Nguyên văn)        | `diagram.json` Type     | Pinout (Sơ đồ chân)                                                                                   | Configurable Attributes (`attrs`) & Vietnamese Note (Thuộc tính & Ghi chú)                                            |
| ---------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `Buzzer`                           | `wokwi-buzzer`          | `1` (-), `2` (+)                                                                                      | `volume` (âm lượng). Còi áp điện phát âm thanh thực tế qua loa máy tính dựa trên tần số xung PWM cấp vào.             |
| `Servo`                            | `wokwi-servo`           | `PWM`, `V+`, `GND`                                                                                    | `horn` (`"single"`, `"double"`, `"cross"`). Động cơ Servo góc quay 0°–180° điều khiển bằng xung PWM chu kỳ 20ms.      |
| `Bipolar Stepper Motor`            | `wokwi-stepper-motor`   | `A-`, `A+`, `B+`, `B-`                                                                                | `size` (`"8"`, `"11"`, `"14"`, `"17"`, `"23"`), `steps` (số bước/vòng, mặc định `200`). Động cơ bước lưỡng cực 2 pha. |
| `A4988 Stepper Motor Driver`       | `wokwi-a4988`           | `ENABLE`, `MS1`..`MS3`, `RESET`, `SLEEP`, `STEP`, `DIR`, `VMOT`, `GND`, `2B`, `2A`, `1A`, `1B`, `VDD` | Mạch điều khiển vi bước động cơ bước A4988, nhận xung bước (`STEP`) và chiều quay (`DIR`) từ ESP32.                   |
| `Biaxial Stepper Motor`            | `wokwi-biaxial-stepper` | `A1`, `A2`, `B1`, `B2`, `C1`, `C2`, `D1`, `D2`                                                        | Động cơ bước hai trục đồng tâm (thường dùng làm kim giờ/phút hoặc đồng hồ đo tốc độ trên xe hơi).                     |
| `NLSF595 SPI Tri-Color LED Driver` | `wokwi-nlsf595`         | `VCC`, `GND`, `SI`, `SCK`, `RCK`, `OE`, `Q0`..`Q7`                                                    | IC điều khiển dãy đèn LED 3 màu qua giao tiếp nối tiếp SPI.                                                           |
| `Relay Module`                     | `wokwi-relay-module`    | `VCC`, `GND`, `IN`, `COM`, `NO`, `NC`                                                                 | Mô-đun rơ-le đơn kênh cách ly kích mức cao/thấp, có hiệu ứng đóng tiếp điểm và đèn báo trạng thái.                    |
| `DPDT Relay`                       | `wokwi-dpdt-relay`      | `COIL1`, `COIL2`, `COM1`, `NO1`, `NC1`, `COM2`, `NO2`, `NC2`                                          | Rơ-le 2 cực 2 vị trí (Double Pole Double Throw) đóng ngắt đồng thời 2 mạch điện độc lập.                              |

#### 3.6. Breadboard (Nhóm bảng mạch cắm thử)

| Component Name (Nguyên văn) | `diagram.json` Type     | Specifications & Vietnamese Note (Thông số & Ghi chú)                                                                          |
| --------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `Breadboard`                | `wokwi-breadboard`      | Bảng mạch cắm thử kích thước đầy đủ (*FULL* — 830 lỗ), gồm 2 thanh nguồn trên/dưới và 63 cột cắm linh kiện chia đôi rãnh giữa. |
| `Half Breadboard`           | `wokwi-breadboard-half` | Bảng mạch cắm thử kích thước một nửa (*HALF* — 400 lỗ), 30 cột cắm linh kiện kèm 2 thanh nguồn hai bên.                        |
| `Mini Breadboard`           | `wokwi-breadboard-mini` | Bảng mạch cắm thử siêu nhỏ (*MINI* — 170 lỗ), 17 cột cắm, không có thanh nguồn chạy dọc hai bên.                               |

#### 3.7. Misc (Nhóm linh kiện bổ trợ, gỡ lỗi & mở rộng)

| Component Name (Nguyên văn)   | `diagram.json` Type    | Functional Specification & Vietnamese Note (Đặc tả chức năng & Ghi chú)                                                                                                                  |
| ----------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Junction (beta)`             | `wokwi-junction`       | Điểm nút nối dây dẫn tự do trên không gian mạch (trạng thái thử nghiệm `beta`), giúp tổ chức dây rẽ nhánh gọn gàng.                                                                      |
| `Logic Analyzer (8 channels)` | `wokwi-logic-analyzer` | Máy phân tích logic 8 kênh (`D0`–`D7` + `GND`), ghi lại toàn bộ biến thiên xung số và tự động xuất tệp chuẩn `.vcd` để mở bằng PulseView/Sigrok.                                         |
| `microSD card`                | `wokwi-microsd-card`   | Mô-đun khe cắm thẻ nhớ microSD giao tiếp SPI (`CS`, `SCK`, `MOSI`, `MISO`, `VCC`, `GND`), hỗ trợ tạo hệ thống tệp ảo FAT32 để đọc/ghi dữ liệu.                                           |
| `Wokwi Logo`                  | `wokwi-logo`           | Phần tử đồ họa hiển thị biểu tượng Wokwi trên sơ đồ mạch phục vụ mục đích trình bày.                                                                                                     |
| `Text`                        | `wokwi-text`           | Nhãn văn bản tĩnh (`attrs.text`) dùng để ghi chú thích tên khối mạch, thông số điện áp ngay trên Canvas.                                                                                 |
| `Custom Chip`                 | `chip-<name>`          | Vi mạch tùy chỉnh cho phép lập trình viên tự viết mô hình hành vi phần cứng mới bằng ngôn ngữ C hoặc Rust (biên dịch sang WebAssembly).                                                  |
| `WiFi Access Point`           | `wokwi-wifi-ap`        | Điểm truy cập WiFi ảo độc lập hiển thị **biểu tượng ổ khóa (Locked)** — tính năng nâng cao dành riêng cho người dùng gói trả phí (*Wokwi Club / Pro*) để cấu hình mạng nội bộ tùy chỉnh. |

#### 3.8. Power & Logic (Nhóm ký hiệu nguồn & Cổng logic số)

##### A. Power (Ký hiệu nguồn điện)

- `VCC Symbol` (`wokwi-vcc`): Ký hiệu cấp nguồn dương cố định (mặc định `5V`, có thể cấu hình `3.3V` qua thuộc tính `voltage`) giúp giảm bớt dây nối nguồn dài trên sơ đồ.
- `GND Symbol` (`wokwi-gnd`): Ký hiệu nối đất (Mass / `0V`) chuẩn hóa sơ đồ nguyên lý.

##### B. Logic (Cổng logic cơ bản & Mạch tuần tự)

Nhóm linh kiện mô phỏng mạch số thuần túy (Digital Logic Gates & Sequential Circuits) với tốc độ phản hồi tức thời:

- `NOT gate (inverter)` (`wokwi-gate-not`): Cổng đảo logic 1 ngõ vào (`A` $\rightarrow$ `OUT`).
- `AND gate` (`wokwi-gate-and`): Cổng VÀ logic 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `OR gate` (`wokwi-gate-or`): Cổng HOẶC logic 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `XOR gate` (`wokwi-gate-xor`): Cổng HOẶC loại trừ 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `NAND gate` (`wokwi-gate-nand`): Cổng VÀ-ĐẢO 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `NOR gate` (`wokwi-gate-nor`): Cổng HOẶC-ĐẢO 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `XNOR gate` (`wokwi-gate-xnor`): Cổng ĐỒNG NHẤT (XOR đảo) 2 ngõ vào (`A`, `B` $\rightarrow$ `OUT`).
- `MUX` (`wokwi-mux`): Bộ dồn kênh số 2-sang-1 (`A`, `B`, chân chọn `SEL` $\rightarrow$ `OUT`).
- `Flip-Flop D` (`wokwi-flip-flop-d`): Mạch chốt D kích hoạt theo sườn xung nhịp (`D`, `CLK` $\rightarrow$ `Q`, `NOTQ`).
- `Flip-Flop DR` (`wokwi-flip-flop-dr`): Mạch chốt D tích hợp thêm chân xóa bất đồng bộ `R` (Reset).
- `Flip-Flop DSR` (`wokwi-flip-flop-dsr`): Mạch chốt D tích hợp đầy đủ chân đặt `S` (Set) và chân xóa `R` (Reset).
- `Clock Generator` (`wokwi-clock-generator`): Bộ tạo xung nhịp vuông độc lập với tần số tùy chỉnh (`attrs.frequency`, đơn vị Hz).

### 4. Simulation Engine, Debugging & Networking Specification (Đặc tả Lõi Mô phỏng, Gỡ lỗi & Kết nối Mạng)

#### 4.1. Compilation & Firmware Execution Pipeline (Luồng biên dịch & Thực thi mã máy)

- **Cloud Build Server (Máy chủ biên dịch đám mây):** Khi nhấn `Start Simulation`, mã nguồn (`sketch.ino` hoặc project `ESP-IDF`) cùng tệp `libraries.txt` được gửi lên máy chủ biên dịch trên đám mây, sử dụng trình biên dịch chuẩn (`xtensa-esp32-elf-gcc` hoặc `riscv32-esp-elf-gcc`) và lưu cache kết quả để tăng tốc các lần chạy sau.
- **Instruction-Level Simulation (Mô phỏng mức tập lệnh CPU):** Trình duyệt tải tệp nhị phân `.bin` về và chạy trực tiếp trên lõi mô phỏng kiến trúc Xtensa/RISC-V viết bằng WebAssembly, mô phỏng chính xác các thanh ghi ngoại vi (GPIO, Timer, ADC, DAC, PWM/LEDC, UART, SPI, I2C, RMT).

#### 4.2. Virtual Serial Monitor & Debugging Tools (Cổng nối tiếp ảo & Công cụ gỡ lỗi)

- **Serial Monitor (Cổng giao tiếp UART0):**
    - Tự động mở ở nửa dưới khung Canvas khi mã nguồn gọi hàm `Serial.begin(...)`.
    - Hỗ trợ gửi chuỗi ký tự từ bàn phím xuống chân `RX0` của ESP32 với tùy chọn ký tự kết thúc dòng (`No line ending`, `Newline \n`, `Carriage return \r`, `Both NL & CR`).

- **GDB Debugging (Gỡ lỗi mức mã nguồn):** Hỗ trợ kết nối trình gỡ lỗi GDB (đặt Breakpoint, xem giá trị biến và thanh ghi) thông qua cấu hình trong `wokwi.toml`.
- **VCD Waveform Export (Xuất dạng sóng logic):** Khi dừng mô phỏng có gắn `Logic Analyzer (8 channels)`, trình duyệt tự động tải xuống tệp `wokwi-logic.vcd` chứa dấu thời gian chính xác của từng chuyển mức logic `0`/`1`.

#### 4.3. Virtual WiFi & IoT Network Gateway (Cổng kết nối mạng WiFi & IoT ảo)

- **Built-in Virtual WiFi (`Wokwi-GUEST`):** Mọi chip ESP32 trong Wokwi đều có thể kết nối trực tiếp vào điểm phát sóng ảo mặc định có SSID là `Wokwi-GUEST` (không mật khẩu).
- **Internet Access & Protocol Support:** Lưu lượng mạng từ ESP32 được định tuyến qua cổng mạng (WiFi Gateway) của Wokwi ra Internet thực tế, hỗ trợ đầy đủ giao thức `HTTP`, `HTTPS` (TLS/SSL), `MQTT`, `WebSockets` và `NTP`.
- **Private Network Gateway (Tính năng trả phí):** Cho phép thiết bị ESP32 mô phỏng giao tiếp trực tiếp với các máy chủ cục bộ (`localhost`) đang chạy trên máy tính cá nhân của lập trình viên.