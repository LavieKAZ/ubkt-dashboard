# Phiếu 08 – Làm lại giao diện theo "Hệ thống kiểm tra, giám sát trên dữ liệu"

**Ý kiến người dùng (02/12/2026):** giao diện hiện tại xấu; học theo giao diện hệ thống cũ của UBKT (kho `ubkt-dashboard`), dùng logo UBKT. Mới vào mà hỏi "loại hình" thì không hay: **vào là chọn đơn vị luôn**.

**Tài liệu tham khảo (đã chép vào dự án):**
- `docs/codex/tham-khao/he-thong-cu-bao-cao.png` – trang nộp báo cáo của hệ thống cũ. **Mẫu chính cho trang nộp.**
- `docs/codex/tham-khao/he-thong-cu-tong-hop.png` – trang đăng nhập, tổng hợp của UBKT. **Mẫu cho đăng nhập và bảng điều hành.**
- `docs/codex/tham-khao/bao-cao-ktgs.css`, `ktgs-tong-hop.css` – toàn bộ CSS gốc; lấy đúng giá trị màu, bo góc, bóng đổ, gradient từ đây.
- Logo: `web/public/ubkt-logo.png` (huy hiệu Ủy ban Kiểm tra Đảng). Dùng ở đầu trang, màn đăng nhập, khối tiêu đề, và làm favicon. Không vẽ lại, không đổi màu logo.

**Bộ nhận diện (thay toàn bộ `web/src/index.css`):**
- Màu: đỏ hồng chủ đạo `#FF0052` (đậm `#d90046`); xanh `#0055DA` cho bước đang làm, thông tin; xanh lá `#00C68D` cho "đã nộp/đạt"; vàng `#FFD400`/`#d6a500` cho "chờ"; chữ `#111827`, chữ phụ `#374151`, mờ `#8a94a6`; viền `#e5e7eb`.
- Nền trang nộp: như `body` trong `bao-cao-ktgs.css` (ba vệt radial hồng, xanh, xanh lá trên nền trắng–xám rất nhạt). Nền bảng điều hành: `#F6F8FC` phẳng.
- Chữ: "Be Vietnam Pro" cho toàn hệ thống (cả bảng điều hành, vì cần đủ dấu tiếng Việt). Tiêu đề đậm 800–900.
- Bo góc: khối tiêu đề 24px, thẻ 20px, ô nhập 12–14px, nút 14px; nút chính cao tối thiểu 50px, chữ đậm 800–900.
- Thanh tiến độ cầu vồng (hồng → vàng → xanh lá → xanh dương) dưới tiêu đề bước, như hệ thống cũ.

**Trang nộp báo cáo (khách, không đăng nhập):**
1. **Khối tiêu đề** (gradient hồng như `.hero` cũ): logo tròn bên trái (nền trắng, viền trắng mờ); nhãn nhỏ "Đảng ủy phường Tân Mỹ · UBKT"; tiêu đề "Báo cáo công tác kiểm tra, giám sát"; dòng phụ "Kỳ báo cáo: <tên kỳ> · Tự lưu tự động".
2. **Bước 1 – Thông tin báo cáo** (màn đầu tiên, bỏ hẳn bước "chọn loại hình"):
   - Ô **"Đơn vị"** dạng ô tìm kiếm có danh sách thả xuống (gõ "khu phố 5", "Ngô Quyền"… là lọc). Danh sách chia nhóm có tiêu đề: "Chi bộ trực thuộc Đảng ủy phường", "Đảng bộ trực thuộc" (mỗi đảng bộ kèm các chi bộ con thụt vào, hiện dạng "Chi bộ 1 – Đảng bộ Trường …"), "Cơ quan tham mưu, giúp việc Đảng ủy", "Hội đồng nhân dân phường", "Mặt trận Tổ quốc và các đoàn thể". Chọn xong hiện thẻ nhỏ: tên đơn vị + nhãn biểu (A–E).
   - **Họ và tên người lập báo cáo** (bắt buộc), **Chức danh** (ô chọn: Bí thư, Phó Bí thư, Chi ủy viên/Cấp ủy viên, Đảng viên được phân công, Lãnh đạo cơ quan, Chuyên viên, Khác…; chọn "Khác" thì hiện ô gõ), **Số điện thoại**.
   - Không có ô "lưu ý", không có chú thích cảnh báo.
