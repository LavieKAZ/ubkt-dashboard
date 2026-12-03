# Phiếu 13 – Sửa mục Chương trình, kế hoạch kiểm tra, giám sát

**Làm trong:** thư mục `ubkt-dashboard`, nhánh `feat/bao-cao-tham-dinh-qd225`. Migration `supabase/migrations/20261203090000_tham_dinh_ktgs_qd225.sql` **chưa chạy** lên Supabase, nên sửa thẳng vào tệp.

**Góp ý của người dùng (03/12/2026):**
- Kỳ đang làm là kỳ báo cáo năm. Sau này đơn vị sẽ cập nhật theo tháng hoặc bổ sung khi có phát sinh. Vì vậy mục kế hoạch **không thu số cuộc dự kiến**.
- Mục hiện tại ghi nhãn "Tên chương trình" nhưng ô bên dưới lại bắt nhập "Số kế hoạch", gây nhầm.

## A. Mục mới: danh sách văn bản

Đặt tên mục theo biểu: "A2. Chương trình, kế hoạch kiểm tra, giám sát", "B2. …", và tương tự cho Biểu C. Giữ số mục hiện có của từng biểu.

Nội dung mục là **danh sách văn bản**, có nút "+ Thêm văn bản". Mỗi dòng gồm 4 ô:

| Ô | Kiểu | Ghi chú |
| --- | --- | --- |
| Loại văn bản | Ô chọn: "Chương trình" / "Kế hoạch" | |
| Số | Văn bản ngắn | |
| Ngày ban hành | Ngày | |
| Trích yếu | Văn bản ngắn, rộng hai cột | |

- Mọi ô trong mục này **không bắt buộc**; để trống vẫn qua bước.
- Dòng nào để trống cả 4 ô thì bỏ qua khi nộp.
- Không đặt placeholder, không thêm chú thích.
- **Bỏ hẳn** các ô sau: "Tên chương trình", "Số kế hoạch", "Ngày kế hoạch", "Số cuộc kiểm tra dự kiến", "Số cuộc giám sát dự kiến".

## B. Dữ liệu và máy chủ

1. Trong `tdk_reports`:
   - bỏ các cột `ten_chuong_trinh`, `kh_so`, `kh_ngay`, `kh_so_kt`, `kh_so_gs`;
   - thêm cột `van_ban_kh jsonb not null default '[]'`. Mỗi phần tử có dạng `{loai: 'chuong_trinh'|'ke_hoach', so, ngay, trich_yeu}`.
2. Hàm `nop_cong_khai`:
   - chỉ nhận tối đa 20 dòng, `loai` thuộc 2 giá trị trên;
   - cắt chuỗi dài: số tối đa 100 ký tự, trích yếu tối đa 500;
   - `ngay` phải là ngày hợp lệ hoặc null;
   - bỏ dòng trống;
   - bỏ `kh_so_kt`, `kh_so_gs` khỏi danh sách số bắt buộc của Biểu A, B, C.
3. Quy tắc R01 ("Chưa có kế hoạch kiểm tra, giám sát năm"): đạt khi `van_ban_kh` có ít nhất một dòng có Số. Giữ nguyên mức và căn cứ.
4. Sửa mọi chỗ còn dùng các cột đã bỏ: `src/lib.ts`, `numbers.ts`, `ReportForm.tsx`, `PublicSubmission.tsx`, `Review.tsx`, `Reminders.tsx`, `demo.ts`, `demoData.json`, các view và hàm SQL, kiểm thử.
5. Nháp cũ trong trình duyệt còn `kh_so` hoặc `kh_ngay` thì chuyển thành một dòng loại "Kế hoạch". Bỏ `kh_so_kt`, `kh_so_gs`, `ten_chuong_trinh`.
6. Bảng điều hành UBKT, phần xem báo cáo: hiện danh sách văn bản dạng bảng chỉ đọc (Loại, Số, Ngày ban hành, Trích yếu).

## C. Sửa kèm

- Bỏ ô "Người lập báo cáo (chức danh)" ở bước cuối, vì bước đầu đã có chức danh người nộp. Máy chủ ghi `nguoi_lap` bằng chức vụ người nộp.
- Rà lại toàn bộ trang nộp, bỏ mọi placeholder kiểu "vd: …" còn sót.

## D. Ghi nhận cho sau này (không làm trong phiếu này)

Khi chuyển sang cập nhật theo tháng, đơn vị nộp bổ sung cần thấy lại số liệu đã nộp. Hiện người nộp không có quyền đọc báo cáo. Phương án sẽ có phiếu riêng. Ghi mục này vào `docs/SPEC.md`, phần việc sau.

## Quy tắc

- Theo `apps/bao-cao-ktgs/AGENTS.md`.
- Không chạy SQL lên Supabase.
- Không merge.
- Không thêm chú thích chữ nhỏ.

## Nghiệm thu

1. Kiểm thử SQL đạt, gồm các ca:
   - nộp không có văn bản nào;
   - nộp 2 văn bản;
   - loại sai bị từ chối;
   - R01 đạt khi có văn bản có Số và báo lỗi khi danh sách trống.
2. `npm run typecheck`, `npm run build` đạt; chép bản dựng vào `bao-cao-ktgs/` ở gốc kho.
3. Ảnh `p13-1.png` (mục văn bản có 2 dòng) và `p13-2.png` (bước cuối không còn ô người lập), lưu vào `apps/bao-cao-ktgs/docs/codex/anh/`.
4. Commit trên nhánh hiện tại, ghi kết quả vào `apps/bao-cao-ktgs/docs/codex/KET_QUA.md`.

**Lệnh dán vào Codex** (mở thư mục `ubkt-dashboard`):
`Đọc apps/bao-cao-ktgs/AGENTS.md rồi thực hiện đúng phiếu apps/bao-cao-ktgs/docs/codex/13-chuong-trinh-ke-hoach.md. Không chạy SQL lên Supabase, không merge. Xong thì commit trên nhánh hiện tại và ghi kết quả vào apps/bao-cao-ktgs/docs/codex/KET_QUA.md.`
