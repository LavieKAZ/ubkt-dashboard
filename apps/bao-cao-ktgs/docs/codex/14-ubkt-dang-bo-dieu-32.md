# Phiếu 14 – Phần Ủy ban kiểm tra trong báo cáo của đảng bộ trực thuộc (Điều 32 Điều lệ Đảng)

**Hệ thống đang vận hành thật**, hạn nộp là 17 giờ 00 ngày 08/12/2026. Phiếu phải làm gọn và kiểm thử kỹ.

## 0. Chuẩn bị nhánh

Mở thư mục `ubkt-dashboard`, chạy:

```
git stash -u
git fetch origin
git checkout -B feat/ubkt-dieu-32 origin/production-2026-10-03-1506
```

- Lệnh `git stash -u` cất các thay đổi tài liệu cục bộ còn sót; các thay đổi này đều đã có trên GitHub.
- Đọc phiếu này tại `apps/bao-cao-ktgs/docs/codex/14-ubkt-dang-bo-dieu-32.md`. Tệp đã có trong nhánh mới; nếu chưa có, chép từ bản phiếu đã giao.

**Không sửa** tệp migration `supabase/migrations/20261203090000_tham_dinh_ktgs_qd225.sql`, vì tệp này đã chạy trên Supabase. Mọi thay đổi CSDL viết vào migration mới `supabase/migrations/20261203110000_ubkt_dieu_32.sql`. Migration mới phải chạy lại được nhiều lần (`if not exists`, `on conflict`, `create or replace`).

## Quyết định của người dùng (03/12/2026)

1. Đảng bộ trực thuộc (Biểu B) đã có Ủy ban kiểm tra thì **bắt buộc báo cáo phần Ủy ban kiểm tra**. Riêng các **đảng bộ trường học mới thành lập có thể chưa có Ủy ban kiểm tra**: các đơn vị này phải nhập và nộp bình thường, không bị kẹt ở bước nào.
2. Phần **cấp ủy** kiểm tra theo **Điều 30** Điều lệ Đảng. Thuật ngữ "kiểm tra chấp hành" **chỉ dùng cho cấp ủy**.
3. Phần **Ủy ban kiểm tra** chỉ kê **đúng các nhiệm vụ tại Điều 32** Điều lệ Đảng và **không dùng** từ "kiểm tra chấp hành".

## A. Câu hỏi "Đảng ủy đã có ủy ban kiểm tra chưa?"

- Bỏ ô đánh dấu hiện tại (mặc định "không" nên dễ bỏ sót).
- Thay bằng ô chọn **bắt buộc trả lời**, đặt ở bước "Đảng viên, kế hoạch" của Biểu B. Nhãn: "Đảng ủy đã có ủy ban kiểm tra". Giá trị: "-- chọn --" / "Đã có" / "Chưa có (mới thành lập)". Lưu vào `co_ubkt` (`true` / `false`); chưa chọn là `null`.
- Chưa chọn thì không qua được bước này, cách báo giống ô số còn trống: viền đỏ, cuộn tới, "Chưa nhập đủ số liệu."
- **"Đã có"**: thêm bước "Ủy ban kiểm tra" với B6.1–B6.3. 5 ô số B6.3 bắt buộc. B6.1, B6.2 không bắt buộc có cuộc nào.
- **"Chưa có (mới thành lập)"**:
  - không hiện bước "Ủy ban kiểm tra";
  - không bắt buộc ô số nào của B6;
  - đi thẳng tới bước "Tố cáo, kỷ luật" rồi "Xem lại, nộp";
  - các cuộc B6 đã nhập trong nháp không bị xóa, nhưng không gửi lên khi nộp.
- **Không được kẹt bước.** Danh sách bước tính lại ngay khi đổi câu trả lời. Nếu đang đứng ở bước bị ẩn đi, đưa về bước "Đảng viên, kế hoạch". Thanh tiến độ hiện đúng tổng số bước.
- Nháp cũ có `co_ubkt = false` từ ô đánh dấu cũ: đặt lại thành `null` để người nhập chọn lại.
- Bảng điều hành UBKT ghi rõ "Đảng ủy chưa có ủy ban kiểm tra" khi `co_ubkt = false`; bảng tổng hợp theo biểu đếm được số đảng bộ chưa có ủy ban kiểm tra.

