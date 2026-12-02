# Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT (`acad_mobileII-IoT`)

> **Học phần:** Lập trình Di động 2 | **Mô hình triển khai (Hướng 1):** 100% Mô phỏng Wokwi + **EMQX Cloud Serverless** (`MQTTS :8883` / `WSS :8084`) + **Render** (Node.js/TS) + **Supabase** (PostgreSQL) + **Upstash** (Redis) + **React Native App**

---

## Bảng 06 Sản phẩm Bàn giao (Theo Phiếu chấm Đồ án)

| STT | Hạng mục nộp bài (`phieu-cham.md`) | Trọng số | Liên kết công khai (Public URL) | Vị trí trong Repo |
| :---: | :--- | :---: | :--- | :--- |
| **1** | **Mã nguồn ứng dụng React Native (Bài lab 3)** | **60% (6,0đ)** | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/mobile) | `mobile/` |
| **2** | **Mã nguồn / cấu hình Broker & Backend (Bài lab 2)** | **20% (2,0đ)** | [https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server](https://github.com/mjjyv/acad_mobileII-IoT/tree/main/server) *(kèm Render Swagger URL sau deploy)* | `server/` |
| **3** | **Mã nguồn ESP32 và sơ đồ mạch (Bài lab 1)** | **20% (2,0đ)** | [https://wokwi.com/projects/482193135723911169](https://wokwi.com/projects/482193135723911169) | `firmware/` |
| **4** | **Báo cáo đồ án (Word/PDF)** | *Gồm trong A,B,C* | `[Chèn Link Google Drive / PDF]` | [`docs/`](./docs/00-INDEX.md) |
| **5** | **Slide thuyết trình** | *Gồm trong A,B,C* | `[Chèn Link Slide thuyết trình]` | `docs/` |
| **6** | **Video demo sản phẩm (nếu có)** | *Minh chứng* | `[Chèn Link YouTube / Drive]` | — |

---

## Kiến trúc Tổng thể 3 Tầng (Hybrid MQTT TLS + REST API)

```mermaid
flowchart LR
    ESP["Wokwi ESP32 Edge\n(FreeRTOS Dual-Core + WiFiClientSecure)"] <-->|"MQTTS TLS :8883\n(Wi-Fi Wokwi-GUEST)"| Broker["EMQX Cloud Serverless v5\n(Auth + ACL + QoS 1 + Retain + LWT)"]
    Broker <-->|"MQTTS TLS :8883"| Server["Render Cloud Backend\n(Node.js/TS + Rule Engine + BullMQ)"]
    Server <-->|"SSL"| DB[("Supabase PostgreSQL\n& Upstash Redis")]
    Broker <-->|"MQTT over WSS :8084"| Mobile["React Native App (TypeScript)\n(Clean Arch + MVVM)"]
    Server <-->|"HTTPS REST API\n(Auth, History, Rules, PIN, Token)"| Mobile
    Server -->|"FCM v1 / APNs"| Mobile
```

## Cấu trúc Thư mục Dự án

```plaintext
acad_mobileII-IoT/
├── AGENTS.md                          # Hiến pháp điều hành AI Agent (luồng, prompt gate, release)
├── .agents/                           # Bộ nhớ dài hạn (PROJECT_CORE, PROMPT_TRACE, PHASE_RETROSPECTIVE) & Skills
├── README.md                          # Trang chủ dự án & Bảng 06 Link bàn giao
├── docker-compose.yml                 # Dự phòng chạy cục bộ (Hướng 2/3) — Cloud chính thức dùng Hướng 1
├── firmware/                          # Bài Lab 1 (20%): ESP32 FreeRTOS MQTTS (:8883) & Wokwi diagram.json
├── server/                            # Bài Lab 2 (20%): Node.js/TS Backend (Render), Prisma (Neon), Script test ACL
├── mobile/                            # Bài Lab 3 (60%): React Native (TypeScript, Clean Arch + MVVM, WSS :8084)
├── docs/                              # Hệ thống tài liệu kỹ thuật chính thức (Single Source of Truth)
└── references/                        # Kho tài liệu tham khảo gốc, Phiếu chấm, GUIDE.v2.md & Đặc tả Wokwi
```

## Hệ thống Tài liệu Kỹ thuật (`/docs`)

- **[Mục lục Tổng thể & Đối chiếu Phiếu chấm (00-INDEX)](./docs/00-INDEX.md)**
- **[Chương 1: Tổng quan Hệ thống & Kiến trúc 3 tầng](./docs/01-system-overview.md)**
- **[Chương 2: Thiết kế Mô phỏng Phần cứng Wokwi & Firmware FreeRTOS](./docs/02-hardware-wokwi.md)**
- **[Chương 3: Thiết kế EMQX Cloud Broker, CSDL Supabase & Render REST API](./docs/03-broker-backend-api.md)**
- **[Chương 4: Hệ thống Cảnh báo Thời gian thực (Push Notification)](./docs/04-push-notification.md)**
- **[Chương 5: Phân tích Thiết kế UML & Kiến trúc React Native](./docs/05-uml-react-native-arch.md)**
- **[Chương 6: Kịch bản Kiểm thử E2E & Danh mục Bàn giao](./docs/06-testing-handover.md)**

## Trạng thái Các Phân hệ
- **Firmware (`firmware/`):** Hoàn tất 100%, đã xác minh chạy ổn định trên Wokwi Public (`https://wokwi.com/projects/482193135723911169`) kết nối EMQX Cloud TLS `:8883`.
- **Backend & Broker (`server/`):** Hoàn tất code, đã đẩy schema + seed Supabase, pass kiểm thử E2E và tối ưu `server/package.json` cho build production trên Render (`NODE_ENV=production`).
- **Mobile App (`mobile/`):** Hoàn tất **Lab 3 (Phase 0–4)** với 5 tab (`Giám sát`, `Điều khiển`, `Biểu đồ`, `An ninh`, `Cài đặt`) theo Clean Arch + MVVM + Editorial Taste UI: `paho-mqtt` WSS `:8084`, 7 kênh cảm biến + Hover SVG + Random Walk/Wokwi, Đèn NeoPixel + Rèm Servo + 3 Smart Scenes + Ngôi nhà 2.5D SVG, Keypad 3x4/Rules/Nhật ký đánh dấu, Push 3 trạng thái (`eas.projectId`), pass `tsc --noEmit` & `expo install --check`.
