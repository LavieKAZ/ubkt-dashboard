# Phiếu 18 — Làm gọn Tổng quan

## Đã làm

- Tạo nhánh ui/dashboard-gon từ origin/ui/giao-dien-moi tại d715935, đã có Phiếu 17.
- Bỏ khối Công cụ quản trị, liên kết Lịch công việc, Cảnh báo thông minh, Xuất JSON và Khôi phục dữ liệu gốc khỏi Tổng quan. Lịch công việc trước đây là liên kết ra ứng dụng khác. Bản gốc không có hộp thoại hoặc mã vẽ lịch tại đó.
- Chuyển Xuất CSV vào bảng Hiển thị của tab Nhiệm vụ. Giữ quyền admin/UBKT và dùng chung bộ lọc, thứ tự, phân trang với bảng. CSV xuất đúng các dòng của trang đang xem, giữ các cột xuất cũ và mã hóa UTF-8 để đọc tiếng Việt trong Excel.
- Chuyển Nhật ký thao tác vào menu avatar, chỉ admin và UBKT được mở. Giữ tải khi mở, từng đợt tối đa 50 dòng. Avatar truy cập được ở 390 px.
- Lịch xử lý hiển thị tối đa năm ngày khác nhau gần hiện tại, có mốc quá hạn nếu dữ liệu có. Các nhiệm vụ chung một ngày nằm chung một mốc. Nội dung giới hạn hai dòng. Bấm Xem nhiệm vụ để chuyển đến đúng trang bảng và mở chi tiết của nhiệm vụ. Bảng chưa có bộ lọc khớp toàn bộ phạm vi lịch nên Xem tất cả dựng thêm mốc tại chỗ. Thu gọn bỏ các mốc khỏi DOM.
- Xóa các đường vẽ Tổng quan cũ và CSS chỉ dùng cho chúng. Giữ cách tính số liệu, bảng màu, phông và các khối còn lại. Chuông thông báo và hộp thoại của chuông vẫn dùng cho tài khoản, yêu cầu duyệt và thông báo nhiệm vụ. Giữ hàm tải tệp dùng chung vì xuất bảng chấm công còn gọi. Giữ Xuất ảnh của Tiến độ theo đơn vị và Xuất JSON riêng của Bản đồ KTGS.
- Không chạy SQL, sửa dữ liệu trên Supabase, push hay merge. Không thay đổi các thư mục ngoài phạm vi.

## Kiểm tra

| app-core.js | Dung lượng tệp chưa nén trên ổ D |
| --- | ---: |
| Trước, app-core.20261208.js | 287.577 byte |
| Sau, app-core.20261209.js | 269.764 byte |
| Giảm | 17.813 byte, khoảng 6,2% |

Chrome Windows dùng 65 nhiệm vụ mẫu và nhật ký giả lập. Xác nhận năm mốc mặc định, tám mốc khi mở rộng, quay lại năm khi thu gọn và mở chi tiết đúng nhiệm vụ. CSV trang hai khớp 15 dòng đang nhìn thấy sau khi lọc còn 45 nhiệm vụ. Nhật ký đọc các khoảng 0–49 và 50–99 sau khi mở, chưa được yêu cầu khi vào Tổng quan. VPĐU không thấy CSV hoặc menu Nhật ký; admin và UBKT giữ quyền cũ.

Đã mở các tab Dashboard, ba trang nghiệp vụ, chuông thông báo, menu Xuất ảnh và khối tồn đọng. Không ghi nhận lỗi Console trong phiên dữ liệu mẫu. Chưa đối chiếu phiên admin hoặc dữ liệu thật.

[Ảnh Tổng quan 1.440 px](../giao-dien/dashboard-gon/tong-quan-1440.png) · [Ảnh Tổng quan 390 px](../giao-dien/dashboard-gon/tong-quan-390.png).

---

# Phiếu 17 — Hiệu ứng tương tác Dashboard

## Đã làm

- Tạo nhánh ui/hieu-ung từ origin/ui/giao-dien-moi tại 6d988e8 theo mục 0. Bản gốc gồm thanh Tìm, lọc thu gọn và chế độ toàn màn hình ở tab Nhiệm vụ.
- Bốn trang tải chung ui-motion.20261208.css và ui-motion.20261208.js. Thêm phản hồi rê chuột, nhấn và viền bàn phím cho nút, nâng nhẹ cho thẻ bấm được ở Tổng quan, tô dòng, thanh chỉ báo điều hướng và chuyển cảnh ngắn.
- Dùng khung xương của Tổng quan và Nhiệm vụ, thêm khung xương cho Kết luận khi đang đọc dữ liệu. Số trên thẻ Tổng quan đếm trong 600 ms ở lần hiển thị đầu trong mỗi lượt tải trang.
- Dùng lại các hàm thông báo. Toast hiện ở góc phải dưới trong 3 giây, dùng màu trạng thái theo loại. Modal có hiệu ứng mở và đóng. Chart.js hiện dần 400 ms. Hiệu ứng toàn màn hình bám theo lớp trạng thái hiện có. Các tệp task-workmode giữ nguyên.
- Tôn trọng tùy chọn giảm chuyển động cho CSS, Chart.js, cuộn theo lệnh và bộ đếm. Gỡ các hiệu ứng lặp cũ trong stylesheet đang dùng, giữ vệt sáng của khung xương.
- Đổi mã phiên bản của mọi JS/CSS đã sửa. Giữ nguyên bảng màu chung, phông, bố cục, phân quyền, header bảo mật và các thư mục ngoài phạm vi. Không chạy SQL, sửa dữ liệu Supabase, push hoặc merge.

