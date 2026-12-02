---
name: prompt-architect
description: >-
  Chuẩn hóa và thẩm định mọi prompt của người dùng trước khi thiết kế hoặc viết mã
  cho dự án SmartHome IoT, ngăn chặn mâu thuẫn kiến trúc, sai lệch phiếu chấm
  hoặc yêu cầu làm suy giảm chất lượng hệ thống, đồng thời lưu vết vào PROMPT_TRACE.md.
---

# Skill: Prompt Architect & Anti-Regression Gate

## 1. Khi nào kích hoạt
- Mỗi khi nhận yêu cầu mới về tính năng, thay đổi hạ tầng, sửa cấu trúc thư mục, tích hợp công cụ mới, hoặc khi prompt của người dùng ngắn gọn/mơ hồ/có dấu hiệu trái ngược với `PROJECT_CORE.md` và `docs/`.

## 2. Quy trình 4 Bước Bắt buộc

### Bước 1 — Format Prompt (Chuẩn hóa Ý định)
Chuyển đổi prompt thô thành cấu trúc 5 mục:
1. **Mục tiêu gốc (Raw Intent):** Người dùng muốn đạt kết quả gì?
2. **Đặc tả chuẩn hóa (Formatted Spec):** Hành động cụ thể, đầu vào/đầu ra, file/module đích.
3. **Phân hệ tác động:** `firmware/`, `server/`, `mobile/`, `docs/`, hay `.agents/`.
4. **Ràng buộc bất biến:** Khớp `phieu-cham.md` (60/20/20), Hướng 1 (EMQX Cloud Serverless `8883/8084`, Render HTTPS, Neon, Upstash), FreeRTOS Dual-Core + ADC1, Clean Arch + MVVM + Zod.
5. **Tiêu chí nghiệm thu:** Cách kiểm chứng thành công (test, parity check, build/lint).

### Bước 2 — Thẩm định Xung đột & Chống Suy giảm Chất lượng
Kiểm tra nhanh 6 bẫy thường gặp:
- **Bẫy Hạ tầng:** Đề xuất deploy Mosquitto `:1883` lên Render Free, để Wokwi kết nối `localhost`, hoặc quay lại HiveMQ Cloud Serverless (đã ngừng cấp gói Free) $\rightarrow$ *Phản biện & chuyển về EMQX Cloud Serverless `:8883/:8084`.*
- **Bẫy Phần cứng ESP32:** Gắn cảm biến Analog vào ADC2 hoặc strapping pin (`0, 2, 12, 15`), dùng `wokwi-ssd1306` cũ, giảm stack TLS dưới `16384`, bỏ nới `esp_task_wdt` cho TLS Wokwi, hoặc dùng `delay()` chặn RTOS $\rightarrow$ *Chỉnh về chuẩn `docs/02-hardware-wokwi.md`.*
- **Bẫy Phiếu chấm:** Chuyển Mobile sang Flutter/Web, bỏ MQTT sang thuần HTTP Polling, bỏ Auth/ACL hoặc bỏ Auto-reconnect/Validation $\rightarrow$ *Cảnh báo mất điểm nặng (`60%` / `20%`) và giữ nguyên React Native + Hybrid MQTT.*
- **Bẫy Over-engineering:** Đề xuất làm Camera AI stream video, điều khiển hồng ngoại phức tạp, hoặc tách quá nhiều microservice khi chưa xong lõi $\rightarrow$ *Hướng về 4 nhóm khả thi `85–95/100` (An ninh, Khí hậu/Năng lượng, Cảnh báo môi trường, Smart Scenes).*
- **Bẫy Bảo mật:** Hardcode mật khẩu thật, JWT secret thật, `FIREBASE_PRIVATE_KEY` vào code/docs $\rightarrow$ *Ép dùng biến môi trường `.env` và placeholder.*
- **Bẫy Rác Tài liệu:** Lưu tài liệu tham khảo thô bừa bãi vào `docs/` hoặc sửa đè tệp lịch sử trong `references/` $\rightarrow$ *Phân loại đúng tầng (`docs/` vs `references/specs|updates/` vs `.agents/memory/`).*

### Bước 3 — Xử lý & Phản hồi
- Nếu **không xung đột**: Thực thi ngay theo bản đã chuẩn hóa và ghi nhận vào `.agents/memory/PROMPT_TRACE.md`.
- Nếu **có mâu thuẫn hoặc làm giảm chất lượng**: Giải thích ngắn gọn **tại sao cách đó gây hại**, đưa ra **phương án đã chuẩn hóa tối ưu hơn**, rồi mới thực thi (hoặc hỏi xác nhận nếu làm thay đổi lớn phạm vi).

### Bước 4 — Lưu vết
Ghi mục mới `[TRACE-XX]` vào `.agents/memory/PROMPT_TRACE.md` ngay sau khi hoàn tất xử lý.
