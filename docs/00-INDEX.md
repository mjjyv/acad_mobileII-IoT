[Trang chủ Dự án](../README.md) | [Chương 1: Tổng quan →](./01-system-overview.md)

# MỤC LỤC TỔNG THỂ & ĐỐI CHIẾU PHIẾU CHẤM (INDEX & RUBRIC MAPPING)

## 1. Bảng 06 Sản phẩm Bàn giao (Theo Phiếu chấm Đồ án)

| STT | Hạng mục nộp bài (`phieu-cham.md`) | Trọng số | Liên kết công khai (Public URL) | Tài liệu liên quan |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | **60% (6,0đ)** | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile) | [Chương 5](./05-uml-react-native-arch.md), [Chương 4](./04-push-notification.md) |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | **20% (2,0đ)** | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server) *(kèm Render Swagger URL)* | [Chương 3](./03-broker-backend-api.md) |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | **20% (2,0đ)** | [https://wokwi.com/projects/482193135723911169](https://wokwi.com/projects/482193135723911169) | [Chương 2](./02-hardware-wokwi.md) |
| **4** | **Báo cáo đồ án (Word/PDF)** | *Gồm trong A,B,C* | `[Chèn Link Báo cáo PDF/Word]` | Toàn bộ `/docs` |
| **5** | **Slide thuyết trình** | *Gồm trong A,B,C* | `[Chèn Link Slide]` | [Chương 6](./06-testing-handover.md) |
| **6** | **Video demo sản phẩm (nếu có)** | *Minh chứng* | `[Chèn Link Video Demo]` | [Chương 6](./06-testing-handover.md) |

---

## 2. Danh mục Tài liệu Kỹ thuật (`/docs`)

| Tệp tài liệu | Nội dung chính | Phạm vi trọng tâm |
| :--- | :--- | :--- |
| **[01-system-overview.md](./01-system-overview.md)** | Chương 1: Tổng quan dự án, phạm vi 100% Wokwi, kiến trúc Hybrid Cloud (EMQX + Render + Neon + Upstash) | Toàn hệ thống |
| **[02-hardware-wokwi.md](./02-hardware-wokwi.md)** | Chương 2: Bảng ánh xạ 10 linh kiện chuẩn Wokwi, sơ đồ chân ADC1/GPIO, FreeRTOS Dual-Core & `WiFiClientSecure` `:8883` | **Bài Lab 1 (20%)** |
| **[03-broker-backend-api.md](./03-broker-backend-api.md)** | Chương 3: EMQX Cloud Serverless (Topics, QoS, Retain, LWT, Auth/ACL), Render Node.js/TS, Neon ERD 6 bảng & REST API | **Bài Lab 2 (20%)** |
| **[04-push-notification.md](./04-push-notification.md)** | Chương 4: Cloud Push Gateway (FCM/APNs), Render + Upstash BullMQ/Redis, vòng đời Token & 3 trạng thái trên React Native | **Bài Lab 2 & 3** |
| **[05-uml-react-native-arch.md](./05-uml-react-native-arch.md)** | Chương 5: Sơ đồ Use Case, Activity, Class & Kiến trúc React Native TypeScript (`src/`, Clean Arch + MVVM, `wss :8084`) | **Bài Lab 3 (60%)** |
| **[06-testing-handover.md](./06-testing-handover.md)** | Chương 6: 08 kịch bản Test E2E (MQTT TLS + Push + Reconnect + ACL), kiểm thử mất mạng & Checklist nộp bài | **Nghiệm thu (100%)** |

---

## 3. Ma trận Đối chiếu Tiêu chí Phiếu chấm (`phieu-cham.md`)

Bảng dưới đây đảm bảo mọi tiêu chí đánh giá trên phiếu chấm đều có thiết kế kỹ thuật và bằng chứng kiểm thử tương ứng:

| Mã tiêu chí | Nội dung đánh giá (`phieu-cham.md`) | Điểm | Thiết kế & Minh chứng trong Tài liệu |
| :---: | :--- | :---: | :--- |
| **A1** | Giao diện & UX React Native | 1,0 | [Chương 5 (§5.4)](./05-uml-react-native-arch.md#54-kiến-trúc-mã-nguồn-react-native-typescript-clean-arch--mvvm) — Dashboard real-time, banner trạng thái Broker/LWT, biểu đồ, Bottom Tabs |
| **A2** | Kết nối Broker & Pub/Sub đúng topic | 1,0 | [Chương 3 (§3.2)](./03-broker-backend-api.md#32-quy-hoạch-mqtt-topic-tree-qos-retain-lwt--access-control) & [Chương 5 (§5.4)](./05-uml-react-native-arch.md#54-kiến-trúc-mã-nguồn-react-native-typescript-clean-arch--mvvm) — `MqttService` (`WSS :8084`), QoS 1, xử lý Retain |
| **A3** | Hiển thị dữ liệu & Điều khiển ESP32 | 1,5 | [Chương 5 (§5.4)](./05-uml-react-native-arch.md#54-kiến-trúc-mã-nguồn-react-native-typescript-clean-arch--mvvm) & [Chương 6 (TC-01, TC-03)](./06-testing-handover.md#61-bảng-kịch-bản-kiểm-thử-end-to-end) |
| **A4** | Chất lượng mã nguồn React Native | 1,0 | [Chương 5 (§5.3, §5.4)](./05-uml-react-native-arch.md#53-biểu-đồ-lớp-class-diagram) — TypeScript, Clean Architecture + MVVM (`src/core`, `src/features`) |
| **A5** | Xử lý lỗi & độ ổn định (Reconnect, Validate) | 0,5 | [Chương 5 (§5.4)](./05-uml-react-native-arch.md#54-kiến-trúc-mã-nguồn-react-native-typescript-clean-arch--mvvm) & [Chương 6 (TC-08)](./06-testing-handover.md#61-bảng-kịch-bản-kiểm-thử-end-to-end) — Exponential backoff + Zod validation |
| **A6–A7** | Báo cáo & Slide phần ứng dụng | 1,0 | [OVERVIEW.md](../references/OVERVIEW.md) & [Chương 6 (§6.3)](./06-testing-handover.md#63-danh-mục-06-tài-nguyên-bàn-giao--checklist-nghiệm-thu) |
| **B1** | Cài đặt & cấu hình Broker | 0,5 | [Chương 3 (§3.1, §3.2)](./03-broker-backend-api.md#31-kiến-trúc-cloud-broker-emqx-cloud-serverless--backend-render) — **EMQX Cloud Serverless v5** (`brokerbro`, TLS `:8883` MQTTS & `:8084` WSS) |
| **B2** | Hoạt động Broker (Pub/Sub, QoS, Retain, đa client) | 0,5 | [Chương 3 (§3.2)](./03-broker-backend-api.md#32-quy-hoạch-mqtt-topic-tree-qos-retain-lwt--access-control) & [Chương 6 (TC-03, TC-04)](./06-testing-handover.md#61-bảng-kịch-bản-kiểm-thử-end-to-end) |
| **B3** | Bảo mật & phân quyền Broker | 0,4 | [Chương 3 (§3.2.B)](./03-broker-backend-api.md#b-xác-thực--phân-quyền-trên-emqx-cloud-console-access-control) & [Chương 6 (TC-05)](./06-testing-handover.md#61-bảng-kịch-bản-kiểm-thử-end-to-end) — Authentication (3 Credentials) + Default Authorization ACL + TLS |
| **B4–B6** | Kiểm thử, Báo cáo & Slide phần Server | 0,6 | [Chương 6 (§6.1, §6.3)](./06-testing-handover.md) — Ảnh chụp EMQX Cloud Overview/Auth/ACL, log MQTTX/`mosquitto_sub` TLS & Swagger trên Render |
| **C1** | Thiết kế phần cứng ESP32 | 0,4 | [Chương 2 (§2.1, §2.2)](./02-hardware-wokwi.md) — Ánh xạ chuẩn Wokwi (`board-ssd1306`) + Pinout ADC1 tránh strapping |
| **C2** | Lập trình đọc cảm biến & điều khiển | 0,5 | [Chương 2 (§2.4)](./02-hardware-wokwi.md#24-kiến-trúc-đa-nhiệm-freertos-dual-core--mqtts-tls) — DHT22, HC-SR04, 3x ADC1, 2x Switch, Keypad 3x4, Relay, OLED |
| **C3** | Kết nối Wi-Fi & giao tiếp Broker | 0,5 | [Chương 2 (§2.4)](./02-hardware-wokwi.md#24-kiến-trúc-đa-nhiệm-freertos-dual-core--mqtts-tls) — `Wokwi-GUEST` + `WiFiClientSecure` + `PubSubClient` (`:8883`) + LWT & Birth |
| **C4–C6** | Chất lượng code, xử lý lỗi, Báo cáo & Slide ESP32 | 0,6 | [Chương 2 (§2.4)](./02-hardware-wokwi.md) & [Chương 6 (§6.2)](./06-testing-handover.md#62-kiểm-thử-cách-ly-lỗi-mạng--chỉ-số-lwt) — FreeRTOS tách Core 0/1 chống treo |

---

## 4. Kiểm soát Phiên bản Tài liệu

| Phiên bản | Ngày cập nhật | Nội dung thay đổi chính |
| :---: | :---: | :--- |
| `v1.0` | 2026-12-01 | Bản nháp ban đầu (HTTP REST + Flutter). |
| `v2.0` | 2026-12-01 | Đồng bộ theo `phieu-cham.md`, `plan.md` và `WOKWI...SPEC.md`: chuyển sang **React Native (TypeScript)** + **Hybrid MQTT/REST**, chuẩn hóa `diagram.json` Wokwi và bộ 06 tài nguyên bàn giao. |
| `v2.1` | 2026-12-01 | Chuyển đổi hạ tầng sang **Hướng 1 (Cloud Miễn phí Toàn phần)** và thiết lập hệ thống Agent OS (`AGENTS.md`, `.agents/`, `GUIDE.v2.md`). |
| `v2.2` | 2026-12-02 | Chốt Broker sang **EMQX Cloud Serverless v5** (`yfdc22a2.ala.asia-southeast1.emqxsl.com`, `MQTTS :8883` / `WSS :8084`) do HiveMQ Cloud ngừng cấp gói Serverless Free; khắc phục lỗi `task_wdt` khi bắt tay TLS trên Wokwi (`esp_task_wdt` 30s + `setHandshakeTimeout`). |
| `v2.3` | 2026-12-03 | Hoàn tất **Lab 3 (Phase 0–4)**: bổ sung tab `Điều khiển` (Đèn NeoPixel, Rèm Servo, 3 Smart Scenes, Ngôi nhà 2.5D SVG), cảnh báo `HIGH_TEMP (> 38 °C)`, đánh dấu kiểm tra Nhật ký, nút Navbar `Sự kiện`, ưu tiên Expo Push (`eas.projectId`) và đồng bộ toàn diện Code-Doc Parity. |

---

[Trang chủ Dự án](../README.md) | [Chương 1: Tổng quan →](./01-system-overview.md)