3. **Các bước nhập biểu** theo biểu của đơn vị, dạng thanh bước như hệ thống cũ ("1.Thông tin", "2.Đảng viên, kế hoạch", "3.Kiểm tra", "4.Giám sát", "5.Ủy ban kiểm tra" chỉ Biểu B khi có UBKT, "6.Tố cáo, kỷ luật", "7.Xem lại, nộp"). Biểu C: Thông tin → Kế hoạch → Kiểm tra → Giám sát → Xem lại. Biểu D, E: Thông tin → Các cuộc giám sát → Xem lại. Giữ nguyên tên trường, câu chữ hiện có.
4. **Bước cuối – Xem lại, nộp:** bảng tóm tắt (đơn vị, người lập, số cuộc kiểm tra, giám sát), nút "Nộp báo cáo". Ô "Mã nộp" giữ cơ chế cũ (chỉ hiện khi hàm báo cần).
5. Nút "Quay lại" / "Tiếp theo" to, dính đáy màn hình, như hệ thống cũ. Tự lưu nháp như hiện tại.
6. Màn "Đã nộp": biểu tượng dấu tích xanh lá, tóm tắt, nút "Nộp báo cáo cho đơn vị khác".
7. Liên kết nhỏ "Ủy ban Kiểm tra đăng nhập" ở chân trang (không để trên khối tiêu đề).

**Đăng nhập UBKT và bảng điều hành:**
- Đăng nhập: như `he-thong-cu-tong-hop.png` nhưng thay ổ khóa bằng logo; tiêu đề "UBKT Đảng ủy phường Tân Mỹ", dòng phụ "Thẩm định báo cáo kiểm tra, giám sát".
- Thanh đầu trang trắng: logo nhỏ + "Đảng ủy phường Tân Mỹ" + "UBKT · Thẩm định báo cáo KT-GS"; chọn kỳ và "Đăng xuất" bên phải.
- Thẻ trắng bo 18–24px, bóng nhẹ như `--sh` cũ; số liệu lớn đậm; nhãn trạng thái dạng `.badge` cũ (bo tròn, chữ đậm 11px). Giữ nguyên chức năng, các tab, bảng tổng hợp nhắc nhở.

**Không được:** đổi chức năng, dữ liệu gửi đi, câu chữ nghiệp vụ; hiện lỗi, cảnh báo cho người nộp; thêm thư viện giao diện; đổi `supabase/*.sql`.

**Nghiệm thu:**
- `npm run typecheck`, `npm run build` không lỗi.
- Mở trang là thấy ngay ô chọn đơn vị; gõ "khu phố 5" ra đúng đơn vị; nộp thử Chi bộ khu phố 5 và Chi bộ 1 – Đảng bộ Trường Tiểu học Phú Mỹ trong demo.
- Ảnh 1280px và 390px đặt cạnh ảnh hệ thống cũ: bước 1, một bước nhập biểu, xem lại, đã nộp, đăng nhập UBKT, bảng điều hành; lưu `docs/codex/anh/08-*.png`, liệt kê trong KET_QUA.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md, skill nghiep-vu-ktgs, xem các ảnh và CSS trong docs/codex/tham-khao/, rồi thực hiện đúng phiếu docs/codex/08-giao-dien-theo-he-thong-cu.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`

## Nghiệm thu (Claude, 02/12/2026): ĐẠT

- SQL giữ nguyên; typecheck, build, demo chạy không lỗi; trang nộp không có chữ "Lỗi", "Cảnh báo", "Căn cứ".
- Claude sửa đường dẫn logo `/ubkt-logo.png` thành `import.meta.env.BASE_URL + 'ubkt-logo.png'` để chạy được khi trang không nằm ở thư mục gốc.
