# SmartHome IoT Mobile App (React Native + TypeScript — Bài Lab 3)

Ứng dụng di động giám sát môi trường & kiểm soát an ninh thời gian thực kết nối trực tiếp với **EMQX Cloud Serverless** (qua `WSS :8084`) và **Backend REST API** trên Render.

## 1. Kiến trúc & Tính năng chính
- **Clean Architecture + MVVM** (`src/core/`, `src/features/auth/`, `src/features/dashboard/`, `src/features/security/`).
- **MQTT over WSS (`:8084` TLS):** `paho-mqtt` tự động subscribe `smarthome/ESP32_SH_01/#`, nhận bản tin `Retain` + `LWT` (`online`/`offline`), validate JSON bằng `zod.safeParse()`, và tự động reconnect theo exponential backoff.
- **Điều khiển thời gian thực (`QoS 1`):** Bật/tắt Relay và chế độ An ninh (`Armed`), hiển thị trạng thái chờ đồng bộ cho đến khi ESP32 xác nhận `state/relay` / `state/security`.
- **Biểu đồ lịch sử & Quản trị:** Xem lịch sử cảm biến (`GET /sensors/history`), đổi mã PIN Keypad 3x4 từ xa (`^\d{4}$`), chỉnh ngưỡng Automation Rules (`pm25`, `soil_moisture`, `temperature`, `ups_voltage`), xem Nhật ký ra vào.
- **Push Notification 3 trạng thái:** Hỗ trợ Foreground, Background và Terminated (Killed) kèm Deep Link tới màn hình `AlertDetail`.

## 2. Chạy ứng dụng
```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

Quét mã QR bằng ứng dụng **Expo Go** trên điện thoại (hoặc nhấn `a` cho Android Emulator / `w` cho Web). Tại màn hình đăng nhập:
- Email mặc định (seed): `admin@smarthome.local` / `Admin123!`
- Mật khẩu MQTT `homeowner_01`: lấy từ EMQX Cloud Console (`Access Control -> Authentication`).
- Có thể đổi trực tiếp **Render API URL** ngay tại mục *Cấu hình Server & Broker* trên màn hình Login hoặc tab *Cài đặt*.
