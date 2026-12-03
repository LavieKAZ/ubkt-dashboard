# Phiếu 01 – Kiểm tra dự án chạy được trên máy

**Mục tiêu:** xác nhận mã nguồn cài, kiểm kiểu, build và chạy chế độ demo được trên máy Windows của người dùng. Chưa sửa tính năng.

**Làm:**
1. Đọc `AGENTS.md`, `docs/SPEC.md`, skill `nghiep-vu-ktgs`.
2. Trong `web/`: `npm install`, `npm run typecheck`, `npm run build`.
3. Chạy demo: tạo `web/.env.local` với dòng `VITE_DEMO=1`, chạy `npm run dev`, mở trang, đăng nhập vai "Chi bộ Khu phố 1" và "UBKT".
4. Nếu lỗi cài đặt hoặc kiểu: sửa tối thiểu để chạy được, không đổi logic nghiệp vụ.
5. Nếu thư mục chưa là kho git: `git init`, commit đầu tiên "Khoi tao he thong tham dinh KTGS" (tôn trọng `.gitignore`).

**Không được:** sửa `supabase/*.sql`, đổi câu chữ nghiệp vụ, thêm thư viện mới.

**Nghiệm thu:** 3 lệnh ở bước 2 chạy không lỗi; demo mở được; ghi vào `docs/codex/KET_QUA.md`: phiên bản Node, lệnh đã chạy, lỗi gặp và cách sửa.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md rồi thực hiện đúng phiếu docs/codex/01-kiem-tra-du-an.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
