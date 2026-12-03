# Phiếu 07 – Nộp báo cáo không cần tài khoản; bảng tổng hợp nhắc nhở

**Quyết định của người dùng (02/12/2026), thay cho các phiếu 02, 03, 04:**
- **Bỏ** xuất phiếu thẩm định Word từng đơn vị. Lý do: phần thẩm định chưa có căn cứ nguyên văn. Thay bằng **bảng tổng hợp** để UBKT ra **văn bản nhắc nhở chung**.
- **Bỏ** tài khoản, link riêng của đơn vị. Đơn vị vào **một trang chung**, chọn loại hình, chọn đơn vị, nhập biểu, nhập thông tin người nộp, rồi nộp. Chỉ UBKT đăng nhập.
- Trả lời câu hỏi ở KET_QUA phiếu 02 (xuất phiếu cho báo cáo nháp): không còn áp dụng vì bỏ chức năng xuất phiếu.

**Phía cơ sở dữ liệu (Claude đã làm, đã kiểm thử): `supabase/06_nop_cong_khai.sql`**
- Hàm `tdk_nop_cong_khai(p jsonb)` gọi được khi chưa đăng nhập. Tham số:
  `{ period_id, unit_id, ma_nop?, nguoi_nop: { ho_ten, chuc_vu, dien_thoai }, bao_cao: { tong_dv, dv_chinh_thuc, dv_du_bi, dv_mien_sh, so_cap_uy_vien, co_chi_uy, kh_so, kh_ngay, kh_so_kt, kh_so_gs, co_ubkt, so_to_cao, so_ky_luat, ky_luat_chi_tiet, nguoi_lap }, cuoc: [ <các trường như bảng tdk_activities, không có id, report_id> ] }`
  Trả `'ok'`, hoặc báo lỗi bằng tiếng Việt (vd "Mã nộp không đúng.", "Chưa nhập họ tên người nộp.", "Vừa nộp xong. Đợi một lát rồi nộp lại."). Hiện nguyên văn câu lỗi cho người dùng.
- Nộp lại được (ghi đè báo cáo cũ của đơn vị trong kỳ) cho tới khi UBKT "Xác nhận đạt".
- Khi chưa đăng nhập chỉ đọc được `tdk_units`, `tdk_catalog`, `tdk_periods` (kỳ đang mở). Không đọc được báo cáo, kết quả.
- Bảng `tdk_reports` có thêm `nguoi_nop`, `chuc_vu_nguoi_nop`, `dien_thoai_nguoi_nop`; bảng `tdk_submissions` ghi mỗi lần nộp; view `tdk_tong_hop_nhac_nho` (period_id, rule_ma, mo_ta, muc, can_cu, so_don_vi, don_vi).

**Làm (giao diện):**
1. Xóa chức năng xuất phiếu Word: `web/src/phieuThamDinh.ts`, nút trong `ReportForm.tsx`, gỡ thư viện `docx`.
2. **Trang nộp chung** (mặc định khi chưa đăng nhập), 4 bước, có thanh bước ở trên:
   - Bước 1 – Loại hình: 6 lựa chọn dạng thẻ lớn: "Chi bộ trực thuộc Đảng ủy phường" (Biểu A, `cap_tren` rỗng); "Chi bộ thuộc đảng bộ trực thuộc" (Biểu A, có `cap_tren`; chọn đảng bộ trước); "Đảng bộ trực thuộc" (Biểu B); "Cơ quan tham mưu, giúp việc Đảng ủy" (Biểu C); "Hội đồng nhân dân phường" (Biểu D); "Mặt trận Tổ quốc và các đoàn thể" (Biểu E).
   - Bước 2 – Đơn vị: ô tìm kiếm + danh sách lọc theo loại hình. Chi bộ thuộc đảng bộ hiện dạng "Chi bộ 1 – Đảng bộ Trường …".
   - Bước 3 – Nhập biểu: dùng lại `ReportForm` ở chế độ mới `mode="public"`: dữ liệu giữ trong bộ nhớ, tự lưu nháp vào localStorage (khóa theo đơn vị + kỳ, bọc try/catch), không gọi bảng nào. Không hiện lỗi, cảnh báo, căn cứ.
   - Bước 4 – Người nộp: Họ và tên (bắt buộc), Chức vụ (bắt buộc), Số điện thoại; ô "Mã nộp" chỉ hiện khi hàm trả lỗi "Mã nộp không đúng.". Nút "Nộp báo cáo" → gọi `tdk_nop_cong_khai`.
   - Thành công: màn hình "Đã nộp báo cáo" (tên đơn vị, kỳ, giờ nộp, người nộp, số cuộc kiểm tra, giám sát), nút "Nộp báo cáo khác". Xóa nháp localStorage của đơn vị đó.
   - Góc trên phải có liên kết nhỏ "Ủy ban Kiểm tra đăng nhập" mở màn đăng nhập hiện có.
