# Phiếu 10 – Rà trường dữ liệu theo Hệ thống của UBKT Trung ương

**Mục tiêu:** đối chiếu các trường của biểu A–E đang thu thập với các trường mà Hệ thống thông tin lĩnh vực KT-GS-KL của UBKT Trung ương dùng (đã được Trung ương rà về quy trình), để đề xuất bổ sung, sửa, bỏ trường. **Phiếu này chỉ viết tài liệu, không sửa mã.**

**Đọc:**
- `docs/tham-khao-ubkttw/` (3 tệp chữ trích từ PDF, xem README trong đó). Tập trung KTGS01, KTGS02, KTGS03; đọc phần phân quyền để biết tổ chức đảng cấp cơ sở và chi bộ được nhập gì.
- Biểu hiện tại: `supabase/01_schema.sql` (bảng `tdk_reports`, `tdk_activities`), `supabase/03_seed_danh_muc.sql` (danh mục nội dung), giao diện nhập trong `web/src`.
- `docs/SPEC.md`, skill `nghiep-vu-ktgs` (các quyết định đã chốt: không lưu họ tên đảng viên; "kiểm tra chấp hành" chỉ cho cấp ủy; UBKT cấp dưới không kiểm soát tài sản, thu nhập; nộp không cần tài khoản).

**Viết `docs/doi-chieu-truong-du-lieu.md`, gồm:**
1. **Bảng đối chiếu** theo từng đối tượng dữ liệu của Trung ương (chương trình KT-GS; cuộc kiểm tra; cuộc giám sát chuyên đề; giám sát thường xuyên, hồ sơ địa bàn; kết luận, thông báo; xem xét, thi hành kỷ luật). Cột: STT | Quy trình, màn hình (KTGS0x) | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị (nếu có) | Bắt buộc ở Trung ương? | Trường tương ứng hiện có (tên bảng.cột) hoặc "Chưa có" | Đề xuất: Giữ / Thêm / Sửa tên / Bỏ | Lý do ngắn | Nguồn (tên tệp: số dòng).
2. **Danh mục giá trị** Trung ương dùng (hình thức kiểm tra, giám sát; loại đối tượng; nội dung; kết quả; hình thức kỷ luật…) so với danh mục `tdk_catalog` và các nhãn trong `web/src/lib.ts`. Ghi rõ chỗ trùng, chỗ khác tên gọi.
3. **Đề xuất sửa biểu A–E** cho giai đoạn 1: chỉ những trường thật sự cần để UBKT phường thẩm định số cuộc, nội dung, đối tượng, và để sau này chuyển dữ liệu sang hệ thống Trung ương không phải nhập lại. Mỗi đề xuất ghi: biểu nào, tên trường (dùng đúng câu chữ Trung ương), kiểu, bắt buộc hay không.
4. **Những trường không nên thu ở giai đoạn 1** và lý do (vd họ tên đảng viên, tài liệu đính kèm, số liệu chỉ cấp trên cơ sở nhập).
5. **Câu hỏi cần người dùng quyết** (đánh số).

**Quy tắc:** câu chữ trường, danh mục chép đúng như tài liệu Trung ương, không tự đặt; mỗi dòng phải có nguồn (tệp: dòng); không suy đoán khi tài liệu không ghi, ghi "Tài liệu không nêu". Không sửa `supabase/`, `web/`.

**Nghiệm thu:** tệp `docs/doi-chieu-truong-du-lieu.md` đủ 5 phần; mọi dòng bảng có nguồn; ghi tóm tắt vào `docs/codex/KET_QUA.md` (số trường Trung ương đã rà, số đề xuất thêm/sửa/bỏ).

**Lệnh dán vào Codex:**
`Đọc AGENTS.md, docs/tham-khao-ubkttw/README.md, rồi thực hiện đúng phiếu docs/codex/10-ra-truong-du-lieu-ubkttw.md. Phiếu này chỉ viết tài liệu, không sửa mã. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
