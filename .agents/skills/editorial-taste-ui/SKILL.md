---
name: editorial-taste-ui
description: Hệ chuẩn thiết kế giao diện React Native cho dự án SmartHome IoT, tổng hợp từ Medium, Substack và tinh hoa Leonxlnx/taste-skill (system.md, cards.md, palettes.json). BẮT BUỘC đọc và áp dụng trước khi xây dựng hoặc chỉnh sửa bất kỳ màn hình nào ở các Phase 1, 2, 3, 4 của Lab 3 (mobile/).
---

# Editorial Taste UI — Chuẩn Thiết kế Giao diện SmartHome IoT

> **Triết lý gốc:** Chống giao diện "AI dark neon / khung hộp chằng chịt". Lấy độ thoáng, nhịp đọc rõ ràng của **Medium** & **Substack** kết hợp kỷ luật hệ thống của **taste-skill** (`90–95%` nền trung tính, một màu mực Ink duy nhất, đường kẻ hairline `1px`, màu nhấn tiết chế).

---

## 1. Bảng màu Bắt buộc (`src/core/theme/tokens.ts`)

| Vai trò | Token | Giá trị | Quy tắc sử dụng |
| :--- | :--- | :---: | :--- |
| **Nền chính (Paper)** | `colors.bg` | `#FAF9F6` | Giấy trắng ấm toàn màn hình, dịu mắt khi xem lâu. |
| **Bề mặt thẻ (Card)** | `colors.surface` | `#FFFFFF` | Trắng tinh khiết nâng nhẹ 1 bậc khỏi nền `#FAF9F6`; ưu tiên **cardless + hairline** khi liệt kê danh sách dài. |
| **Bề mặt phụ / Input** | `colors.surfaceElevated` | `#F3F2EE` | Chỉ dùng cho ô nhập liệu, chip chưa chọn hoặc khung hình minh họa. |
| **Đường kẻ Hairline** | `colors.border` | `#E6E4DD` | Đường phân chia `1px` sắc nét, tuyệt đối không dùng đổ bóng (shadow) mờ nặng nề. |
| **Chữ chính (Ink)** | `colors.textPrimary` | `#191919` | Mực đen biên tập (không dùng `#000000`), độ tương phản > 15:1. |
| **Chữ phụ (Meta)** | `colors.textSecondary` | `#6B6B6B` | Ngày giờ, nhãn đơn vị, mô tả phụ; cỡ chữ tối thiểu `12px`. |
| **Chữ mờ (Hint)** | `colors.textMuted` | `#8E8E8A` | Placeholder, chú thích phụ. |
| **Nhấn chính (Action)** | `colors.inkAction` | `#191919` | Nút hành động chính (`Đăng nhập`, `Lưu`), gạch chân/tab active (kiểu Medium). |
| **Nhấn nổi (Accent)** | `colors.accent` | `#FF6719` | **Cam Substack** dùng cực kỳ tiết chế (`< 5%` màn hình): điểm nhấn CTA phụ, cảnh báo nhẹ hoặc chi tiết nổi bật. |
| **Online / An toàn** | `colors.success` | `#1A8917` | **Xanh lá Medium**: chỉ chấm/chữ xác nhận `CONNECTED` / `ONLINE` / trạng thái đạt chuẩn (không tô xanh tràn lan mọi dòng). |
| **Cảnh báo (Warning)** | `colors.warning` | `#D97706` | Dùng khi tiệm cận ngưỡng (`Đất < 30%`, `Nhiệt độ > 38°C`, `Vật gần < 50cm`). |
| **Nguy hiểm (Critical)** | `colors.danger` | `#C81E1E` | Dùng cho xâm nhập cửa, `Gas > 600 ppm`, `PM2.5 > 150`, `UPS < 3.3V`, nút Đăng xuất/Xóa. |

---

## 2. Nguyên tắc Bố cục & Typography (`taste-skill` + Medium/Substack)

1. **Tối đa 2 cấp lồng ghép (`Screen -> Section/Card -> Content`):** Không bao giờ nhét *card bên trong card* cho văn bản. Nhóm nhiều hàng bằng đường kẻ ngang `1px` (`borderBottomWidth: 1, borderBottomColor: colors.border`) thay vì vẽ khung riêng cho từng dòng.
2. **Sentence case everywhere:** Dùng chữ thường hoa chuẩn câu cho nhãn và nút (ví dụ: `"SmartHome IoT · Lab 3"` thay vì `"SMARTHOME IOT • LAB 3"` in hoa dồn chữ).
3. **Typography rõ thứ bậc & `tabular-nums`:**
   - Tiêu đề màn hình / Section lớn: `24–28px`, `fontWeight: '700'`, màu `#191919`, `letterSpacing: -0.4`.
   - Tiêu đề nhóm: `16–17px`, `fontWeight: '700'`.
   - Nội dung chính / Giá trị cảm biến: `14–16px` (`lineHeight: 22`) hoặc số lớn `26–30px` kèm `fontVariant: ['tabular-nums']` để số liệu nhảy không bị rung.
   - Không có chữ nào dưới `12px`.
4. **Khoảng thở rộng rãi (Whitespace Rhythm):** Padding trang tối thiểu `20px` (`spacing.lg`), khoảng cách giữa các section `20–24px`, padding bên trong card tối thiểu `16–20px`.
5. **Trạng thái bình thường giữ tinh giản — Chỉ tô màu khi bất thường:** Không rải hàng loạt chấm xanh hay badge sặc sỡ trên các chỉ số bình thường; chỉ đổi nền tint nhẹ (`dangerBg` / `warningBg`) khi vượt ngưỡng cảnh báo để mắt người dùng nhận diện sự cố ngay lập tức.

---

## 3. Checklist Kiểm tra UI trước khi Kết thúc Mỗi Phase (`mobile/`)
- [ ] Màn hình sử dụng token từ `@/core/theme/tokens`, không hard-code màu dark `#0B1120` hay neon `#38BDF8` cũ.
- [ ] Không có 2 thẻ viền lồng nhau (`card > card`) hoặc tiêu đề toàn chữ in hoa gắt.
- [ ] Kiểm tra hiển thị thực tế qua trình duyệt (`localhost:8081`) / Expo Go đảm bảo không lỗi Console, căn lề hai bên đồng đều và tương phản chữ rõ nét.