## B. Mục B6 theo Điều 32 – nhãn chép đúng nguyên văn

### B6.1. Kiểm tra của ủy ban kiểm tra

Ô "Hình thức" có đúng 4 giá trị. Chọn hình thức thì loại đối tượng tự đặt và khóa lại, không cho đổi:

| Mã | Nhãn hiển thị | Đối tượng tự đặt |
| --- | --- | --- |
| `dau_hieu` | Kiểm tra đảng viên, kể cả cấp ủy viên cùng cấp khi có dấu hiệu vi phạm | Đảng viên |
| `dau_hieu_tc` | Kiểm tra tổ chức đảng cấp dưới khi có dấu hiệu vi phạm | Tổ chức đảng |
| `nhiem_vu_ktgs` | Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật trong Đảng | Tổ chức đảng |
| `tai_chinh` | Kiểm tra tài chính của cấp ủy cấp dưới và của cơ quan tài chính cấp ủy cùng cấp | Tổ chức đảng |

### B6.2. Giám sát của ủy ban kiểm tra

- Hình thức giữ nguyên: Giám sát chuyên đề, Giám sát thường xuyên.
- Ô "Đối tượng" có 3 giá trị:

| Giá trị hiển thị | `doi_tuong_loai` | `doi_tuong_mo_ta` |
| --- | --- | --- |
| Cấp ủy viên cùng cấp | `dang_vien` | đúng nhãn |
| Cán bộ diện cấp ủy cùng cấp quản lý | `dang_vien` | đúng nhãn |
| Tổ chức đảng cấp dưới | `to_chuc_dang` | đúng nhãn |

### Nội dung của phần Ủy ban kiểm tra

Thêm vào `tdk_catalog`, `dung_cho = '{ubkt}'`, đặt `hinh_thuc` để giao diện lọc nội dung theo hình thức:

| Mã | Tên (nguyên văn Điều 32) | `loai_hd` | `hinh_thuc` |
| --- | --- | --- | --- |
| UBK11 | Vi phạm tiêu chuẩn đảng viên | kiem_tra | dau_hieu |
| UBK12 | Vi phạm tiêu chuẩn cấp ủy viên | kiem_tra | dau_hieu |
| UBK13 | Vi phạm trong việc thực hiện nhiệm vụ đảng viên | kiem_tra | dau_hieu |
| UBK21 | Vi phạm trong việc chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng, các nguyên tắc tổ chức của Đảng | kiem_tra | dau_hieu_tc |
| UB01 | (giữ) Thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật đảng | kiem_tra | nhiem_vu_ktgs |
| UB02 | (giữ) Tài chính đảng | kiem_tra | tai_chinh |
| UBG31 | Việc thực hiện chủ trương, đường lối, chính sách của Đảng, nghị quyết của cấp ủy | giam_sat | null |
| UBG32 | Đạo đức, lối sống theo quy định của Ban Chấp hành Trung ương | giam_sat | null |

- Bỏ `ubkt` khỏi `dung_cho` của mọi mục CB*, DH*, CU* để phần Ủy ban kiểm tra chỉ chọn được nội dung theo Điều 32.
- **Không đổi** `cb`, `cu`, `tm` của các mục này.
- UB03 (kiểm soát tài sản, thu nhập) giữ nguyên để R17 tiếp tục chặn.

### B6.3. Thi hành kỷ luật, giải quyết tố cáo, khiếu nại của ủy ban kiểm tra

Đây là các khoản 4, 5 Điều 32. Gồm 5 ô số, **bắt buộc nhập** (cho phép 0), thêm cột int vào `tdk_reports`:

