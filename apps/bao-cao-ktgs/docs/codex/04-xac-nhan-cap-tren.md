# Phiếu 04 – Đảng ủy cấp trên xác nhận báo cáo chi bộ trực thuộc

**Mục tiêu:** 54 chi bộ thuộc 12 đảng bộ nộp thẳng; đảng ủy cấp trên trực tiếp xem và bấm "Đã xem, xác nhận" trước khi UBKT thẩm định.

**Làm:**
1. Tệp mới `supabase/06_xac_nhan_cap_tren.sql`: thêm cột `tdk_reports.cap_tren_xac_nhan boolean default false`, `cap_tren_ghi_chu text`, `cap_tren_ngay timestamptz`; hàm `tdk_cap_tren_xac_nhan(p_report uuid, p_ghi_chu text)` `security invoker`, chỉ cho đơn vị là `cap_tren` của đơn vị nộp, chỉ khi báo cáo `da_nop`. Sửa trigger `tdk_guard_status` nếu cần để không chặn việc ghi 3 cột này. Cấp quyền `execute` cho `authenticated`.
2. Giao diện: ở danh sách "Báo cáo của các chi bộ trực thuộc" thêm cột "Xác nhận"; trong màn hình xem báo cáo chi bộ có ô ghi chú và nút xác nhận. Màn hình UBKT hiện cột "Cấp trên xác nhận".
3. Bản demo (`web/src/demo.ts`): thêm xử lý hàm mới.
4. Ca kiểm thử trong `supabase/tests/`.

**Không được:** cho cấp trên sửa số liệu của chi bộ; đổi trạng thái báo cáo.

**Nghiệm thu:** chạy SQL trên PGlite hoặc Supabase thử không lỗi; kiểm thử quy tắc cũ vẫn đạt; demo vai "Đảng bộ THPT Ngô Quyền" xác nhận được báo cáo chi bộ con. Ghi `KET_QUA.md`.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md và skill them-quy-tac, rồi thực hiện đúng phiếu docs/codex/04-xac-nhan-cap-tren.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
