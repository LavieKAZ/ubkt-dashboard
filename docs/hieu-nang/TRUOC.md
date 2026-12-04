# Đo trước tối ưu Dashboard

Bản gốc fd8d421 được phục vụ từ các tệp Git của commit gốc.

Chrome headless, 1.440 × 1.000, CPU chậm 4 lần, cấu hình mô phỏng Fast 4G với 60 ms, tải xuống 1,5 Mb/s, tải lên 0,75 Mb/s. Máy chủ cục bộ nén gzip văn bản và mô phỏng header cache của từng phiên bản. Xóa cache trước lượt đầu, mở lại cùng URL cho lượt hai. Byte tải là transferSize của Chrome, gồm phần truyền HTTP. DOMContentLoaded là mốc kỹ thuật của màn hình đăng nhập. Chưa đo thời điểm Dashboard dùng được. Không phát sinh request phông riêng.

## Đăng nhập chưa xác thực

Lượt đầu tải 660041 byte, FCP 6460 ms. Lượt sau tải 532796 byte, FCP 1288 ms.

| Tệp | Byte trước nén | Byte tải lần đầu | Byte tải lại |
| --- | ---: | ---: | ---: |
| assets/antd-command-center.css?v=20260728pm5 | 52028 | 10267 | 10267 |
| assets/auth-experience.css?v=20261005auth1 | 14751 | 4468 | 4468 |
| assets/auth-experience.js?v=20261007perf1 | 46154 | 12710 | 12710 |
| assets/auth-register.css?v=20261006rg2 | 8784 | 3329 | 3329 |
| assets/auth-register.js?v=20261006rg2 | 1848 | 1110 | 1110 |
| assets/dashboard-overview.css?v=20261007perf1 | 23102 | 5827 | 5827 |
| assets/dashboard-overview.js?v=20261007perf1 | 35345 | 11642 | 11642 |
| assets/project-manager-v3.css?v=20260806save1 | 105011 | 18263 | 18263 |
| assets/resolution-tracker.css?v=20261001 | 5530 | 1949 | 1949 |
| assets/resolution-tracker.js?v=20261001 | 8635 | 3384 | 3384 |
| assets/tailwind-compiled.css?v=20260725 | 14667 | 3991 | 3991 |
| assets/task-approvals.css?v=20261005tap1 | 14505 | 4263 | 4263 |
| assets/task-approvals.js?v=20261005tap1 | 23261 | 7401 | 7401 |
| assets/task-grid-final.css?v=20261007perf1 | 61715 | 13043 | 13043 |
| assets/task-grid-final.js?v=20261007perf1 | 101058 | 28016 | 28016 |
| assets/ubkt-logo.png | 284869 | 285169 | 285169 |
| assets/vendor/chart.umd.4.5.1.min.js | 208522 | 71036 | 0 |
| assets/vendor/supabase.2.117.2.js | 217945 | 55909 | 0 |
| config.js?v=20260806save1 | 7760 | 2912 | 2912 |
| favicon.ico | 0 | 300 | 0 |
| index.html | 498182 | 115052 | 115052 |

## Chrome CSS Coverage

Tỷ lệ byte CSS được Chrome đánh dấu đã dùng trên màn hình đăng nhập ở 1.440 px, sau khi hợp nhất các đoạn quy tắc trùng. Kết quả chỉ phản ánh phiên chưa xác thực.

| Nguồn CSS | Byte dùng | Tổng byte | Tỷ lệ |
| --- | ---: | ---: | ---: |
| assets/antd-command-center.css?v=20260728pm5 | 1178 | 52028 | 2.3% |
| assets/auth-experience.css?v=20261005auth1 | 5306 | 14751 | 36.0% |
| assets/auth-register.css?v=20261006rg2 | 597 | 8784 | 6.8% |
| assets/dashboard-overview.css?v=20261007perf1 | 26 | 23102 | 0.1% |
| assets/project-manager-v3.css?v=20260806save1 | 2950 | 105011 | 2.8% |
| assets/resolution-tracker.css?v=20261001 | 0 | 5530 | 0.0% |
| assets/tailwind-compiled.css?v=20260725 | 2447 | 14667 | 16.7% |
| assets/task-approvals.css?v=20261005tap1 | 412 | 14505 | 2.8% |
| assets/task-grid-final.css?v=20261007perf1 | 85 | 61715 | 0.1% |
| index.html | 1851 | 51988 | 3.6% |


## Supabase và các trang nội bộ

Chưa đo được thời điểm Dashboard dùng được, số dòng, dung lượng và thời gian từng yêu cầu Supabase vì không có phiên admin. Supabase bị chặn trong phiên Chrome công khai. Các luồng dưới đây được đối chiếu từ mã nguồn.

| Luồng | Bảng hoặc API | Phạm vi đọc |
| --- | --- | --- |
| Tổng quan, Nhiệm vụ | ubkt_tasks | Dữ liệu nhiệm vụ dùng bởi bộ lọc, tổng hợp và các trang liên quan |
| Khởi tạo quản trị, Duyệt cập nhật, Tài khoản | task_update_requests, RPC admin_list_user_accounts; dự phòng user_profiles | Yêu cầu cập nhật và thông tin hiển thị tài khoản, với danh sách cột tường minh trong truy vấn bảng |
| Dự án / Chương trình, Tổ 1374, Kết luận, Hồ sơ | ubkt_programs, ubkt_opinions, ubkt_conclusions, ubkt_dossiers | Các phân hệ dùng chung bộ nạp nền |
| Kỳ báo cáo và cơ sở | ubkt_periods, ubkt_base_orgs, ubkt_base_reports | Các tập dữ liệu phục vụ tra cứu và tổng hợp nghiệp vụ |
| Theo dõi Nghị quyết | GET /api/resolutions khi mở trang | Chưa ghi nhận yêu cầu thực tế |
| Nhật ký thao tác | ubkt_audit_logs | Chỉ ở hộp nhật ký, không nằm trong bộ nạp trang chủ |
| Tổng hợp KTGS | user_profiles, ubkt_base_orgs, ubkt_ptdl_monthly | Xác thực, danh mục cơ sở và báo cáo lọc theo năm |
| Bản đồ KTGS | user_profiles, ubkt_opinions | Xác thực, id/data/updated_at, lọc ktgs-map trong trình duyệt |
| Báo cáo PTĐL | user_profiles, ubkt_base_orgs, ubkt_ktgs_report_periods, ubkt_ptdl_monthly | Xác thực, danh mục, kỳ đang mở hoặc một báo cáo theo mã xác nhận |
