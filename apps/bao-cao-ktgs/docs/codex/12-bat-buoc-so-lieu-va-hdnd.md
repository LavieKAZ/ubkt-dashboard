# Phiếu 12 – Bắt buộc số liệu, bỏ chú thích nhỏ, tách giám sát của các Ban HĐND, chốt trường dữ liệu

**Làm trong:** thư mục `ubkt-dashboard`, nhánh `feat/bao-cao-tham-dinh-qd225`. Mã module ở `apps/bao-cao-ktgs`, migration ở `supabase/migrations/20261203090000_tham_dinh_ktgs_qd225.sql`. Migration này **chưa chạy** lên Supabase nên được sửa thẳng vào tệp, không tạo migration mới.

**Quyết định của người dùng (02/12/2026):**
1. Ô văn bản (số, ngày, tên văn bản, kế hoạch, quyết định, thông báo) **không bắt buộc**: để trống vẫn được bấm "Tiếp theo".
2. Mọi ô **số lượng** đang hiện trên màn hình **bắt buộc nhập** (được nhập 0, không được để trống).
3. Bỏ hết các dòng chú thích, chữ nhỏ không cần thiết trên màn hình nộp báo cáo.
4. HĐND phường có giám sát của Thường trực HĐND và **02 Ban: Ban Kinh tế - Ngân sách, Ban Văn hóa - Xã hội**.
5. Đồng ý các phương án của phiếu 10, câu 2–5 (chi tiết ở mục E).

## A. Số liệu bắt buộc

- Ô số của báo cáo và của từng cuộc: giá trị mặc định là **trống**, không phải 0 (sửa `emptyActivity` trong `src/lib.ts` và ô số trong `src/ActivityCard.tsx`). Người nhập phải tự gõ, kể cả số 0.
- Chỉ bắt buộc các ô số **đang hiển thị** ở bước đó, theo biểu và lựa chọn hiện tại. Ví dụ: ô "Số phải xem xét kỷ luật" chỉ hiện khi chọn "Có vi phạm" thì chỉ khi đó mới bắt buộc. Không bắt buộc ô của phần đang ẩn.
- Khi bấm "Tiếp theo" mà còn ô số trống:
  - không chuyển bước;
  - viền đỏ đúng các ô đó;
  - tự cuộn tới ô đầu tiên còn trống;
  - hiện một dòng báo lỗi ngắn: "Chưa nhập đủ số liệu."
  - Cuộc đang thu gọn có ô trống thì tự mở ra.
- Ô văn bản, ô ngày để trống: không chặn.
- Ở máy chủ, `tdk_private.nop_cong_khai`: từ chối khi ô số bắt buộc là null; ô số âm vẫn từ chối như cũ. Viết thêm ca kiểm thử vào `supabase/tests`.
- Quy tắc R00 ("Thiếu thông tin bắt buộc của cuộc") chỉ còn xét các ô chọn (hình thức, nội dung, loại đối tượng, vai trò), không xét ô văn bản.

## B. Bỏ chú thích nhỏ

Trên trang nộp `/bao-cao-ktgs/`, chỉ giữ:
- tiêu đề bước, tiêu đề mục;
- nhãn ô;
- nút bấm;
- thông báo lỗi.

Bỏ:
- dòng "Tự lưu nháp" ở đầu trang (vẫn tự lưu, chỉ bỏ chữ);
- placeholder mang tính hướng dẫn, như "vd: 05-QĐ/CB", "số, ngày văn bản";
- chữ "(bắt buộc)" trong nhãn: thay bằng dấu `*` đỏ sau nhãn, dùng chung một kiểu cho mọi ô bắt buộc;
- mọi đoạn `muted`, `hint`, chú thích dưới ô, chú thích dưới tiêu đề mục.

Rà cả `src/ui`, `index.css` và `PublicSubmission.tsx`, `ReportForm.tsx`, `ActivityCard.tsx`. Bảng điều hành UBKT (`#ubkt`) giữ nguyên.

## C. HĐND: tách theo chủ thể giám sát

- Danh mục `CHU_THE_D` trong `src/lib.ts` chỉ còn 3 giá trị: "Thường trực HĐND", "Ban Kinh tế - Ngân sách", "Ban Văn hóa - Xã hội".
- Biểu D chia thành 3 mục riêng, mỗi mục có nút "Thêm cuộc":
  - D1. Giám sát của Thường trực HĐND
  - D2. Giám sát của Ban Kinh tế - Ngân sách
  - D3. Giám sát của Ban Văn hóa - Xã hội