| Cột | Nhãn |
| --- | --- |
| `ubkt_xem_xet_kl` | Số trường hợp xem xét, kết luận vi phạm kỷ luật |
| `ubkt_kl_quyet_dinh` | Số trường hợp ủy ban kiểm tra quyết định thi hành kỷ luật |
| `ubkt_kl_de_nghi` | Số trường hợp đề nghị cấp ủy thi hành kỷ luật |
| `ubkt_to_cao` | Số tố cáo đối với tổ chức đảng, đảng viên đã giải quyết |
| `ubkt_khieu_nai` | Số khiếu nại về kỷ luật Đảng đã giải quyết |

- Mục "B5. Giải quyết tố cáo, thi hành kỷ luật" của cấp ủy giữ nguyên.
- Bảng điều hành UBKT hiện đủ B6.1–B6.3 ở chế độ chỉ đọc.

## C. Máy chủ (migration mới)

1. Thêm 5 cột ở mục B6.3 và các mục catalog trên. Chỉnh `dung_cho` của mục cũ.
2. Viết lại `tdk_private.nop_cong_khai`, giữ mọi kiểm tra hiện có, thêm các điểm sau:
   - Biểu B: `co_ubkt` bắt buộc là `true` hoặc `false` (null thì từ chối "Chưa nhập đủ số liệu.").
     - Khi `true`: 5 ô B6.3 là số bắt buộc, không âm.
     - Khi `false`: bỏ qua cuộc `chu_the = 'ubkt'` gửi lên, ghi 5 ô B6.3 là null.
     - Biểu A, C, D, E: `co_ubkt = false`.
   - Cuộc `chu_the = 'ubkt'`:
     - `hinh_thuc` phải thuộc đúng bộ giá trị của từng loại: kiểm tra 4 mã ở B6.1, giám sát 2 mã ở B6.2. Sai thì từ chối với thông báo "Hình thức của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng."
     - `doi_tuong_loai` phải khớp bảng B6.1; giám sát: `doi_tuong_mo_ta` thuộc 3 giá trị ở B6.2.
3. Viết lại `tdk_private.tham_dinh`. **Giữ nguyên toàn bộ** quy tắc hiện có, gồm cả R16 theo giờ (`han_nop_luc`), rồi thêm **R18** (mức Lỗi, áp dụng "B (phần B6)"): cuộc của ủy ban kiểm tra có nội dung không thuộc danh mục `ubkt`, hoặc nội dung không khớp hình thức theo cột `hinh_thuc` của catalog. Thông báo: "Nội dung không thuộc nhiệm vụ của ủy ban kiểm tra tại Điều 32 Điều lệ Đảng."
4. Ghi căn cứ nguyên văn vào `tdk_rules.can_cu_nguyen_van` (chép đúng, không cắt câu):
   - R18: toàn văn Điều 32 ở mục E.
   - R02: khoản 1, khoản 2 Điều 30 ở mục E.
   - R17: khoản 1, 2, 3, 6 Điều 32 ở mục E.

## D. Giao diện

- `src/lib.ts`: sửa `HINH_THUC.ubkt` theo B6.1, B6.2; thêm danh sách đối tượng giám sát của ủy ban kiểm tra.
- `ReportForm.tsx`, `ActivityCard.tsx`, `PublicSubmission.tsx`, `numbers.ts`, `Review.tsx`, `demo.ts`, `demoData.json`: cập nhật theo các mục trên.
- Nội dung trong thẻ cuộc của ủy ban kiểm tra lọc theo hình thức đã chọn.
- Không thêm chú thích chữ nhỏ trên trang nộp. Căn cứ chỉ hiện ở bảng điều hành UBKT.
- Cập nhật skill `.agents/skills/nghiep-vu-ktgs/SKILL.md` và `.claude/skills/nghiep-vu-ktgs/SKILL.md` nếu có trong kho: thêm nguyên tắc Điều 30 (cấp ủy) và Điều 32 (ủy ban kiểm tra).

## E. Căn cứ nguyên văn (Điều lệ Đảng)