3. Bỏ mọi đường dẫn đơn vị đăng nhập: `readQuickKey`, danh sách chi bộ trực thuộc của đơn vị, `mode="edit"`. Vai đăng nhập chỉ còn UBKT.
4. **Bảng điều hành UBKT** – thêm tab **"Tổng hợp nhắc nhở"** (đặt đầu tiên), đọc `tdk_tong_hop_nhac_nho` theo kỳ, trình bày như phụ lục văn bản:
   - "I. Nội dung chưa bảo đảm đúng quy định" (muc = loi), "II. Nội dung cần bổ sung" (muc = canh_bao), "III. Đơn vị chưa nộp báo cáo" (đơn vị không có báo cáo hoặc chưa nộp).
   - Mỗi mục là bảng: STT | Nội dung | Số đơn vị | Đơn vị. Không có cột căn cứ.
   - Nút "Sao chép bảng" (chép HTML bảng để dán vào Word, dùng `navigator.clipboard.write` với `text/html`, có phương án `text/plain`), nút "Xuất Excel" (một sheet mỗi mục).
5. Màn UBKT mở một báo cáo: hiện khối "Người nộp" (họ tên, chức vụ, điện thoại, giờ nộp) và lịch sử nộp từ `tdk_submissions`.
6. Demo (`web/src/demo.ts`): thêm `rpc('tdk_nop_cong_khai')` làm đúng như hàm SQL (kiểm biểu, họ tên, chức vụ, ghi đè, ghi nhật ký, thẩm định); thêm dữ liệu cho view tổng hợp (tính từ findings). Màn đăng nhập demo bỏ các nút vai đơn vị, chỉ còn trang nộp chung và nút "Vào bảng điều hành UBKT (demo)".

**Không được:** cho người chưa đăng nhập đọc báo cáo, kết quả; hiện lỗi, cảnh báo cho người nộp; đổi `supabase/*.sql` (cần thì ghi đề nghị vào KET_QUA); đổi câu chữ nghiệp vụ.

**Nghiệm thu:**
- `npm run typecheck`, `npm run build` không lỗi; không còn thư viện `docx`.
- Demo: nộp thử cho "Chi bộ khu phố 5" (loại hình 1), "Chi bộ 1 – Đảng bộ Trường Tiểu học Phú Mỹ" (loại hình 2), "Hội đồng nhân dân phường"; thiếu họ tên thì báo lỗi; nộp xong vào UBKT thấy 3 báo cáo mới với tên người nộp; tab "Tổng hợp nhắc nhở" có đủ 3 mục.
- Ảnh 1280px và 390px: bước 1, bước 3, bước 4, màn đã nộp, tab Tổng hợp nhắc nhở; lưu `docs/codex/anh/`, liệt kê trong KET_QUA.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md và skill nghiep-vu-ktgs, rồi thực hiện đúng phiếu docs/codex/07-nop-cong-khai-va-tong-hop.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`

## Nghiệm thu (Claude, 02/12/2026): ĐẠT

- SQL giữ nguyên; typecheck, build, demo chạy không lỗi; trang nộp không có chữ "Lỗi", "Cảnh báo", "Căn cứ".
- Câu hỏi mục 3 (chi bộ trùng tên trong view tổng hợp): Claude đã sửa view `tdk_tong_hop_nhac_nho`, tên đơn vị kèm tên cấp trên ("Chi bộ 1 – Đảng bộ Trường …"). Mục I, II dùng thẳng cột `don_vi`.
