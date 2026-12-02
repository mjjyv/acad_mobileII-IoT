# AGENTS.md — Hiến pháp Điều hành AI Agent (SmartHome IoT Monorepo)

> **Dự án:** Hệ thống Giám sát Môi trường & Kiểm soát An ninh SmartHome IoT (`acad_mobileII-IoT`)  
> **Chuẩn gốc:** [phieu-cham.md](./references/phieu-cham.md) (`Mobile React Native 60% – Server/Broker 20% – ESP32 20%`)  
> **Single Source of Truth:** [docs/00-INDEX.md](./docs/00-INDEX.md) | **Nhận thức lõi:** [.agents/memory/PROJECT_CORE.md](./.agents/memory/PROJECT_CORE.md)

---

## 1. Bắt buộc Đọc Khi Khởi tạo Phiên (Bootstrap Context)

Trước khi sửa mã hoặc tài liệu, hãy đọc:
1. [`.agents/memory/PROJECT_CORE.md`](./.agents/memory/PROJECT_CORE.md) — Kiến trúc bất biến, sơ đồ chân, topic MQTT, môi trường triển khai (**Hướng 1**).
2. [`docs/00-INDEX.md`](./docs/00-INDEX.md) & chương liên quan trong [`docs/`](./docs) — Tài liệu kỹ thuật **chính thức** của dự án.
3. **[`.agents/skills/editorial-taste-ui/SKILL.md`](./.agents/skills/editorial-taste-ui/SKILL.md)** *(Bắt buộc khi build UI `mobile/` ở tất cả các Phase 1, 2, 3, 4)* — Chuẩn giao diện **Editorial Taste UI** (Medium + Substack + `taste-skill`: nền giấy `#FAF9F6` / `#FFFFFF`, hairline `1px`, ink `#191919`, xanh `#1A8917` / cam `#FF6719` tiết chế, cấm lồng card và cấm chữ ALL-CAPS dày đặc).

---

## 2. Cổng Thẩm định & Format Prompt (Prompt Gatekeeper — BẮT BUỘC)

Mọi yêu cầu từ người dùng (đặc biệt khi không có cấu trúc hoặc có nguy cơ làm hỏng kiến trúc) phải đi qua bộ lọc này **TRƯỚC KHI** viết code (chi tiết quy trình xem skill [`prompt-architect`](./.agents/skills/prompt-architect/SKILL.md)):

1. **Format Prompt thành 5 trường chuẩn:** *(1) Mục tiêu gốc, (2) Đặc tả chuẩn hóa, (3) Phân hệ chịu tác động, (4) Ràng buộc bất biến, (5) Tiêu chí nghiệm thu*.
2. **Kiểm tra Xung đột & Chống Suy giảm Chất lượng (Anti-Regression Gate):**
   - **Hạ tầng Hướng 1:** Broker là **EMQX Cloud Serverless v5** (`MQTTS :8883` cho ESP32/Backend, `WSS :8084` cho React Native; không còn dùng HiveMQ Cloud Serverless do đã ngừng cấp mới). **CẤM** hướng dẫn deploy Mosquitto raw TCP `:1883` lên Render Free (bị chặn raw TCP & spin-down 15 phút). Render chỉ chạy HTTP REST API + BullMQ Worker; DB dùng Neon/Supabase (`?sslmode=require`), Redis dùng Upstash (`rediss://`).
   - **Phần cứng ESP32:** Biến trở Analog **BẮT BUỘC** dùng **ADC1** (`GPIO 32, 34, 35`) — **CẤM** dùng ADC2 khi bật Wi-Fi. OLED Wokwi dùng `board-ssd1306` (không dùng `wokwi-ssd1306` cũ). `TaskCloudSync` dùng `WiFiClientSecure` với stack $\ge 16384$ bytes và nới `esp_task_wdt` (`30s`, `idle_core_mask = 0`) tránh Watchdog reset khi Wokwi chạy TLS handshake. `ArduinoJson` dùng cú pháp v7 (`JsonDocument`).
   - **Rubric `phieu-cham.md`:** Giữ cố định **React Native (TypeScript)** (60%), **MQTT Broker + Auth/ACL/QoS/Retain** (20%), **ESP32 Wokwi** (20%). **KHÔNG** hạ cấp về thuần HTTP Polling hay đổi sang Flutter.
   - **Phạm vi & Tính khả thi:** Ưu tiên hoàn thiện nhóm chức năng khả thi cao (`85–95/100`: An ninh, Khí hậu/Năng lượng, Cảnh báo môi trường, Smart Scenes). Cảnh báo ngay nếu yêu cầu kéo tính năng gây phình phức tạp không cần thiết hoặc phá vỡ Clean Architecture + MVVM / `zod` validation / `xSensorMutex`.
