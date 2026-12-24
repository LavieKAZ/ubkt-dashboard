# KỸ NĂNG: NGÔN NGỮ THIẾT KẾ CHUẨN CỦA HỆ THỐNG (ubkt-dashboard)

Đọc trước khi vẽ bất kỳ màn hình, bản mẫu hay thành phần nào. Bản mẫu chuẩn để so sánh là trang **Chương trình kiểm tra, giám sát** (đồng chí Kaz đã duyệt):
- `assets/chuong-trinh-ktgs.20270105a.css` là nguồn của mọi giá trị dưới đây.
- Ảnh mẫu nằm ở `tools/demo/out/p40/`. Xem `02-chon-cuoc.png`, `04-chon-don-vi.png` và `07-to-chuc-dang.png` trước khi làm.

Mọi màn hình mới phải trông như một trang khác của cùng hệ thống đó, không phải một sản phẩm riêng.

## 1. Biến màu và kích thước (dùng đúng tên biến, không tự đặt mã màu)

| Biến | Giá trị | Dùng cho |
|---|---|---|
| `--ui-font` | "Inter Variable", system-ui, sans-serif | toàn bộ chữ |
| `--ui-page` | #F5F7FA | nền trang |
| `--ui-surface` | #FFFFFF | nền thẻ, khung, bảng |
| `--ui-border` | #E2E8F0 | viền thẻ, đường kẻ bảng |
| `--ui-heading` | #112D4E | tiêu đề, tên đối tượng |
| `--ui-text` | #0F172A | chữ nội dung |
| `--ui-muted` | #64748B | dòng phụ, số liệu phụ |
| `--ui-subtle` | #94A3B8 | ô trống, dấu chấm "chưa có" |
| `--ui-primary` | #2563EB | nút chính, viền chọn, liên kết |
| `--ui-hover` | #1D4ED8 | di chuột trên nút chính |
| `--ui-selected` | #E8EFFB | nền mục đang chọn, nút phân đoạn đang bật |
| `--ui-done` | #16A34A | hoàn thành, Đạt |
| `--ui-warning` | #D97706 | chờ thẩm định, sắp đến hạn |
| `--ui-error` | #DC2626 | trả lại, trễ hạn, trùng |
| `--ui-shadow` | 0 1px 2px rgba(15,23,42,.06) | bóng thẻ, chỉ một mức này |
| `--ui-card-radius` | 12px | thẻ, khung bên phải |
| `--ui-control-radius` | 8px | nút, ô nhập |

### Màu chủ thể

Mỗi chủ thể có một **màu đậm**, dùng cho viền trái và ô mẫu màu, và một **màu nhạt**, dùng cho nền thẻ kiểm tra. Không dùng màu đậm làm nền khối lớn.

| Chủ thể | Đậm | Nhạt | Nguồn |
|---|---|---|---|
| Ban Thường vụ Đảng ủy | #B42318 | #FDECEA | có sẵn (`--ctkg-tv`) |
| Ủy ban Kiểm tra Đảng ủy | #1D4ED8 | #E8EFFD | có sẵn (`--ctkg-ub`) |
| Kiểm soát tài sản, thu nhập | #0F766E | #F0FDFA | có sẵn (`--ctkg-ts`) |
| Ủy ban Mặt trận Tổ quốc Việt Nam phường | #B45309 | #FEF3C7 | bổ sung |
| Các đoàn thể | #15803D | #DCFCE7 | bổ sung |
| Hội đồng nhân dân phường | #6D28D9 | #EDE9FE | bổ sung |

Kiểm tra và giám sát phân biệt bằng nền: thẻ kiểm tra có nền nhạt của chủ thể, thẻ giám sát có nền trắng. Cả hai đều có viền trái 4px màu đậm.

## 2. Chữ

Cỡ chữ theo từng vị trí:
- Tiêu đề trang: 20–22px, đậm 700, màu `--ui-heading`. Phía trên có dòng đường dẫn 12px màu `--ui-muted`.
- Tiêu đề khối: 16–17px, đậm 700.
- Tiêu đề trong khung bên phải: 18px, đậm 700.
- Nội dung: 14px. Dòng phụ: 12–13px, màu `--ui-muted`. Không có chữ nhỏ hơn 11.5px.
- Tên đối tượng trong bảng: 14px, đậm 500–600.

Không viết chữ in hoa toàn bộ, không giãn khoảng cách chữ.

## 3. Thành phần mẫu (chép từ trang chuẩn)

