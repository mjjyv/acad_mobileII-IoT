# Tài liệu Tham khảo Giao diện: Medium, Substack & `taste-skill`

- **Ngày khảo sát:** 2026-12-02
- **Nguồn tham khảo thực tế:**
  1. `https://medium.com/tag/technology` & `https://medium.com/search?q=design` (khảo sát trực tiếp qua trình duyệt).
  2. `https://substack.com/` — ảnh chụp tham chiếu lưu tại [substack-feed-reference.png](./substack-feed-reference.png).
  3. Bộ quy chuẩn `Leonxlnx/taste-skill` (`references/system.md`, `references/cards.md`, `library/palettes.json`).

---

## Tổng hợp Tinh hoa Chuyển hóa sang SmartHome Mobile App

| Yếu tố | Đặc trưng từ Medium | Đặc trưng từ Substack | Áp dụng vào SmartHome IoT (`mobile/`) |
| :--- | :--- | :--- | :--- |
| **Nền & Bề mặt** | Trắng giấy `#FFFFFF`, bố cục cardless chia bằng đường kẻ mảnh `1px` `#F2F2F2`. | Trắng `#FFFFFF` + ảnh media bo góc mềm `12–16px`, sidebar viền mảnh `#EBEBEB`. | Nền giấy ấm `#FAF9F6` kết hợp bề mặt `#FFFFFF` phẳng, đường kẻ hairline `1px` `#E6E4DD`, bỏ hoàn toàn viền dày `#334155` & shadow mờ. |
| **Màu sắc & Nhấn** | Đen mực `#242424`, xám `#6B6B6B`, xanh lá `#1A8917` tiết chế cho trạng thái sống. | Đen `#1A1A1A`, cam `#FF6719` làm điểm nhấn nổi bật duy nhất trên nút/link chính. | 92% trung tính + chữ đen `#191919` + xanh `#1A8917` cho `CONNECTED`/`ONLINE` + cam `#FF6719` tiết chế cho nút/trạng thái nhấn, đỏ `#C81E1E` cho cảnh báo khẩn. |
| **Typography & Nhịp thở** | Tiêu đề đậm rõ bậc (`22–28px`), khoảng cách bài `24px`, phân tách nhóm rành mạch. | Feed dễ quét nhanh theo lề thẳng hàng, khoảng cách dòng thoáng `1.45x`. | Tiêu đề Sentence case thanh lịch, khoảng thở `20px`, số liệu cảm biến dùng `tabular-nums`, không chữ `< 12px`. |
| **Skill triển khai** | — | — | Đóng gói tại [editorial-taste-ui/SKILL.md](../../.agents/skills/editorial-taste-ui/SKILL.md) (đã lọc bỏ hoàn toàn các script/URL không an toàn). |
