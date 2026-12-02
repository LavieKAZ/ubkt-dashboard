# Phiếu 09 – Giao diện theo đúng hệ thống đang chạy https://ubkt-dashboard.vercel.app

**Sửa lại phiếu 08:** phiếu 08 lấy nhầm mẫu (bản cũ trong kho GitHub: hồng, cầu vồng). Người dùng muốn giống **hệ thống đang chạy** ở địa chỉ trên. Bỏ toàn bộ màu hồng, gradient hồng, thanh cầu vồng của phiếu 08. **Giữ nguyên** cấu trúc và chức năng của phiếu 08 (vào là chọn đơn vị, các bước nhập, xem lại, nộp; bảng điều hành, tổng hợp nhắc nhở).

**Ảnh mẫu (chụp từ hệ thống đang chạy):**
- `docs/codex/tham-khao/dashboard-dang-nhap.jpg` – màn đăng nhập. **Mẫu cho màn đăng nhập UBKT và khối đầu trang nộp.**
- `docs/codex/tham-khao/dashboard-tong-quan.jpg` – đầu trang + thẻ nội dung. **Mẫu cho bảng điều hành.**
- `docs/codex/tham-khao/dashboard-thanh-ben.jpg` – thanh bên trái. **Mẫu cho điều hướng của UBKT.**
- Bỏ qua `he-thong-cu-*.png`, `bao-cao-ktgs.css`, `ktgs-tong-hop.css` (mẫu cũ, không dùng nữa).

**Bộ nhận diện (giá trị đo trực tiếp trên hệ thống đang chạy):**
- Chữ: **Inter** (Google Fonts, có tiếng Việt), dự phòng `system-ui, "Segoe UI", sans-serif`.
- Nền khung làm việc: `#fff9f6` (trắng ấm); nền màn đăng nhập: xám xanh rất nhạt `#f3f5fa`.
- Chữ: tiêu đề `#172033`, thân `#334155`, phụ `#526079`, mờ `#7b879c`, nhãn nhóm `#9ca3af`.
- Viền: `#dbe3ee` (thẻ, nút phụ), `#e9edf3` (đường kẻ nhẹ), ô nhập `#cbd2de`.
- Màu chính: xanh `#2563eb`, rê chuột `#1d4ed8`, vòng focus `rgba(29,78,216,.32)`.
- Đỏ thương hiệu (chỉ cho dòng "ĐẢNG ỦY PHƯỜNG TÂN MỸ"): `#c8102e`.
- Trạng thái: thành công `#067647`/nền `#ecfdf3`; chờ `#b54708`/nền `#fffaeb`; lỗi `#b42318`/nền `#fef3f2`.
- Thẻ: nền trắng, viền 1px `#dbe3ee`, bo 16px, bóng `0 1px 2px rgba(15,23,42,.04)`, đệm 20–24px; tiêu đề thẻ 18px đậm 700, dòng phụ 14px `#526079`.
- Nút chính: nền `#2563eb`, chữ trắng 14px đậm 600, cao 40px, bo 10px, đệm 8px 14px, bóng `0 2px 6px rgba(37,99,235,.22)`. Nút phụ: nền trắng, viền `#dbe3ee`, chữ `#172033`, cùng kích thước. Nút có biểu tượng nét mảnh bên trái (vẽ SVG nét 1.75, không thêm thư viện).
- Ô nhập: cao 44–46px, bo 10px, viền `#cbd2de`, chữ 15px; focus viền `#2563eb` + vòng focus.

**Khối nhận diện (dùng ở đăng nhập, đầu trang nộp, thanh bên):** logo `ubkt-logo.png` 48–56px trong ô vuông bo 12px viền `#e9edf3`; bên phải hai dòng: "ỦY BAN KIỂM TRA" (đậm 800, `#172033`, chữ hoa) và "ĐẢNG ỦY PHƯỜNG TÂN MỸ" (đậm 800, `#c8102e`, chữ hoa, nhỏ hơn). Ở thanh bên dùng bản nhỏ: logo 36px + "UBKT TÂN MỸ" + dòng phụ "Thẩm định báo cáo KT-GS".

