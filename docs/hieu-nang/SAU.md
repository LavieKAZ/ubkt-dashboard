# Đo sau tối ưu Dashboard

Bản sửa trên nhánh perf/tang-toc-dashboard.

Chrome headless, 1.440 × 1.000, CPU chậm 4 lần, cấu hình mô phỏng Fast 4G với 60 ms, tải xuống 1,5 Mb/s, tải lên 0,75 Mb/s. Máy chủ cục bộ nén gzip văn bản và mô phỏng header cache của từng phiên bản. Xóa cache trước lượt đầu, mở lại cùng URL cho lượt hai. Byte tải là transferSize của Chrome, gồm phần truyền HTTP. DOMContentLoaded là mốc kỹ thuật của màn hình đăng nhập. Chưa đo thời điểm Dashboard dùng được. Không phát sinh request phông riêng.

## Đăng nhập chưa xác thực

Lượt đầu tải 591227 byte, FCP 1748 ms. Lượt sau tải 29411 byte, FCP 444 ms.

| Tệp | Byte trước nén | Byte tải lần đầu | Byte tải lại |
| --- | ---: | ---: | ---: |
| assets/antd-command-center.20260728pm5.css | 53116 | 10326 | 0 |
| assets/app-core.20261204.css | 51988 | 11521 | 0 |
| assets/app-core.20261204.js | 329476 | 78760 | 0 |
| assets/auth-experience.20261005auth1.css | 14957 | 4483 | 0 |
| assets/auth-experience.20261007perf1.js | 47256 | 12781 | 0 |
| assets/auth-register.20261006rg2.css | 8963 | 3347 | 0 |
| assets/auth-register.20261006rg2.js | 1899 | 1117 | 0 |
| assets/dashboard-overview.20261007perf1.css | 23371 | 5838 | 0 |
| assets/dashboard-overview.20261007perf1.js | 35894 | 11669 | 0 |
| assets/project-manager-v3.20260806save1.css | 107392 | 18410 | 0 |
| assets/resolution-tracker.20261001.css | 5581 | 1954 | 0 |
| assets/resolution-tracker.20261001.js | 8747 | 3391 | 0 |
| assets/tailwind-compiled.20260725.css | 14667 | 3991 | 0 |
| assets/task-approvals.20261005tap1.css | 14687 | 4275 | 0 |
| assets/task-approvals.20261005tap1.js | 23590 | 7416 | 0 |
| assets/task-grid-final.20261007perf1.css | 62125 | 13065 | 0 |
| assets/task-grid-final.20261007perf1.js | 102417 | 28086 | 0 |
| assets/ubkt-logo.20261204.png | 284869 | 285169 | 0 |
| assets/vendor/supabase.2.117.2.js | 217955 | 55917 | 0 |
| config.js?v=20260806save1 | 7811 | 2918 | 2918 |
| favicon.ico | 0 | 300 | 0 |
| index.html | 119465 | 26493 | 26493 |

## Chrome CSS Coverage

Tỷ lệ byte CSS được Chrome đánh dấu đã dùng trên màn hình đăng nhập ở 1.440 px, sau khi hợp nhất các đoạn quy tắc trùng. Kết quả chỉ phản ánh phiên chưa xác thực.

| Nguồn CSS | Byte dùng | Tổng byte | Tỷ lệ |
| --- | ---: | ---: | ---: |
| assets/antd-command-center.20260728pm5.css | 1213 | 53116 | 2.3% |
| assets/app-core.20261204.css | 1851 | 51988 | 3.6% |
| assets/auth-experience.20261005auth1.css | 5353 | 14957 | 35.8% |
| assets/auth-register.20261006rg2.css | 616 | 8963 | 6.9% |
| assets/dashboard-overview.20261007perf1.css | 26 | 23371 | 0.1% |
| assets/project-manager-v3.20260806save1.css | 3043 | 107392 | 2.8% |
| assets/resolution-tracker.20261001.css | 0 | 5581 | 0.0% |
| assets/tailwind-compiled.20260725.css | 2447 | 14667 | 16.7% |
| assets/task-approvals.20261005tap1.css | 418 | 14687 | 2.8% |
| assets/task-grid-final.20261007perf1.css | 85 | 62125 | 0.1% |

## So sánh trước và sau

| Chỉ số đăng nhập | Trước | Sau |
| --- | ---: | ---: |
| Byte tải lần đầu | 660041 | 591227 |
| FCP lần đầu (ms) | 6460 | 1748 |
| DOMContentLoaded lần đầu (ms) | 7526 | 3182 |
| Byte tải lại | 532796 | 29411 |
| FCP lượt tải lại (ms) | 1288 | 444 |
| DOMContentLoaded lượt tải lại (ms) | 3101 | 1162 |

Cache cục bộ đưa lượt tải lại màn hình đăng nhập xuống dưới 100 KB. Chưa xác nhận ngưỡng này với phiên admin.

fetchCollection nhận cột data. Hộp nhật ký nhận id và data và tải tối đa 50 hàng mỗi lượt. Báo cáo PTĐL chỉ lấy các cột của kỳ và màn hình tra cứu mã xác minh đang sử dụng.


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
| Bản đồ KTGS | user_profiles, ubkt_opinions | Xác thực và cột data, lọc data.module = ktgs-map trên máy chủ |
| Báo cáo PTĐL | user_profiles, ubkt_base_orgs, ubkt_ktgs_report_periods, ubkt_ptdl_monthly | Xác thực, danh mục, kỳ đang mở hoặc một báo cáo theo mã xác nhận |
