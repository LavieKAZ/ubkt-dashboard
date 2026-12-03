# Phiếu 02 – Phiếu thẩm định từng đơn vị (Word)

**Mục tiêu:** chỉ trên bảng điều hành của UBKT (đơn vị không thấy nút này), khi mở báo cáo một đơn vị, có nút "Xuất phiếu thẩm định (Word)" tạo tệp .docx.

**Cấu trúc phiếu** (văn phong hành chính Đảng, khổ A4, Times New Roman 13–14):
- Đầu văn bản: "ĐẢNG BỘ PHƯỜNG TÂN MỸ / ỦY BAN KIỂM TRA" bên trái; "ĐẢNG CỘNG SẢN VIỆT NAM" và địa danh, ngày bên phải.
- Tên: "PHIẾU THẨM ĐỊNH BÁO CÁO CÔNG TÁC KIỂM TRA, GIÁM SÁT – <kỳ báo cáo>", dòng dưới là tên đơn vị.
- Với mỗi nội dung có lỗi hoặc cảnh báo, viết 4 bước theo đúng tiêu đề:
  1. "Theo báo cáo của đơn vị:" – nêu cuộc (hình thức, nội dung, đối tượng, thời gian) lấy từ dữ liệu.
  2. "Qua thẩm tra:" – thông điệp của quy tắc (`tdk_findings.noi_dung`).
  3. "Căn cứ:" – `tdk_rules.can_cu_nguyen_van`; nếu trống thì `can_cu` và thêm "(chưa có nguyên văn)".
  4. "Ủy ban Kiểm tra nhận thấy:" – Lỗi: "Nội dung này chưa bảo đảm đúng quy định, đề nghị đơn vị điều chỉnh."; Cảnh báo: "Đề nghị đơn vị bổ sung vào kế hoạch kiểm tra, giám sát." (R02, R03 luôn dùng câu Cảnh báo, không viết "chưa đúng quy định").
- Không có lỗi, cảnh báo: một đoạn "Báo cáo bảo đảm đúng nội dung, đối tượng, thẩm quyền."
- Cuối: "Nhận định của cán bộ thẩm định:" + `tdk_reports.nhan_dinh`; nơi ký "T/M ỦY BAN KIỂM TRA".

**Kỹ thuật:** thư viện `docx` (npm), tạo trong trình duyệt; tách thành `web/src/phieuThamDinh.ts`. Không ghi họ tên đảng viên.

**Nghiệm thu:** chạy demo (`VITE_DEMO=1`), vai UBKT, mở "Chi bộ Khu phố 3" (có R02, R03) và "Đảng bộ THPT Ngô Quyền" (có R11, R17), xuất được 2 phiếu đúng cấu trúc trên. `npm run typecheck` và `npm run build` không lỗi. Ghi `KET_QUA.md`.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md rồi thực hiện đúng phiếu docs/codex/02-phieu-tham-dinh-word.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