**Điều 30.**
1. Kiểm tra là một trong những chức năng lãnh đạo của Đảng. Tổ chức đảng phải tiến hành công tác kiểm tra. Tổ chức đảng và đảng viên chịu sự kiểm tra của Đảng.
2. Các cấp ủy đảng lãnh đạo công tác kiểm tra và tổ chức thực hiện nhiệm vụ kiểm tra các tổ chức đảng và đảng viên chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng.

**Điều 32.** Ủy ban kiểm tra các cấp có nhiệm vụ:
1. Kiểm tra đảng viên, kể cả cấp ủy viên cùng cấp khi có dấu hiệu vi phạm tiêu chuẩn đảng viên, tiêu chuẩn cấp ủy viên và trong việc thực hiện nhiệm vụ đảng viên.
2. Kiểm tra tổ chức đảng cấp dưới khi có dấu hiệu vi phạm trong việc chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng, các nguyên tắc tổ chức của Đảng; kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật trong Đảng.
3. Giám sát cấp ủy viên cùng cấp, cán bộ diện cấp ủy cùng cấp quản lý và tổ chức đảng cấp dưới về việc thực hiện chủ trương, đường lối, chính sách của Đảng, nghị quyết của cấp ủy và đạo đức, lối sống theo quy định của Ban Chấp hành Trung ương.
4. Xem xét, kết luận những trường hợp vi phạm kỷ luật, quyết định hoặc đề nghị cấp ủy thi hành kỷ luật.
5. Giải quyết tố cáo đối với tổ chức đảng và đảng viên; giải quyết khiếu nại về kỷ luật Đảng.
6. Kiểm tra tài chính của cấp ủy cấp dưới và của cơ quan tài chính cấp ủy cùng cấp.

## Quy tắc

- Theo `apps/bao-cao-ktgs/AGENTS.md`.
- Không chạy SQL lên Supabase.
- Không merge, không đẩy lên nhánh production.
- Không lưu họ tên đảng viên.

## Nghiệm thu

1. Kiểm thử PGlite chạy cả hai migration theo thứ tự, gồm các ca:
   - Biểu B gửi `co_ubkt = null` bị từ chối;
   - Biểu B gửi `co_ubkt = false`, không có số B6.3, kèm 1 cuộc ủy ban kiểm tra: nộp được, cuộc đó không được lưu, không có lỗi thẩm định nào về B6;
   - `co_ubkt = true` mà thiếu số B6.3 bị từ chối;
   - ủy ban kiểm tra dùng `chap_hanh` bị từ chối;
   - đối tượng không khớp hình thức bị từ chối;
   - nội dung CB01 cho ủy ban kiểm tra ra R18;
   - nội dung UBK11 với `dau_hieu` không ra R18;
   - R16 theo giờ vẫn đạt.
2. Chạy lại migration mới hai lần liên tiếp không lỗi.
3. `npm run typecheck`, `npm run build` đạt. Chép bản dựng vào `bao-cao-ktgs/` ở gốc kho.
4. Ảnh:
   - `p14-1.png`: bước Ủy ban kiểm tra với B6.1–B6.3;
   - `p14-2.png`: ô hình thức B6.1 mở danh sách 4 giá trị;
   - `p14-3.png`: đảng bộ chọn "Chưa có (mới thành lập)", thanh bước không còn bước Ủy ban kiểm tra và đi tới "Xem lại, nộp" được.
5. Commit trên nhánh `feat/ubkt-dieu-32`, ghi kết quả vào `apps/bao-cao-ktgs/docs/codex/KET_QUA.md`.

**Lệnh dán vào Codex** (mở thư mục `ubkt-dashboard`):
`Mở tệp D:\Thẩm định hồ sơ\14-ubkt-dang-bo-dieu-32.md, làm đúng mục 0 để tạo nhánh mới, rồi đọc apps/bao-cao-ktgs/AGENTS.md và thực hiện toàn bộ phiếu. Không chạy SQL lên Supabase, không merge. Xong thì commit trên nhánh feat/ubkt-dieu-32 và ghi kết quả vào apps/bao-cao-ktgs/docs/codex/KET_QUA.md.`
