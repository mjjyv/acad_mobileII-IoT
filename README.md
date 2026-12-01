# Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT

> **Học phần:** Lập trình Di động 2 | **Mô hình triển khai:** 100% Mô phỏng Wokwi + Mosquitto MQTT Broker + Node.js/TypeScript Backend + React Native App

---

## Bảng 06 Sản phẩm Bàn giao (Theo Phiếu chấm Đồ án)

| STT | Hạng mục nộp bài (`phieu-cham.md`) | Trọng số | Liên kết công khai (Public URL) | Vị trí trong Repo |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | **60% (6,0đ)** | `[Chèn Link GitHub / Google Drive]` | `mobile/` |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | **20% (2,0đ)** | `[Chèn Link GitHub + Swagger Cloud URL]` | `server/` |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | **20% (2,0đ)** | `[Chèn Link Wokwi Public Project]` | `firmware/` |
| **4** | **Báo cáo đồ án (Word/PDF)** | *Gồm trong A,B,C* | `[Chèn Link Google Drive / PDF]` | [`docs/`](./docs/00-INDEX.md) |
| **5** | **Slide thuyết trình** | *Gồm trong A,B,C* | `[Chèn Link Slide thuyết trình]` | `docs/` |
| **6** | **Video demo sản phẩm (nếu có)** | *Minh chứng* | `[Chèn Link YouTube / Drive]` | — |

---

## Kiến trúc Tổng thể 3 Tầng (Hybrid MQTT + REST API)

```mermaid
flowchart LR
    ESP["Wokwi ESP32 Edge\n(FreeRTOS Dual-Core + PubSubClient)"] <-->|"MQTT TCP :1883 / TLS :8883\n(Wi-Fi Wokwi-GUEST)"| Broker["Mosquitto MQTT Broker\n(Auth + ACL + QoS 1 + Retain + LWT)"]
    Broker <-->|"MQTT Sub/Pub"| Server["Node.js / TypeScript Backend\n(Rule Engine + PostgreSQL + BullMQ/Redis)"]
    Broker <-->|"MQTT WS :9001 / WSS :9443"| Mobile["React Native App (TypeScript)\n(Clean Arch + MVVM)"]
    Server <-->|"HTTPS REST API\n(Auth, History, Rules, PIN, Token)"| Mobile
    Server -->|"FCM v1 / APNs"| Mobile
```

## Cấu trúc Thư mục Dự án

```plaintext
smarthome-iot-project/
├── README.md                          # Trang chủ dự án & Bảng 06 Link bàn giao
├── docker-compose.yml                 # Mosquitto Broker, Node.js API, PostgreSQL, Redis
├── firmware/                          # Bài Lab 1 (20%): ESP32 FreeRTOS MQTT & Wokwi diagram.json
├── server/                            # Bài Lab 2 (20%): Mosquitto (conf, acl) & Backend Node.js/TS
├── mobile/                            # Bài Lab 3 (60%): React Native (TypeScript, Clean Arch + MVVM)
├── docs/                              # Hệ thống tài liệu kỹ thuật 6 chương + Rubric Mapping
└── references/                        # Hồ sơ tham chiếu gốc, Phiếu chấm & Đặc tả Wokwi
```

## Hệ thống Tài liệu Kỹ thuật (`/docs`)

- **[Mục lục Tổng thể & Đối chiếu Phiếu chấm (00-INDEX)](./docs/00-INDEX.md)**
- **[Chương 1: Tổng quan Hệ thống & Kiến trúc 3 tầng](./docs/01-system-overview.md)**
- **[Chương 2: Thiết kế Mô phỏng Phần cứng Wokwi & Firmware FreeRTOS](./docs/02-hardware-wokwi.md)**
- **[Chương 3: Thiết kế MQTT Broker, CSDL PostgreSQL & Cloud REST API](./docs/03-broker-backend-api.md)**
- **[Chương 4: Hệ thống Cảnh báo Thời gian thực (Push Notification)](./docs/04-push-notification.md)**
- **[Chương 5: Phân tích Thiết kế UML & Kiến trúc React Native](./docs/05-uml-react-native-arch.md)**
- **[Chương 6: Kịch bản Kiểm thử E2E & Danh mục Bàn giao](./docs/06-testing-handover.md)**
# acad_mobileII-IoT
