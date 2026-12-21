# KỸ NĂNG: THIẾT KẾ GIAO DIỆN VÀ LOGIC NGHIỆP VỤ (ubkt-dashboard)

Dành cho Trợ lý ChatGPT (Codex) khi hỗ trợ Claude làm giao diện hoặc luồng xử lý của hệ thống. Đọc sau `nang-cap-ubkt-dashboard.md`. Mọi đề xuất trình Claude trước; Claude quyết định phương án kỹ thuật, đồng chí Kaz quyết định nghiệp vụ.

## 1. Nguyên tắc chung

1. Bắt đầu từ người dùng thật: ai mở màn hình, lúc nào, cần làm xong việc gì, trên máy tính hay điện thoại.
2. Ít bước nhất: mỗi việc thường ngày (báo cáo tiến độ, thẩm định, giao việc) xong trong một hộp thoại, không quá 3 lần bấm sau khi mở nhiệm vụ.
3. Dùng lại cái đã có trước khi làm mới: hộp cập nhật tiến độ (`openTaskLogModal`), bảng nhiệm vụ, thông báo `#moduleToast`, danh mục đơn vị (`ORGANIZATION_UNITS`, `UBND_SUB_UNITS`).
4. Máy chủ là nơi quyết định: quyền, trạng thái, thời hạn, người ghi nhật ký đều kiểm tra trong cơ sở dữ liệu (RLS, hàm `private.*`, trigger). Giao diện chỉ ẩn, hiện cho dễ dùng, không thay cho kiểm tra quyền.
5. Mỗi thay đổi nhỏ, kiểm thử được, không gộp sửa cấu trúc với tính năng mới.

## 2. Ngôn ngữ thiết kế

- Màu: trắng, xanh dương, xám, đen; không dùng nền chuyển màu (gradient). Màu trạng thái: xanh lá = hoàn thành, xanh dương = đang thực hiện, cam = chờ thẩm định hoặc sắp đến hạn, đỏ = trễ hạn hoặc trả lại, xám = tạm dừng hoặc chưa thực hiện. Không thêm màu mới cho cùng ý nghĩa.
- Chữ: Inter; tiêu đề trang đậm, nội dung 14–15 px trên máy tính, không nhỏ hơn 13 px.
- Thành phần: dùng lớp CSS đang có của màn hình cùng loại (bảng `task-grid`, thẻ tổng quan, hộp thoại `task-progress-dialog`, nút `ax-btn`). Không tạo bộ kiểu riêng cho một màn hình.
- Bố cục: thông tin quan trọng nhất ở trên, bên trái; một nút chính mỗi hộp thoại (màu xanh), các nút phụ viền. Nút nguy hiểm (thu hồi, xóa) tách xa nút chính và hỏi xác nhận.
- Điện thoại: mọi màn hình của đơn vị phải dùng được ở bề ngang 375 px; bảng chuyển thành thẻ; vùng bấm tối thiểu 40 px.
- Trạng thái màn hình phải có đủ: đang tải, không có dữ liệu (một câu nói rõ vì sao và việc cần làm), có dữ liệu, lỗi (câu tiếng Việt dễ hiểu, không hiện mã lỗi kỹ thuật với đơn vị).
- Biểu mẫu: nhãn đặt trên ô; trường bắt buộc có dấu `*` đỏ; báo lỗi ngay dưới ô, đưa con trỏ về ô lỗi đầu tiên; ô phụ thuộc (ví dụ "Bộ phận thuộc Ủy ban nhân dân phường") chỉ hiện khi cần và phải xóa giá trị khi bị ẩn. Ngày nhập dạng dd/mm/yyyy bằng ô chữ.
- Câu chữ: theo mục 3 của `nang-cap-ubkt-dashboard.md` (không "chốt", không tiếng Anh, không chú thích chữ nhỏ).
- Tiếp cận: mọi ô có `label`; thông báo lỗi có `role="alert"`; hộp thoại giữ con trỏ bên trong và đóng được bằng phím Esc; thuộc tính `hidden` phải kèm `[hidden]{display:none!important}` nếu phần tử có `display:grid/flex`.

## 3. Mô hình nghiệp vụ cần nắm

