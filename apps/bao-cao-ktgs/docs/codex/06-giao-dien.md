# Phiếu 06 – Hoàn thiện giao diện (Codex hỗ trợ Claude)

**Vai trò:** Claude giữ thiết kế và nghiệm thu; Codex dựng giao diện theo đúng đặc tả dưới đây. Chỗ nào đặc tả chưa nói, giữ nguyên như hiện tại và ghi câu hỏi vào `KET_QUA.md`, không tự sáng tác.

**Nguyên tắc đã chốt với người dùng (bắt buộc):**
- Màn hình của đơn vị (Biểu A–E) **không hiện** bất kỳ lỗi, cảnh báo, căn cứ, chú thích nhắc nhở nào. Đơn vị chỉ thấy: ô nhập, trạng thái, nút "Lưu nháp", "Nộp báo cáo", và nhận định của UBKT khi bị trả lại hoặc đã đạt.
- Lỗi, cảnh báo, căn cứ chỉ hiện ở **bảng điều hành của UBKT** (vai `ubkt`). Cơ sở dữ liệu đã chặn (RLS: đơn vị không đọc được `tdk_findings`).
- Nộp báo cáo không bị chặn bởi lỗi; UBKT thẩm định rồi trả lại nếu cần.

**Bộ nhận diện (đã có trong `web/src/index.css`, dùng lại, không thêm màu mới):**
- Đỏ son `--red` cho thanh đầu trang, nút chính, số thứ tự cuộc; vàng đồng `--gold` làm điểm nhấn; nền `--bg` trắng ngà.
- Chữ "Be Vietnam Pro"; tiêu đề 22–24px, chữ thường 15px, nhãn 13px.
- Trạng thái dùng nhãn tròn `.pill .st-<trang_thai>`; số lỗi, cảnh báo dùng `.badge.red`, `.badge.amber`.

**Làm:**
1. Tách thành phần dùng lại trong `web/src/ui/`: `Field` (nhãn + ô nhập số/chữ/ngày/chọn), `Section`, `StatusPill`, `Kpi`. Thay mã lặp trong `ReportForm.tsx`, `ActivityCard.tsx`, `Review.tsx`. Không đổi tên trường, thứ tự mục, câu chữ.
2. Thẻ "cuộc kiểm tra/giám sát" (`ActivityCard`): khi đã điền đủ, thu gọn thành một dòng tóm tắt (số thứ tự · hình thức · nội dung · đối tượng · thời gian) và nút "Sửa"; cuộc mới thêm thì mở sẵn.
3. Màn hình UBKT mở một báo cáo: bố cục hai cột trên màn hình rộng ≥ 1100px. Cột trái là báo cáo (chỉ đọc). Cột phải dính khi cuộn: tổng số lỗi, cảnh báo; danh sách lỗi, cảnh báo, bấm vào thì cuộn tới cuộc tương ứng; ô nhận định; 3 nút "Chạy lại thẩm định", "Trả lại đơn vị", "Xác nhận đạt". Màn hình hẹp thì xếp dọc như hiện tại.
4. Bảng điều hành: thêm bộ lọc "Chỉ đơn vị có lỗi"; nhóm theo cấp trên (Đảng ủy phường / từng đảng bộ) có thể thu gọn; thêm một khối nhỏ "Theo biểu" (A, B, C, D, E: số đơn vị, đã nộp, có lỗi).
5. Trang trống và trạng thái tải: thay chữ "Đang tải…" bằng khung xương (skeleton) nhẹ.
6. Cập nhật bản demo (`web/src/demo.ts`) nếu cần để các màn hình trên chạy được với dữ liệu mẫu.

**Không được:** hiện lỗi, cảnh báo cho vai đơn vị; thêm thư viện giao diện lớn (MUI, Ant…); đổi `supabase/*.sql`; đổi câu chữ nghiệp vụ.

**Nghiệm thu:**
- `npm run typecheck`, `npm run build` không lỗi.
- Chạy demo (`VITE_DEMO=1`): vai "Chi bộ Khu phố 1" không thấy chữ "Lỗi", "Cảnh báo", "Căn cứ" ở đâu; vai UBKT mở "Chi bộ Khu phố 1" thấy cột phải với 1 lỗi, 2 cảnh báo, bấm R08 cuộn tới cuộc kiểm tra 1.
- Chụp màn hình ở khổ 1280px và 390px các màn: đăng nhập, đơn vị nhập, bảng điều hành, UBKT mở báo cáo; lưu vào `docs/codex/anh/` và liệt kê trong `KET_QUA.md`.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md và skill nghiep-vu-ktgs, rồi thực hiện đúng phiếu docs/codex/06-giao-dien.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`

## Nghiệm thu (Claude, 02/12/2026): ĐẠT

- Typecheck, build, demo chạy không lỗi. Kiểm tra tự động 6 vai đơn vị: không vai nào thấy chữ "Lỗi", "Cảnh báo", "Căn cứ" hay mã quy tắc.
- Bảng điều hành, cột thẩm định hai cột, bấm mã quy tắc cuộn tới cuộc: đúng đặc tả.
- Tiêu chí thu gọn thẻ (mục 3 của KET_QUA): đồng ý như Codex đã làm.
- R16 chỉ xét báo cáo đã có ngày nộp: đồng ý; Claude đã sửa `supabase/02_tham_dinh.sql` cho khớp.
- Cảnh báo gói JS trên 500 kB: để phiếu 05 xử lý.