## Chrome Windows và bảng 500 dòng

Chrome Headless trên Windows, viewport 1.440 × 1.000 px, ba lượt cho mỗi phiên bản. Mỗi lượt cuộn dọc cùng bảng dữ liệu mẫu 500 dòng trong khoảng 2 giây, quãng cuộn 49.926 px. Dùng Chrome Performance qua DevTools Protocol để đếm sự kiện DrawFrame và lấy nhịp requestAnimationFrame. Con trỏ nằm ngoài bảng khi đo, nên kết quả phản ánh việc cuộn liên tục. Máy chủ cục bộ chỉ mở giới hạn 500 dòng cho phép đo, còn mã ứng dụng giữ phân trang hiện có.

| Phiên bản | Lượt | DrawFrame | FPS qua requestAnimationFrame | p95 khoảng cách giữa khung |
| --- | ---: | ---: | ---: | ---: |
| 6d988e8 | 1 | 98 | 49,1 | 33,4 ms |
| 6d988e8 | 2 | 90 | 44,8 | 33,4 ms |
| 6d988e8 | 3 | 82 | 40,7 | 33,4 ms |
| Phiếu 17 | 1 | 94 | 46,1 | 33,4 ms |
| Phiếu 17 | 2 | 95 | 47,1 | 33,4 ms |
| Phiếu 17 | 3 | 96 | 47,6 | 33,4 ms |

FPS trung vị từ 44,8 lên 47,1 và p95 giữ 33,4 ms trong bộ đo cục bộ này. Tô nền dưới con trỏ dừng trong lúc cuộn và trở lại khi cuộn nghỉ. Nền dòng đang chọn lấy từ lớp trạng thái có sẵn của bảng Excel.

## Kiểm tra và ảnh

- Phiên admin mẫu kiểm tra Tổng quan, Nhiệm vụ, Kết luận, Tổ 1374, Tài khoản, Duyệt, Roadmap, Nghị quyết và ba trang nghiệp vụ. Không ghi nhận lỗi Console trong phiên kiểm tra.
- Khi giả lập prefers-reduced-motion: reduce, không còn hiệu ứng đang chạy trong bài kiểm tra chuyển trang, toast và modal. Chart.js dùng animation: false, cuộn theo lệnh dùng instant. Khi bật chuyển động, Chrome xác nhận thời lượng Chart.js là 400 ms.
- Kiểm tra chế độ toàn màn hình ở mức giao diện trong Chrome Headless. Chưa đối chiếu thao tác toàn màn hình cấp hệ điều hành hay phiên admin thật.

[Khung xương Tổng quan](../giao-dien/hieu-ung/01-khung-xuong-tong-quan.png) · [Nhiệm vụ](../giao-dien/hieu-ung/02-khung-xuong-nhiem-vu.png) · [Kết luận](../giao-dien/hieu-ung/03-khung-xuong-ket-luan.png) · [Rê nút](../giao-dien/hieu-ung/04-re-chuot-nut.png) · [Chuyển trang](../giao-dien/hieu-ung/05-chuyen-trang.png) · [Rê dòng bảng](../giao-dien/hieu-ung/06-re-chuot-dong-bang.png) · [Dòng đang chọn](../giao-dien/hieu-ung/07-dong-bang-dang-chon.png) · [Toast](../giao-dien/hieu-ung/08-toast.png).

---

# Phiếu 16 — Giao diện Dashboard

## Đã làm