- Cuộc thêm ở mục nào thì `chu_the_cu_the` tự nhận đúng tên chủ thể đó. Trong thẻ cuộc của Biểu D, bỏ ô chọn "Chủ thể giám sát".
- Bảng điều hành UBKT, phần xem báo cáo Biểu D: hiện đúng 3 mục và số cuộc của từng mục.
- Dữ liệu nháp cũ mang chủ thể ngoài 3 giá trị trên: xếp vào D1, không xóa.
- Ở máy chủ, `nop_cong_khai`: với `chu_the = 'hdnd'`, chỉ nhận `chu_the_cu_the` thuộc 3 giá trị trên.

## D. Thêm trường văn bản (phiếu 10, câu 1), đều không bắt buộc

Áp dụng cho các thẻ kiểm tra và giám sát chuyên đề của Biểu A, B, C. Câu chữ nhãn đúng như `docs/doi-chieu-truong-du-lieu.md` mục 3:
- Tên chương trình (ở bước Kế hoạch).
- Đổi nhãn "Hình thức" thành "Loại kiểm tra", chỉ ở thẻ kiểm tra.
- Đổi nhãn "Từ ngày" thành "Ngày bắt đầu", chỉ ở thẻ kiểm tra và giám sát chuyên đề.
- Khối quyết định: Tên văn bản, tài liệu; Số quyết định KTGS; Ngày kí ban hành.
- Tên thông báo kết luận kiểm tra, giám sát, đặt cạnh "Số thông báo kết luận".

Riêng **Biểu C**: khối quyết định và thông báo chỉ hiện khi "Vai trò" là **Chủ trì**.

Thêm cột vào `tdk_reports` và `tdk_activities` trong migration, kiểu `text` hoặc `date`, cho phép null. Cập nhật `nop_cong_khai`, `demo.ts`, `demoData.json`.

## E. Các quyết định khác (phiếu 10, câu 2–5)

- **Câu 2:** tạm dùng danh mục mã của phường. Không đổi `tdk_catalog`.
- **Câu 3:** giữ nguyên ô cũ "Số quyết định / kế hoạch", "Ngày ban hành" và dữ liệu đã có. Không tự chuyển sang ô mới.
- **Câu 4:** giám sát thường xuyên vẫn chỉ thu số phát hiện, số đã chuyển. Không thêm liên kết hồ sơ.
- **Câu 5:** Biểu D, E chỉ chịu R15 (thời gian không hợp lệ hoặc ngoài kỳ) và R16 (nộp sau hạn). Kiểm tra lại trong `tdk_private.tham_dinh` rằng không quy tắc nào khác chạy cho `hdnd`, `mttq`. Nếu có thì sửa và thêm ca kiểm thử.

Ghi các quyết định trên vào `apps/bao-cao-ktgs/docs/SPEC.md`, mục quyết định.

## Quy tắc

- Theo `apps/bao-cao-ktgs/AGENTS.md`.
- Không chạy SQL lên Supabase.
- Không merge, không đổi nhánh production.
- Không lưu họ tên đảng viên.
- Không thêm chú thích chữ nhỏ mới.

## Nghiệm thu

1. Kiểm thử SQL đạt, gồm ca mới cho số null, chủ thể HĐND sai, và D/E không bị quy tắc nghiệp vụ.
2. `npm run build` đạt. Chép bản dựng vào `bao-cao-ktgs/` ở gốc kho như phiếu 11.
3. Ảnh chụp lưu vào `apps/bao-cao-ktgs/docs/codex/anh/`:
   - `p12-1`: một bước có ô số trống bị chặn, viền đỏ;
   - `p12-2`: bước có ô văn bản trống vẫn qua được;
   - `p12-3`: Biểu D với 3 mục D1–D3;
   - `p12-4`: thẻ cuộc Biểu C, vai trò Chủ trì, có khối quyết định.
4. Commit trên nhánh `feat/bao-cao-tham-dinh-qd225` (chưa cần đẩy lên GitHub). Ghi kết quả, mã commit vào `apps/bao-cao-ktgs/docs/codex/KET_QUA.md`.

**Lệnh dán vào Codex** (mở thư mục `ubkt-dashboard`):
`Đọc apps/bao-cao-ktgs/AGENTS.md rồi thực hiện đúng phiếu apps/bao-cao-ktgs/docs/codex/12-bat-buoc-so-lieu-va-hdnd.md. Không chạy SQL lên Supabase, không merge. Xong thì commit trên nhánh hiện tại và ghi kết quả vào apps/bao-cao-ktgs/docs/codex/KET_QUA.md.`
