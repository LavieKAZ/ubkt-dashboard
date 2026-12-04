# Kết quả Phiếu 15

## Đã làm

- Tạo nhánh perf/tang-toc-dashboard từ origin/production-2026-10-03-1506 tại fd8d421 theo mục 0. Git không có thay đổi cục bộ để stash.
- Tách JavaScript và CSS từ trang chính, Tổng hợp KTGS, Bản đồ KTGS và Báo cáo PTĐL. Giữ vị trí tải theo thứ tự ban đầu vì các script dùng hàm và trạng thái của nhau.
- Dùng tên tệp có phiên bản cho JS, CSS và logo dashboard thay cho query string. Vercel chỉ cấp cache immutable một năm cho đường dẫn có phiên bản. Mỗi sửa đổi nội dung tài nguyên cần đổi mã trong tên và tham chiếu HTML. Trang index tiếp tục no-store, các header bảo mật giữ nguyên.
- Tải Chart.js khi cần vẽ biểu đồ. Lucide được Bản đồ KTGS dùng cho biểu tượng nên giữ lại. CSS được giữ nguyên nội dung và thứ tự.
- Giảm số cột đọc của bộ nạp collection và hai truy vấn Báo cáo PTĐL. Bản đồ chỉ đọc bản ghi có module ktgs-map từ máy chủ. Ba bộ nạp được nêu trong phiếu đã dùng danh sách cột tường minh trước khi sửa. Nhật ký chỉ đọc khi mở hộp và cuộn, tối đa 50 dòng mỗi yêu cầu và tối đa 250 dòng trong cửa sổ lịch sử.
- Đo Chrome trước và sau trên màn hình đăng nhập. Lập danh mục giao diện và lưu bốn ảnh công khai cục bộ. Phiên đo chặn Supabase. Không chạy SQL, sửa dữ liệu, push hoặc merge.

## Kết quả

- Kích thước index.html trong bản làm việc giảm từ khoảng 498 KB xuống khoảng 119 KB trước nén.
- Lượt mở lại màn hình đăng nhập từ 532.796 byte xuống 29.411 byte, giảm 94,5% theo phép đo HTTP cục bộ. Lượt mở đầu từ 660.041 byte xuống 591.227 byte.
- Node kiểm tra cú pháp các script mới. Đối chiếu nội dung CSS đã tách, tham chiếu tài nguyên theo phiên bản, header bảo mật và quy tắc bỏ qua ảnh.
- Chrome mở đăng nhập và đăng ký ở hai kích cỡ. Ba trang nghiệp vụ hiện màn hình yêu cầu đăng nhập. Phiên kiểm tra không ghi nhận lỗi JavaScript ở các đường dẫn đó.
- Chi tiết ở [TRUOC.md](../hieu-nang/TRUOC.md), [SAU.md](../hieu-nang/SAU.md) và [KIEM_KE.md](../giao-dien/KIEM_KE.md).

## Chỗ chưa chắc chắn

- Số đo thu trên Chrome cục bộ với gzip và mô phỏng cache theo cấu hình repo. Chưa xác nhận header hay thời gian trên bản chạy Vercel. Thời gian là số từ từng lượt đo, có thể dao động.
- Cần phiên admin để xác nhận hiệu ứng tải biểu đồ, các trang nhật ký, truy vấn Supabase, kích thước tải lại khi đã đăng nhập và các luồng thêm/sửa thử.
- Các collection phục vụ thống kê toàn tập vẫn đọc theo phạm vi như bản gốc. Việc đẩy bộ lọc theo đơn vị lên máy chủ cần kiểm chứng dữ liệu cũ và tên đơn vị chuẩn hóa để tránh bỏ sót bản ghi.

## Chưa làm được

- Chưa đo Dashboard sau đăng nhập, chưa thu lượt gọi Supabase theo trang, chưa thử thêm/sửa không lưu và chưa xác nhận Console trong phiên admin.
- Chưa chụp các trang nội bộ ở 1.440 px và 390 px, chưa xác nhận kiểu chữ, bảng biểu và lỗi hiển thị điện thoại trên các trang đó. Hiện không có phiên admin.
