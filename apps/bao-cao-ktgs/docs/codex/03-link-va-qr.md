# Phiếu 03 – Trang in link vào nhanh và mã QR

**Mục tiêu:** chi bộ khu phố không phải đăng ký, không phải nhớ mật khẩu: quét mã QR hoặc bấm link là vào nhập.

**Đã có:** đường dẫn `<địa chỉ trang>/?k=<tai_khoan>.<mat_khau>` tự đăng nhập (`readQuickKey` trong `web/src/lib.ts`).

**Làm:** viết `scripts/gen_links.py` đọc `private/tai_khoan.csv` và địa chỉ trang (tham số dòng lệnh), sinh:
- `private/link_don_vi.xlsx`: STT, Đơn vị, Cấp trên, Tên đăng nhập, Mật khẩu, Link vào nhanh.
- `private/phieu_qr.html`: mỗi đơn vị một ô in được (khổ A4, 6 ô/trang): tên đơn vị, mã QR của link, tên đăng nhập, mật khẩu, dòng "Không chia sẻ mã này ra ngoài đơn vị".
Dùng thư viện Python `qrcode`, `openpyxl`. Mọi tệp sinh ra nằm trong `private/` (đã chặn git).

**Không được:** đưa link, mật khẩu vào mã nguồn `web/`, vào git, hay vào bất kỳ tệp ngoài `private/`.

**Nghiệm thu:** chạy với địa chỉ thử `https://vi-du.vercel.app`, mở `phieu_qr.html` thấy 115 ô; quét thử một mã ra đúng link. Ghi `KET_QUA.md`.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md rồi thực hiện đúng phiếu docs/codex/03-link-va-qr.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
