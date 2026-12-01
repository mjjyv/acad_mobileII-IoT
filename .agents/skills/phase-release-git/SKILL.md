---
name: phase-release-git
description: >-
  Quy trình đóng gói cuối mỗi lần triển khai hoặc kết thúc Phase: kiểm tra Code-Doc Parity,
  rà soát bảo mật không lộ secret, cập nhật bộ nhớ Agent (.agents/memory/),
  và commit + push lên GitHub origin/main.
---

# Skill: Phase Release & GitHub Push Protocol

## 1. Khi nào kích hoạt
- Cuối mỗi lượt triển khai mã nguồn, cấu hình hạ tầng, hoặc cập nhật hệ thống tài liệu kỹ thuật.

## 2. Checklist Bắt buộc Trước Khi Push

1. **Kiểm tra Đồng bộ Tài liệu & Mã nguồn (Code-Doc Parity):**
   - Đảm bảo `docs/` và `.agents/memory/PROJECT_CORE.md` phản ánh đúng thực trạng code vừa tạo/sửa.
   - Đảm bảo liên kết Markdown nội bộ không bị đứt gãy và cú pháp JSON/YAML/TypeScript/Arduino hợp lệ.
2. **Cập nhật Nhật ký Agent:**
   - Thêm/cập nhật bản ghi vào `.agents/memory/PROMPT_TRACE.md`.
   - Thêm bài học hiệu quả, tệp + số dòng đã tham khảo và vấn đề khó đã giải quyết vào `.agents/memory/PHASE_RETROSPECTIVE.md`.
3. **Rà soát Bảo mật (Zero-Secret Check):**
   - Chạy `git status` và `git diff --cached` kiểm tra kỹ **KHÔNG** có `.env`, `pwfile`, `*.pem`, `*.p8`, `google-services.json`, mật khẩu HiveMQ/Neon/Upstash thật hay `FIREBASE_PRIVATE_KEY` thật chuẩn bị được stage.
4. **Commit & Push GitHub:**
   - Stage các tệp hợp lệ: `git add ...`
   - Commit theo chuẩn Conventional Commits: `feat(scope): ...`, `docs(scope): ...`, `fix(scope): ...`, `chore(scope): ...`
   - Kiểm tra kết nối và đẩy lên remote: `git push origin main`
   - Nếu `git push` gặp lỗi mạng hoặc quyền truy cập, báo rõ nguyên nhân cho người dùng và dừng lại (không cố vượt rào bảo mật).