3. **Ứng xử khi phát hiện mâu thuẫn:** Không thực thi mù quáng. Chỉ rõ **mâu thuẫn/rủi ro suy giảm chất lượng** và đề xuất **phương án tối ưu tương thích hệ thống hiện có** trước khi tiến hành.
4. **Lưu vết:** Ghi mọi prompt đã format và quyết định xử lý vào [`.agents/memory/PROMPT_TRACE.md`](./.agents/memory/PROMPT_TRACE.md).

---

## 3. Phân tầng Tri thức & Tự động Cất Tài liệu Tham khảo

Agent chịu trách nhiệm phân loại và đặt tệp đúng chỗ ngay khi tiếp nhận:

| Loại tài liệu | Thư mục đích | Quy tắc quản trị |
| :--- | :--- | :--- |
| **Tài liệu Kỹ thuật Chính thức** | `docs/` & `README.md` | **Tập trung ưu tiên đọc/trích dẫn tại đây.** Luôn đồng bộ 100% với mã nguồn (Code-Doc Parity). Nếu 1 chương vượt ~350 dòng hoặc phát sinh sub-module lớn, tách phân tầng vào `docs/architecture/`, `docs/api/`, `docs/runbooks/` và cập nhật `docs/00-INDEX.md`. |
| **Kho Tham khảo & Lịch sử** | `references/` | **Bảo toàn nguyên trạng các tệp gốc đã đóng băng** (`phieu-cham.md`, `WOKWI...SPEC.md`, `GUIDE.md`, `OVERVIEW.md`, `TECHNICAL.md`, `plan.md`, `UPDATE/`). Tài liệu tham khảo **mới** tự động cất vào `references/specs/<topic>.md` (đặc tả ngoài), `references/updates/<YYYY-MM-DD>-<slug>.md` (bản ghi/đề xuất), hoặc `references/templates/<name>/` (mẫu khởi tạo). |
| **Bộ nhớ & Lưu vết Agent** | `.agents/memory/` & `.agents/skills/` | Lưu nhận thức cốt lõi dài hạn (`PROJECT_CORE.md`), vết prompt (`PROMPT_TRACE.md`), hồi cứu hiệu quả từng phase kèm trích dẫn dòng (`PHASE_RETROSPECTIVE.md`). |

---

## 4. Xây dựng Nhận thức Cốt lõi Dài hạn & Hồi cứu Theo Phase

1. **Cập nhật song hành với Build Code:** Mỗi khi thay đổi kiến trúc, chân GPIO, Topic MQTT, API, hoặc cấu trúc thư mục ở `firmware/`, `server/`, `mobile/`, phải cập nhật đồng thời `docs/` và `.agents/memory/PROJECT_CORE.md` (không để nhận thức bị lệch pha).
2. **Hồi cứu cuối mỗi Phase (`PHASE_RETROSPECTIVE.md`):** Ghi rõ:
   - Luồng làm việc nào đem lại hiệu quả cao nhất ở phase đó.
   - **Trích dẫn chính xác** tài liệu và khoảng dòng đã khai thác thông tin hữu ích (ví dụ: `references/WOKWI...SPEC.md#L125`, `references/UPDATE/acad_mobileII-final-project-agent-guide-02.md#L298-L325`).
   - Vấn đề kỹ thuật khó đã gặp và giải pháp/nguyên nhân gốc đã giải quyết.

---

## 5. Quy chuẩn Đóng gói & Push GitHub Mỗi Lần Triển khai

Sau mỗi lần hoàn thành triển khai (tài liệu, cấu hình, hoặc mã nguồn), thực hiện tuần tự quy trình trong skill [`phase-release-git`](./.agents/skills/phase-release-git/SKILL.md):
1. Kiểm tra tính toàn vẹn (**Code-Doc Parity**, cú pháp JSON/TS/YAML, liên kết Markdown).
2. **Rà soát bảo mật (Secret Scan):** Tuyệt đối không commit `.env`, `pwfile`, `*.pem`, `google-services.json`, `FIREBASE_PRIVATE_KEY`, hay mật khẩu thật của HiveMQ/Neon/Upstash.
3. Cập nhật `.agents/memory/PROMPT_TRACE.md`, `PHASE_RETROSPECTIVE.md` và `PROJECT_CORE.md`.
4. Chạy `git status`, `git add` có chọn lọc, commit theo chuẩn Conventional Commits (`feat:`, `docs:`, `fix:`, `chore:`) và `git push origin main`.