- Tạo nhánh ui/giao-dien-moi từ origin/perf/tang-toc-dashboard tại 4c95067 theo mục 0, gồm commit thu nhỏ logo.
- Bỏ Dự án / Chương trình và Hồ sơ KTGS khỏi thanh bên, vùng nội dung, hộp thoại, thẻ chỉ số và luồng tải dữ liệu. Loại hai trang khỏi phân quyền. #projects, #dossiers, các biến thể #page- và lời gọi switchPage cũ chuyển về Tổng quan trước khi áp dụng quyền truy cập hiện hành.
- Giữ Epic, Sprint và trạng thái tùy chỉnh đã nằm trong bản ghi nhiệm vụ vì Roadmap và phương thức hiển thị nhiệm vụ vẫn dùng chúng. Bỏ trình chỉnh sửa dự án và nút bút trên Roadmap. Trường tên hồ sơ trong luồng Kết luận vẫn thuộc luồng nghiệp vụ Kết luận.
- Tự lưu Inter Variable 5.3.0 với ba bộ latin, latin-ext và vietnamese cùng giấy phép OFL. Cột Số văn bản dùng độ đậm 600 ở cả ô hiển thị và ô chỉnh sửa.
- Áp dụng bảng màu và phông chung cho Dashboard, Tổng hợp KTGS, Bản đồ KTGS và Báo cáo PTĐL. Dùng nền phẳng, cập nhật trạng thái biểu đồ và dòng phụ dưới logo. Đổi mã phiên bản của tài nguyên thay đổi, thêm cache cho woff2 và giữ các header bảo mật.
- Không chạy SQL, sửa dữ liệu Supabase, push hoặc merge. Không thay đổi các thư mục module báo cáo và Supabase.

## Kết quả kiểm tra

- Chrome Windows với dữ liệu mẫu cục bộ kiểm tra đăng nhập, mở đăng ký, Tổng quan, Nhiệm vụ, Roadmap, Tổ 1374, Kết luận, Tài khoản, Duyệt và ba trang nghiệp vụ. Không ghi nhận lỗi Console trong phiên kiểm tra. Dịch vụ xác thực và dữ liệu là giả lập, ngoài hệ thống thật.
- Kiểm tra với vai trò admin mẫu cho thấy hai trang cũ bị từ chối bởi phân quyền, liên kết cũ trở về Tổng quan và không phát sinh yêu cầu đọc ubkt_programs hoặc ubkt_dossiers.
- Chrome ở 1.440 px và 390 px dùng Inter SemiBold tự lưu cho chuỗi kiểm tra tiếng Việt. Kiểu tính toán của ô Số văn bản là 600. Ảnh phóng to gồm “số”, “về”, “Đảng”, “Thông báo” và “Kế hoạch”.
- Bốn màn hình có ảnh trước–sau ở hai độ rộng. Ảnh dùng dữ liệu mẫu hoặc biểu mẫu trống.

| Màn hình | Trước 1.440 | Sau 1.440 | Trước 390 | Sau 390 |
| --- | --- | --- | --- | --- |
| Đăng nhập | [Ảnh](../giao-dien/sau/truoc-dang-nhap-1440.png) | [Ảnh](../giao-dien/sau/sau-dang-nhap-1440.png) | [Ảnh](../giao-dien/sau/truoc-dang-nhap-390.png) | [Ảnh](../giao-dien/sau/sau-dang-nhap-390.png) |
| Tổng quan | [Ảnh](../giao-dien/sau/truoc-tong-quan-1440.png) | [Ảnh](../giao-dien/sau/sau-tong-quan-1440.png) | [Ảnh](../giao-dien/sau/truoc-tong-quan-390.png) | [Ảnh](../giao-dien/sau/sau-tong-quan-390.png) |
| Nhiệm vụ | [Ảnh](../giao-dien/sau/truoc-nhiem-vu-1440.png) | [Ảnh](../giao-dien/sau/sau-nhiem-vu-1440.png) | [Ảnh](../giao-dien/sau/truoc-nhiem-vu-390.png) | [Ảnh](../giao-dien/sau/sau-nhiem-vu-390.png) |
| Tổng hợp KTGS | [Ảnh](../giao-dien/sau/truoc-tong-hop-ktgs-1440.png) | [Ảnh](../giao-dien/sau/sau-tong-hop-ktgs-1440.png) | [Ảnh](../giao-dien/sau/truoc-tong-hop-ktgs-390.png) | [Ảnh](../giao-dien/sau/sau-tong-hop-ktgs-390.png) |

[Ảnh phóng to cột Số văn bản](../giao-dien/sau/sau-so-van-ban-phong-to-1440.png).

## Chỗ chưa kiểm tra trên hệ thống thật

- Chưa có phiên admin thật để đối chiếu giao diện với dữ liệu thực tế và xác minh Vercel trả header cache như cấu hình. Trong phiên Chrome cục bộ, các yêu cầu đến Supabase thật và lớp nền bản đồ bên ngoài được chặn.
- Bảng Nhiệm vụ tiếp tục cuộn ngang trong khung ở 390 px. Trang không tràn ngang trong phiên mẫu.

[Tham khảo cách phối xanh và trắng trên Color Hunt](https://colorhunt.co/palettes/blue-white). [Nguồn Inter Variable và giấy phép](https://fontsource.org/fonts/inter/about).

---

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
