# Server & Broker (Bài Lab 2 – Hướng 1: Cloud Miễn phí Toàn phần)

Thư mục này chứa hạ tầng kiểm thử Broker (EMQX Cloud Serverless) và mã nguồn Backend Node.js/TypeScript (triển khai trên **Render**, kết nối **Neon PostgreSQL** & **Upstash Redis**).

## 1. Kiểm thử EMQX Cloud Broker & ACL (`B1–B4`)

Chạy script kiểm thử tự động (chứng minh TLS `:8883`, Auth, QoS 1, Retain, ACL Deny MQTT v5 và đa client đồng thời):

```bash
chmod +x server/scripts/test-emqx-broker.sh
./server/scripts/test-emqx-broker.sh
```

Log kết quả được lưu tự động tại `server/mosquitto/log/broker-verification-*.log` (đã được `.gitignore` loại trừ khỏi Git) để chụp ảnh/trích xuất vào báo cáo Bài Lab 2.

## 2. Cấu hình Biến môi trường (`server/.env`)

Sao chép mẫu tại [server/.env.example](./.env.example) thành `server/.env` (tuyệt đối không commit `server/.env`) và điền các giá trị thật từ 4 dịch vụ:
1. **EMQX Cloud Serverless (`yfdc22a2`):** `MQTT_BROKER_URL`, `MQTT_BACKEND_USER`, `MQTT_BACKEND_PASS`.
2. **Supabase PostgreSQL:** `DATABASE_URL` (dùng **Session Pooler** cổng `5432` dạng `aws-0-...pooler.supabase.com:5432/postgres?sslmode=require` để tương thích IPv4 trên Render).
3. **Upstash Redis:** `REDIS_URL` (bắt đầu bằng `rediss://`).
4. **Firebase Admin SDK:** `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`.
5. **JWT Secret:** Tự sinh ngẫu nhiên bằng `openssl rand -hex 32`.