| Khái niệm | Nơi lưu | Ghi chú |
| --- | --- | --- |
| Tài khoản | `public.user_profiles` | `role`: admin, vpdu, ubkt, unit; `unit_name` quyết định nhiệm vụ đơn vị thấy; `position_title` bắt buộc khi đăng ký |
| Nhiệm vụ | `public.ubkt_tasks` (`data` jsonb) | một đơn vị chủ trì `unit`, nhiều đơn vị phối hợp; nhóm: Thông báo kết luận, Ý kiến chỉ đạo của TTĐU, Thực hiện Nghị quyết |
| Nhật ký | `public.task_progress_logs` | máy chủ tự ghi `author_name`, `author_position`, `author_unit`, `author_role`; giao diện hiện "Họ tên · Chức danh · Đơn vị" |
| Lịch sử chỉnh sửa | `public.task_change_logs` | mọi sửa của VPĐU có lý do |
| Phần việc UBND giao | `public.ubnd_phan_cong` | UBND phường giao cho 07 đơn vị trực thuộc trên cùng nhiệm vụ; UBND thẩm định cấp một trước VPĐU |
| Phân hệ UBKT | `gs_phan_anh`, `gs_tt_ket_luan`, `gs_tt_kien_nghi`, `gs_nhat_ky` | chỉ tài khoản UBKT, quản trị xem |

Vòng đời nhiệm vụ (máy trạng thái, mọi màn hình phải khớp):

```
Chưa thực hiện ──cập nhật──▶ Đang thực hiện ──đề nghị kết thúc──▶ Chờ thẩm định
      ▲                            ▲                                  │
      │                            └────────── trả lại (có lý do) ◀───┤
      │                                                               ▼
  tạm dừng (VPĐU, quản trị) ◀──────────────────────────────    Hoàn thành
```

- Gia hạn chỉ quản trị duyệt. Còn phần việc UBND chưa công nhận thì không được đề nghị kết thúc (trigger `chan_ket_thuc_con_phan_viec`).
- Báo cáo tuần hạn thứ Sáu; kỳ báo cáo của hệ thống tính theo tháng.

## 4. Cách phân tích logic trước khi đề xuất

Với mỗi tính năng, nộp kèm bảng sau (không viết mã trước khi Claude duyệt bảng):

1. **Ai được làm gì**: bảng vai trò × hành động (xem, thêm, sửa, duyệt), ghi rõ kiểm tra ở máy chủ bằng chính sách hay hàm nào.
2. **Trạng thái và chuyển trạng thái**: trạng thái nào được chuyển sang trạng thái nào, ai bấm, có cần lý do không.
3. **Dữ liệu**: trường mới, bắt buộc hay không, giá trị hợp lệ, giá trị cũ của bản ghi đã có thì xử lý thế nào.
4. **Trường hợp biên**: bỏ trống; nhập trùng; hai người sửa cùng lúc; mất mạng giữa chừng; tài khoản bị thu hồi; dữ liệu cũ thiếu trường mới; đơn vị đổi tên; nhiệm vụ đã hoàn thành.
5. **Tương thích ngược**: bản giao diện cũ còn trong bộ nhớ đệm của người dùng có gọi hàm cũ không; thay đổi máy chủ có làm hỏng bản cũ không.
6. **Kiểm thử**: liệt kê các bước của bài kiểm thử trong `tools/demo/test_pXX.py` (đăng nhập vai trò nào, bấm gì, khẳng định gì).

## 5. Phiếu thiết kế giao diện

Khi phiếu yêu cầu thiết kế màn hình, nộp:

- Mục đích màn hình trong một câu và người dùng chính.
- Khung bố cục bằng chữ (vùng trên, giữa, dưới; cột trái, phải) và thứ tự đọc.
- Danh sách thành phần dùng lại (tên lớp CSS, tên hàm có sẵn) và thành phần mới (lý do không dùng lại được).
- Bốn trạng thái: đang tải, trống, có dữ liệu, lỗi; mỗi trạng thái một câu chữ cụ thể.
- Hành vi trên điện thoại.
- Ảnh chụp dữ liệu mẫu nếu đã dựng thử (`?demo=vpdu|ubkt|unit:<tên đơn vị>`).

## 6. Tự kiểm trước khi nộp

- [ ] Không có chữ tiếng Anh, không "chốt", không chú thích chữ nhỏ.
- [ ] Màn hình của đơn vị không lộ lỗi kỹ thuật.
- [ ] Quyền được kiểm tra ở máy chủ, không chỉ ẩn nút.
- [ ] Đã xét bản ghi cũ và người dùng đang dùng bản giao diện cũ.
- [ ] Đổi tệp trong `assets/` thì đã đổi tên tệp và sửa `index.html`.
- [ ] Đã chạy `sh tools/deslop.sh` và số lỗi không tăng.
- [ ] Đã chạy toàn bộ kiểm thử `tools/demo/test_p*.py`.
