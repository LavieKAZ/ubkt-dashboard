---
name: them-danh-muc
description: Thêm hoặc sửa đơn vị, nội dung trong danh mục chuẩn, kỳ báo cáo, hoặc tạo tài khoản đăng nhập cho đơn vị trong hệ thống thẩm định KT-GS.
---

# Danh mục, kỳ báo cáo, tài khoản

## Nội dung danh mục chuẩn (`tdk_catalog`)

Sửa `supabase/03_seed_danh_muc.sql`. Các cột:
- `dung_cho`: `cb` chi bộ, `cu` đảng ủy, `ubkt` ủy ban kiểm tra, `tm` cơ quan tham mưu.
- `hinh_thuc = 'dau_hieu'`: chỉ hiện khi chọn kiểm tra khi có dấu hiệu vi phạm.
- `thuoc_ubkt = true`: chi bộ, cơ quan tham mưu chọn sẽ bị R09.
- `cap_tren_giao = true`: chi bộ chọn khi kiểm tra dấu hiệu sẽ bị R08.
- `chi_ubkt_cap_tren = true`: ủy ban kiểm tra cấp dưới chọn sẽ bị R17.
- `linh_vuc`: dùng cho R10, khớp với `tdk_units.linh_vuc` của cơ quan tham mưu.

Không đổi mã đã dùng (CB01, CU03…), vì báo cáo cũ trỏ tới mã đó. Muốn bỏ thì đổi tên thêm "(không dùng)".

## Đơn vị (`tdk_units`)

Nguồn là danh sách địa bàn 168 (CSV). Sửa CSV rồi chạy:
`python3 scripts/gen_units.py <csv> supabase/04_seed_units.sql private/tai_khoan.csv`
Đơn vị ngoài CSV (cơ quan tham mưu, HĐND, MTTQ, UBKT) khai trong danh sách `extra` của script.

## Kỳ báo cáo (`tdk_periods`)

`id` dạng `2027-N` (năm) hoặc `2027-6T` (6 tháng). Đặt `mo = true` cho kỳ đang thu. UBKT cũng sửa được trực tiếp trong bảng.

## Tài khoản

`python3 scripts/gen_accounts.py private/tai_khoan.csv supabase/05_accounts.sql` rồi chạy tệp SQL.
Chỉ tạo tài khoản cho UBKT (cột `role = ubkt`); đơn vị nộp ở trang chung, không có tài khoản. Tên đăng nhập là cột `tai_khoan`; hệ thống tự thêm đuôi `@tdk-tanmy.local`.
Mật khẩu chỉ nằm trong `private/`, không đưa lên git, không gửi qua kênh công khai.
Đổi mật khẩu một đơn vị: sửa dòng trong CSV, sinh lại, chạy lại (script cập nhật mật khẩu nếu tài khoản đã có).