- **Khung trang:** dùng khung sẵn có của hệ thống (thanh biểu tượng bên trái, đầu trang trắng có đường dẫn, tiêu đề, chuông, ảnh đại diện). **Không** có dải tiêu đề màu xanh đậm tràn ngang.
- **Nút phân đoạn (bộ lọc):** `.ctkg-seg`, nằm trong một hộp viền 1px, bo 10px. Nút cao 36px, chữ 14px đậm 500. Nút đang bật có nền `--ui-selected`, chữ `--ctkg-ub`. Ô mẫu màu chủ thể là hình chữ nhật 18×11px bo 3px (`.ctkg-sw`), không dùng nút tròn viền dày.
- **Thẻ cuộc:** `.ctkg-the`, viền 1px, viền trái 4px màu chủ thể, bo 6px, đệm 6px 8px. Dòng 1 là tên cuộc 13px đậm 600. Dòng 2 là "loại · chủ thể · thời gian", 11.5px, màu `--ui-muted`.
- **Khung chi tiết bên phải:** `.ctkg-ben`, nền trắng, viền 1px, **viền trên 3px `--ui-primary`**, bo 12px, đệm 16px 18px, dính khi cuộn.
  - Nhãn chủ thể và nhãn loại là viên nhỏ 12px.
  - Có các ô số liệu nhỏ (thời gian, số tổ chức đảng, số đảng viên).
  - Tiến độ là dãy bước tròn 22px có số.
- **Nhãn trạng thái:** chữ 11–12px đậm 600, đệm 1px 8px, bo tròn hẳn. Nền nhạt, chữ đậm cùng tông:
  - Đạt: #DCFCE7 / #166534.
  - Chờ thẩm định: #FFFBEB / #92400E.
  - Trả lại, Trùng nội dung: #FDECEA / #912018.
  - Trong chương trình: `--ui-selected` / #1E40AF.
- **Cảnh báo nhẹ trong thẻ:** `.ctkg-thang-trung`, nền #FFFBEB, chữ #92400E, 12px, bo 6px.
- **Bảng nhiều cột kiểu đơn vị × tháng:** `.ctkg-dv-hang`, lưới 240px + các cột đều, khoảng cách 3px. Tiêu đề cột 12px đậm 600 màu `--ui-muted`. Nhóm dòng 13px đậm 600 màu `--ui-heading`.
- **Danh sách tổ chức đảng trong khung bên phải:** nút viền xanh nhạt, chữ xanh 14px, mỗi đơn vị một nút, xuống dòng tự nhiên.

## 4. Dấu hiệu và biểu tượng

- Dấu "đã kiểm tra, giám sát" trong ô bảng là **ô vuông nhỏ 12–14px**: màu đậm của chủ thể nếu là kiểm tra, ô viền 1.5px nếu là giám sát. **Không** đặt dấu tick trắng trong ô 22px, không dùng biểu tượng to.
- Cuộc trong chương trình, chưa thực hiện: ô viền đứt 1.5px cùng màu.
- Biểu tượng chỉ dùng loại nét mảnh 16–18px, màu `--ui-muted` (như thanh bên trái). Không dùng biểu tượng tô đặc to, không dùng biểu tượng cảm xúc.
- Ô trống: dấu chấm giữa 4px màu `--ui-border`, hoặc để trống hẳn.
- Mức đậm nhạt theo số cuộc (kiểu "lịch đóng góp"): chỉ tô **nền rất nhạt** cho ô. Một cuộc dùng #F1F5FD, từ hai cuộc trở lên dùng #E3EBFB. Không tô cả ô bằng xanh đậm.

## 5. Bố cục

- Bố cục hai cột: nội dung chính bên trái, khung chi tiết 340–380px bên phải. Chi tiết luôn hiện tại chỗ, **không** dùng cửa sổ bật lên che nội dung.
- Khoảng cách giữa các khối 12px, trong thẻ 6–10px.
- Thông tin quan trọng nhất đặt trên cùng, bên trái.
- Màn hình hẹp 375px: bảng cuộn ngang, cột tên đối tượng dính bên trái. Khung bên phải chuyển xuống dưới.

## 6. Pinterest dùng để làm gì

Pinterest chỉ dùng để học **cách bố trí thành phần**: chỗ đặt khung chi tiết, dòng thời gian, lưới đậm nhạt, cách gom nhóm. Tuyệt đối **không** lấy màu, phông, biểu tượng, bóng đổ, độ bo góc hay nền chuyển màu từ Pinterest. Mọi giá trị hình thức đều lấy theo mục 1–4.

## 7. Bản mẫu độc lập (tệp HTML để duyệt)

- Bắt đầu từ `docs/ky-nang/mau/khung-mau.html`. Tệp này có sẵn khung trang, biến màu, các lớp thành phần ở mục 3 và dòng ghi "Dữ liệu giả định". Không viết bộ kiểu mới từ đầu.
- Phông Inter tải từ Google Fonts, có dự phòng là system-ui.

## 8. Tự kiểm bằng mắt trước khi nộp

1. Chụp ảnh bản mẫu ở chiều rộng 1440px và 390px.
2. Đặt cạnh ảnh `tools/demo/out/p40/02-chon-cuoc.png` và trả lời từng câu dưới đây:
   - Màu nền, viền, cỡ chữ tiêu đề có giống không?
   - Có khối màu đậm nào lớn hơn viền 4px không? Nếu có thì sai.
   - Có biểu tượng hoặc dấu nào lớn hơn 18px không? Nếu có thì sai.
   - Có chữ tiếng Anh, chữ viết tắt, dòng chú thích nhỏ giải thích không? Nếu có thì sai.
   - Có cửa sổ bật lên che nội dung không? Nếu có thì sai.
3. Ghi câu trả lời vào báo cáo. Câu nào sai thì sửa trước khi nộp.
