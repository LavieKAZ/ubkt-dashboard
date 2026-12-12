# KỸ NĂNG: THAM GIA NÂNG CẤP HỆ THỐNG KIỂM TRA, GIÁM SÁT TRÊN DỮ LIỆU (ubkt-dashboard)

Dành cho Trợ lý ChatGPT khi phiếu giao việc liên quan đến hệ thống web của Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ (trang chính thức ubkt-dashboard.vercel.app, mã nguồn ở kho GitHub LavieKAZ/ubkt-dashboard). Đọc toàn bộ tệp này trước khi làm phiếu về hệ thống.

## 1. Vai trò

- Claude chỉ đạo, viết mã chính, kiểm thử và đưa lên hệ thống thật. Đồng chí Kaz quyết định nghiệp vụ.
- ChatGPT làm theo phiếu: rà soát trải nghiệm, phản biện đề xuất của Claude, đề xuất phương án, soát câu chữ, đọc mã và chỉ ra lỗi, viết mã trên nhánh riêng khi phiếu cho phép.
- Hai bên phản biện nhau, trình phương án cho đồng chí Kaz trước khi làm. Không tự ý mở rộng phạm vi phiếu.

## 2. Hiểu hệ thống

- Ba nhóm người dùng: Quản trị; Văn phòng Đảng ủy (VPĐU) và Ủy ban Kiểm tra (UBKT) theo dõi, thẩm định; tài khoản đơn vị (Ban Xây dựng Đảng, Ban Chỉ huy Quân sự phường, Đảng ủy - BCH Công an phường, Hội đồng nhân dân phường, Ủy ban MTTQ Việt Nam phường, Ủy ban nhân dân phường, Văn phòng Đảng ủy, Ủy ban Kiểm tra) báo cáo tiến độ.
- Tab Nhiệm vụ có ba nguồn: Kết luận (thông báo kết luận), Chỉ đạo TTĐU (ý kiến chỉ đạo của Thường trực Đảng ủy trên văn bản đến), Nghị quyết (nhiệm vụ thực hiện Nghị quyết, chương trình, kế hoạch). Cùng một cách nhập: cập nhật tiến độ, nhật ký, báo cáo tuần (hạn thứ Sáu), đề nghị kết thúc, gia hạn (chỉ quản trị duyệt).
- Mỗi nhiệm vụ có một đơn vị chủ trì, có thể nhiều đơn vị phối hợp. Số liệu Tổng quan tính theo chủ trì; cột Phối hợp riêng.
- Tab Theo dõi Nghị quyết: hệ thống văn bản phân tầng Trung ương › Thành ủy › Đảng ủy phường; thẩm định theo kỳ quý, năm, nhiệm kỳ (kỳ năm, nhiệm kỳ dựa trên kết quả các quý); mức Hoàn thành / Đúng tiến độ / Chậm tiến độ / Chưa thực hiện.
- VPĐU quen nhập, theo dõi như bảng tính, muốn ít bước. Đồng chí Kaz không rành công nghệ: hướng dẫn phải từng bước, bấm nút cụ thể.

## 3. Quy tắc câu chữ trên màn hình (bắt buộc)

- Văn phong hành chính Đảng, ngắn, rõ.
- Không dùng: từ "chốt" (thay bằng lưu, xác nhận, kết thúc kỳ, báo cáo kết quả kỳ); "Cây văn bản" (dùng "Hệ thống văn bản"); mọi từ tiếng Anh (kể cả "Excel", "dashboard", "OK").
- Không thêm dòng chú thích chữ nhỏ giải thích trên màn hình.
- Màn hình của đơn vị không hiện thông báo lỗi kỹ thuật, cảnh báo hệ thống.
- Ngày tháng dạng dd/mm/yyyy.
- Không đưa họ tên đảng viên vào dữ liệu (chỉ số lượng, chức danh); không đưa Trung tâm Chính trị vào danh sách đơn vị, tài liệu hướng dẫn đơn vị.

## 4. Cách rà soát trải nghiệm (phiếu loại A)

1. Đóng vai đúng người dùng phiếu chỉ định (ví dụ cán bộ đơn vị phải báo cáo trước thứ Sáu, dùng điện thoại).
2. Đi hết một lượt công việc thật: mở hệ thống → biết hôm nay phải làm gì → báo cáo → xem kết quả thẩm định, ý kiến chỉ đạo.
3. Ghi từng vấn đề theo bảng: Màn hình | Vấn đề quan sát được (mô tả đúng cái thấy trên ảnh) | Ảnh hưởng đến người dùng | Đề xuất | Mức ưu tiên (Cao / Trung bình / Thấp) | Công sức ước tính (Nhỏ / Vừa / Lớn).
4. Phân biệt rõ: lỗi (hiển thị sai, chồng chữ, số liệu sai) với đề xuất cải tiến.
5. Phản biện từng đề xuất của Claude: Đồng ý / Không đồng ý / Sửa lại, kèm lý do một câu.
6. Không đề xuất tính năng làm tăng bước nhập cho VPĐU hoặc đơn vị, trừ khi nêu rõ lợi ích bù lại.

## 5. Khi phiếu cho phép đọc hoặc viết mã (phiếu loại B)

- Chỉ làm trên nhánh mới tách từ nhánh production-2026-10-03-1506, tên nhánh tiếng Việt không dấu (ví dụ `chatgpt/ra-soat-don-vi`). Không đẩy thẳng vào nhánh chính thức, không gộp PR, không đưa lên Vercel.
- Không chạy câu lệnh trên cơ sở dữ liệu thật; không đọc, không ghi khóa bí mật (service_role, mã truy cập); không commit thư mục private/ hay tệp 05_accounts.sql.
- Thay đổi cơ sở dữ liệu: tệp `supabase/migrations/<thời gian>_<ten>.sql` chạy lặp không lỗi, kèm tệp hoàn tác trong `supabase/rollbacks/` và kiểm thử trong `supabase/tests/`. Hàm đặc quyền đặt ở schema `private`, có kiểm tra quyền trong thân hàm; không cấp quyền cho `anon`.
- Đổi nội dung tệp trong `assets/` thì đổi tên tệp (thêm hậu tố) và sửa mọi chỗ tham chiếu, vì trình duyệt lưu đệm vĩnh viễn.
- Dùng lại luồng sẵn có (hộp cập nhật tiến độ, nguồn nhiệm vụ) thay vì làm luồng nhập mới.
- Chạy kiểm thử giao diện trong `tools/demo/` (dữ liệu mẫu, không dùng tài khoản thật) và ghi kết quả vào phiếu nộp.

## 6. Phiếu nộp kết quả

- Lưu trong `Ket qua/<số phiếu>/`, tệp chính `PNKQ.md`, theo khuôn Sổ tay nghiệp vụ; luôn có mục "Chỗ chưa chắc chắn" và "Chưa làm được và lý do".
- Ảnh minh họa (nếu có) đặt cùng thư mục, tên tiếng Việt không dấu.
- Không chép dữ liệu thật của hệ thống (nội dung nhiệm vụ, kết quả của đơn vị) ra ngoài; phiếu rà soát dùng ảnh dữ liệu mẫu do Claude cung cấp.
