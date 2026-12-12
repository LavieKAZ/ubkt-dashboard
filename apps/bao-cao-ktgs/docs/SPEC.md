# Đặc tả nghiệp vụ – Giai đoạn 1

Bản đầy đủ: Đề án Hệ thống thu thập, thẩm định báo cáo KT-GS – Giai đoạn 1 (Claude Docs của UBKT). Tệp này giữ những gì mã nguồn phải theo đúng.

## Đã thống nhất (02/12/2026)

- Căn cứ chính: Quy định số 225-QĐ/TW ngày 14/10/2026; Điều 30, Điều 32 Điều lệ Đảng; Quyết định 157-QĐ/UBKTTW.
- "01 cuộc kiểm tra, 01 cuộc giám sát" là nguyên tắc kiểm soát (R02, R03 mức Cảnh báo), không phải chỉ tiêu.
- "Kiểm tra chấp hành" chỉ dùng cho cấp ủy; ủy ban kiểm tra dùng đúng tên loại theo quy định.
- Ủy ban kiểm tra cấp dưới không có kiểm soát tài sản, thu nhập (R17).
- Không lưu họ tên đảng viên; R14 tạm hoãn.
- Cơ quan tham mưu (Biểu C): Văn phòng Đảng ủy, Ban Xây dựng Đảng, Cơ quan UBKT, Trung tâm Chính trị.
- Đảng bộ trực thuộc tự khai có ủy ban kiểm tra; có thì mở mục B6.
- Kỳ báo cáo: 6 tháng và năm.
- Chi bộ thuộc đảng bộ nộp thẳng; đảng ủy cấp trên xem được báo cáo chi bộ trực thuộc.
- Lỗi, cảnh báo, căn cứ chỉ hiện trên bảng điều hành của UBKT; màn hình đơn vị không có chú thích cảnh báo (02/12/2026).
- Đơn vị nộp ở một trang chung, không tài khoản, không link riêng: chọn loại hình → đơn vị → nhập biểu → thông tin người nộp → nộp. Nộp lại được tới khi UBKT xác nhận đạt. Chỉ UBKT đăng nhập.
- Không xuất phiếu thẩm định từng đơn vị (chưa có căn cứ nguyên văn). Kết quả tổng hợp thành bảng: I. Nội dung chưa bảo đảm đúng quy định; II. Nội dung cần bổ sung; III. Đơn vị chưa nộp – để UBKT ra văn bản nhắc nhở chung.

- Theo Phiếu 12, văn bản và ngày tháng có thể để trống. Mọi ô số lượng hiện hành của bước phải có số nguyên không âm, kể cả số 0. Chỉ thu số phải xem xét kỷ luật khi số có vi phạm lớn hơn 0. R00 chỉ xét các ô chọn hình thức, nội dung, loại đối tượng và vai trò khi áp dụng.
- Biểu D tách giám sát của Thường trực HĐND, Ban Kinh tế - Ngân sách và Ban Văn hóa - Xã hội. Biểu D, E chỉ áp dụng R15 và R16.
- Bổ sung Tên chương trình và dữ kiện quyết định, thông báo theo Phiếu 10. Biểu C chỉ hiện khối quyết định, thông báo cho vai trò Chủ trì. Giữ nguyên cặp Số quyết định / kế hoạch, Ngày ban hành và dữ liệu cũ. Dùng danh mục mã địa phương.
- Giám sát thường xuyên tiếp tục thu số phát hiện và số đã chuyển. Chưa tạo liên kết hồ sơ.

- Theo Phiếu 13, A–C thu danh sách chương trình, kế hoạch gồm loại, số, ngày ban hành và trích yếu. Không thu số cuộc dự kiến. Các ô văn bản đều không bắt buộc. Dòng có dữ liệu nhưng bỏ trống loại được ghi là Kế hoạch. R01 xét có ít nhất một số văn bản. Chức danh người lập lấy từ chức vụ người nộp.

## Số liệu kiểm tra, giám sát hằng tháng (đợt 1, 12/12/2026)

- Mục đích: thu số liệu của chi bộ, đảng bộ cơ sở để lập tệp nộp UBKT Thành ủy hằng tháng trên hệ thống iCPV, đúng mẫu "Biểu thống kê tình hình thực hiện nhiệm vụ kiểm tra, giám sát và kỷ luật Đảng" (`public/mau/mau-thong-ke-ktgs.xlsx`).
- Đơn vị khai từng cuộc, vụ việc phát sinh trong tháng (không khai số tổng); hệ thống cộng dồn lũy kế từ đầu năm. Không phát sinh thì nộp không có mục nào.
- Cột theo cấp của chủ thể thực hiện (`tdk_units.cap_tk`): F = Đảng ủy phường và UBKT Đảng ủy phường (UBKT nhập), G = đảng ủy cơ sở, I = chi bộ trực thuộc Đảng ủy phường, J = chi bộ trực thuộc đảng ủy cơ sở.
- Chi bộ chỉ khai phần I; đảng bộ khai phần I và phần II. Chi bộ không có nhóm "tổ chức đảng".
- UBKT thẩm định: xác nhận đạt hoặc trả lại có lý do. Chỉ báo cáo đã xác nhận mới vào lũy kế và tệp xuất.
- Số đầu kỳ: UBKT nạp tệp đã nộp UBKT Thành ủy tháng trước; lũy kế = đầu kỳ + các tháng sau đó.
- Tệp xuất giữ nguyên mẫu (sheet "Tong hop", cột "TT"), ghi ô K1 "Đảng ủy phường Tân Mỹ".
- Danh mục dòng, loại mục và ánh xạ sinh bằng `scripts/gen_thong_ke.py`; quy tắc đối chiếu (con không lớn hơn cha, tổng các nhánh bằng dòng tổng) ở `tdk_tk_loai`, thẩm định trong hàm `tdk_private.tham_dinh_thang`.

## Quy trình

Đơn vị vào trang chung → chọn loại hình, đơn vị → nhập → thông tin người nộp → "Nộp báo cáo" (`tdk_nop_cong_khai`, không chặn; hệ thống thẩm định ngầm) → cán bộ UBKT mở, ghi nhận định → "Xác nhận đạt" hoặc "Trả lại đơn vị" → đơn vị sửa, nộp lại.

## Quy tắc

Danh sách, mức, căn cứ: bảng `tdk_rules` (khai trong `supabase/03_seed_danh_muc.sql`). Logic: hàm `tdk_tham_dinh` (`supabase/02_tham_dinh.sql`).

## Việc còn mở

- Trích nguyên văn Điều 4, 5, 6, 7 và điều khoản kiểm soát tài sản, thu nhập của Quy định 225; Điều 30, 32 Điều lệ Đảng, dán vào màn hình "Quy tắc và căn cứ".
- Kỳ 6 tháng: thêm dòng `tdk_periods` khi bắt đầu thu.

- Khi cập nhật theo tháng hoặc nộp bổ sung, cần có phương án cho đơn vị thấy số liệu đã nộp. Người nộp hiện chưa có quyền đọc báo cáo. Việc này thực hiện theo phiếu riêng.