**Trang nộp báo cáo (khách):**
- Nền `#f3f5fa`. Cột giữa rộng tối đa 760px.
- Đầu trang: thẻ trắng có khối nhận diện, đường kẻ, rồi tiêu đề "Báo cáo công tác kiểm tra, giám sát" (24px, đậm 700) và dòng phụ "Kỳ báo cáo: … · Tự lưu nháp". Không gradient, không màu hồng.
- Thanh bước: các bước dạng chữ nhỏ có số tròn; bước đang làm số tròn nền `#2563eb` chữ trắng, chữ `#172033`; bước đã xong số tròn nền `#ecfdf3` dấu tích `#067647`; bước chưa tới chữ `#9ca3af`. Thanh tiến độ mảnh 4px một màu `#2563eb` trên nền `#e9edf3`.
- Thẻ nội dung theo chuẩn thẻ ở trên. Nút "Quay lại" (phụ) và "Tiếp theo"/"Nộp báo cáo" (chính) dính đáy, nằm trong dải trắng có viền trên `#e9edf3`, không phải nút hồng khổng lồ.
- Màn "Đã nộp": biểu tượng tích tròn nền `#ecfdf3` màu `#067647`, tóm tắt dạng bảng hai cột.
- Chân trang: liên kết "Ủy ban Kiểm tra đăng nhập" màu `#2563eb`.

**Đăng nhập UBKT:** giống `dashboard-dang-nhap.jpg`: thẻ trắng bo 20px giữa màn hình, khối nhận diện, đường kẻ, "Đăng nhập hệ thống", dòng phụ "Thẩm định báo cáo kiểm tra, giám sát", ô "Tài khoản", ô "Mật khẩu" có nút hiện/ẩn hình con mắt, nút chính rộng hết thẻ. Không có Google, không có đăng ký.

**Bảng điều hành UBKT (khung như hệ thống đang chạy):**
- **Thanh bên trái** trắng, rộng 232px, viền phải `#e9edf3`: khối nhận diện nhỏ; nhãn nhóm chữ hoa 11px đậm 700 `#9ca3af`, giãn chữ nhẹ ("TỔNG HỢP", "THẨM ĐỊNH", "CÀI ĐẶT"); mục điều hướng 13px đậm 550 `#4b5563`, bo 7px, đệm 7px 9px, có ô biểu tượng 25px bo 6px viền trong nhạt; mục đang chọn nền `#2563eb`, chữ trắng, bóng `0 5px 12px rgba(37,99,235,.18)`. Các mục: Tổng hợp nhắc nhở · Danh sách đơn vị (bảng tổng hợp, thẩm định hiện có) · Quy tắc và căn cứ. Cuối thanh: tên tài khoản và nút Đăng xuất. Màn hẹp dưới 1024px: thanh bên ẩn, mở bằng nút ba gạch.
- **Đầu trang** trắng, viền dưới `#e9edf3`: đường dẫn nhỏ "UBKT Tân Mỹ / <tên mục>" (12px `#7b879c`), tiêu đề mục 22px đậm 700; bên phải: ô chọn kỳ báo cáo, nhãn trạng thái nhỏ (vd "Đã nộp 4/114", nền `#ecfdf3` chữ `#067647`), nút chính "Xuất Excel".
- **Nội dung** trên nền `#fff9f6`, rộng tối đa 1600px: các thẻ theo chuẩn; ô số liệu là thẻ nhỏ (nhãn 13px `#526079`, số 28–32px đậm 700); bảng trong thẻ, tiêu đề cột 12px đậm 600 `#526079` nền `#f8fafc`, dòng cao 48px, kẻ `#e9edf3`, rê chuột nền `#f8fafc`; nhãn trạng thái bo tròn, chữ 12px đậm 600 theo màu trạng thái.

**Không được:** đổi chức năng, dữ liệu, câu chữ nghiệp vụ; hiện lỗi, cảnh báo cho người nộp; thêm thư viện; đổi `supabase/*.sql`. Không giữ lại màu hồng `#FF0052`, gradient, thanh cầu vồng.

**Nghiệm thu:**
- `npm run typecheck`, `npm run build` không lỗi; tìm trong `web/src` không còn `FF0052`, `ff0052`, `linear-gradient(135deg,#FF`.
- Ảnh 1280px và 390px: đăng nhập UBKT, trang nộp bước 1, một bước nhập biểu, đã nộp, bảng điều hành (Tổng hợp nhắc nhở, Danh sách đơn vị), đặt cạnh ảnh mẫu; lưu `docs/codex/anh/09-*.png`, liệt kê trong KET_QUA.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md, xem 3 ảnh dashboard-*.jpg trong docs/codex/tham-khao/, rồi thực hiện đúng phiếu docs/codex/09-giao-dien-theo-ubkt-dashboard.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
