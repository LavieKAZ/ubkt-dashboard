# PHIẾU NỘP KẾT QUẢ – PHIẾU 14 – PHẦN ỦY BAN KIỂM TRA TRONG BÁO CÁO CỦA ĐẢNG BỘ TRỰC THUỘC

Người thực hiện: ChatGPT

## 1. Đã làm

- Biểu B luôn có bước Ủy ban kiểm tra. Nháp cũ có `co_ubkt = false` vẫn mở B6. Máy chủ luôn ghi `co_ubkt = true` đối với Biểu B.
- B6.1 có bốn hình thức kiểm tra, tự đặt và khóa loại đối tượng. B6.2 có hai hình thức giám sát và ba đối tượng. Danh mục nội dung lọc theo loại cuộc và hình thức.
- B6.3 có năm ô số nguyên bắt buộc, chấp nhận 0. Bảng điều hành hiển thị B6.1–B6.3 chỉ đọc. Bảng Excel tổng hợp của UBKT có thêm năm cột số liệu B6.3.
- Migration mới thêm kiểm tra đầu vào và R18 mức Lỗi, chép căn cứ R02, R17, R18 từ mục E của phiếu. Giữ các nhãn dùng cho chủ thể khác ở UB01, UB02 để duy trì R09. Cập nhật hai bản skill `nghiep-vu-ktgs` và dữ liệu demo.

## 2. Kết quả

- PGlite chạy migration đã áp dụng và migration mới theo thứ tự, sau đó chạy lại migration mới. Đạt các ca lưu `co_ubkt = true` khi gửi `false`, chấp nhận số 0, từ chối số thiếu hoặc âm, từ chối `chap_hanh` và đối tượng sai, báo R18 cho CB01 và khi nội dung lệch hình thức, chấp nhận UBK11 và UBG31 đúng danh mục, giữ R17. R16 không báo trễ lúc 17:00:00 ngày 08/12/2026 và báo trễ lúc 17:00:01 giờ Việt Nam. Bộ kiểm thử Phiếu 12–13 cũng đạt.
- Chrome demo kiểm tra nháp cũ, danh sách hình thức, đối tượng tự đồng bộ, lọc danh mục, bắt buộc nhập số, nộp công khai và xem B6 chỉ đọc sau khi nộp.
- `npm run typecheck` và `npm run build` đạt. Vite dựng trực tiếp vào `bao-cao-ktgs/` ở gốc kho. Bản dựng có cảnh báo về thẻ `/config.js` và kích thước gói JavaScript.
- Commit triển khai `88493cc` trên nhánh `feat/ubkt-dieu-32`. Migration `20261203090000_tham_dinh_ktgs_qd225.sql` giữ nguyên.
- Ảnh nghiệm thu [B6.1–B6.3](anh/p14-1.png) và [Bốn giá trị của ô Hình thức B6.1](anh/p14-2.png). Ảnh thứ hai mở rộng ô chọn ngay trên trang demo để Chromium headless ghi được cả bốn lựa chọn. Kiểm tra chọn từng giá trị dùng ô chọn nguyên trạng.

## 3. Chỗ chưa chắc chắn

- Không có.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu cục bộ còn thiếu. SQL chỉ chạy trong PGlite cục bộ. Chưa chạy SQL lên Supabase, chưa merge và chưa đẩy nhánh.

---

# PHIẾU NỘP KẾT QUẢ – PHIẾU 13 – CHƯƠNG TRÌNH, KẾ HOẠCH KIỂM TRA, GIÁM SÁT

Người thực hiện: ChatGPT

## 1. Đã làm

- Biểu A–C dùng danh sách tối đa 20 văn bản với bốn ô tùy chọn. Bỏ số cuộc dự kiến và ô chức danh người lập ở bước nhập biểu. Máy chủ lấy chức danh người lập từ chức vụ người nộp.
- Chuyển số, ngày kế hoạch của nháp cũ thành một dòng Kế hoạch. Khi nộp, bỏ dòng trống và kiểm tra loại, ngày, độ dài dữ liệu. Bảng UBKT hiển thị danh sách ở chế độ chỉ đọc.
- R01 xét có ít nhất một văn bản có Số, giữ mức và căn cứ hiện có. Đã ghi việc cập nhật theo tháng và xem lại số liệu đã nộp vào phần việc sau của SPEC.

## 2. Kết quả

- PGlite đạt các ca không có văn bản, có hai văn bản, bỏ dòng trống, từ chối loại và ngày sai, giới hạn 20 dòng, cắt chuỗi, ghi chức danh người lập và kết quả R01.
- Kiểm tra kiểu và bản dựng tĩnh đạt. Demo xác nhận chuyển nháp cũ, nộp và xem được hai văn bản tại UBKT.
- Commit triển khai **`64a8d3b`** trên nhánh `feat/bao-cao-tham-dinh-qd225`.
- Ảnh nghiệm thu [Hai dòng văn bản](anh/p13-1.png) và [Bước xem lại trước khi nộp](anh/p13-2.png).

## 3. Chỗ chưa chắc chắn

- Không có. Để đáp ứng yêu cầu ô Loại văn bản tùy chọn và dữ liệu lưu chỉ có hai loại hợp lệ, dòng có dữ liệu nhưng bỏ trống loại được ghi là Kế hoạch.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu cục bộ còn thiếu. Chưa chạy SQL lên Supabase và chưa merge.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 12 – BẮT BUỘC SỐ LIỆU VÀ TÁCH GIÁM SÁT HĐND

Người thực hiện: ChatGPT

## 1. Đã làm

- Ô số mới để trống và chấp nhận số 0. Bấm **Tiếp theo** khi thiếu số liệu sẽ giữ nguyên bước, viền đỏ đúng ô, mở thẻ cuộc đang thu gọn và cuộn đến ô đầu tiên. Hiện **Số phải xem xét kỷ luật** khi **Có vi phạm** lớn hơn 0. Ô văn bản và ngày để trống vẫn qua bước.
- Bỏ chữ tự lưu và placeholder hướng dẫn trên trang nộp. Dùng dấu sao đỏ cho trường bắt buộc. Biểu D tách D1–D3 ở trang nộp và màn UBKT. Nháp mang chủ thể ngoài danh mục được đưa về D1, giữ nội dung cuộc.
- Bổ sung tên chương trình, thông tin quyết định và tên thông báo, giữ cặp trường văn bản cũ. Biểu C chỉ hiện khối mới khi chọn **Chủ trì**. Ghi quyết định vào `docs/SPEC.md`.
- Sửa migration trực tiếp theo phiếu. Luồng nộp từ chối số null ở các ô bắt buộc, số âm và chủ thể HĐND ngoài danh mục. R00 chỉ xét các ô chọn. Biểu D và E chỉ xét R15 và R16.

## 2. Kết quả

- PGlite cục bộ đạt các ca số null, âm, số 0, yêu cầu số theo điều kiện, vai trò trong R00, trường văn bản, chủ thể HĐND và phạm vi R15/R16.
- `npm run typecheck` và `npm run build` đạt. Bản tĩnh được cập nhật ở `bao-cao-ktgs/`. Vite vẫn báo kích thước gói chính và giữ `/config.js` dưới dạng script ngoài bundle.
- Demo đạt thao tác chặn bước, trỏ đến ô thiếu, tự mở thẻ cuộc, đi tiếp khi văn bản trống, giữ cuộc nháp cũ và hiển thị ba nhóm D1–D3 ở cả trang nộp và màn UBKT.
- Commit triển khai, kiểm thử, bản dựng và ảnh **`4dde173`** trên nhánh `feat/bao-cao-tham-dinh-qd225`.

| Ảnh | Nội dung |
| --- | --- |
| [p12-1.png](anh/p12-1.png) | Ô số trống bị chặn, viền đỏ và thông báo. |
| [p12-2.png](anh/p12-2.png) | Bước kế hoạch có ô văn bản trống ở trái, đã chuyển sang bước kiểm tra ở phải. |
| [p12-3.png](anh/p12-3.png) | Ba mục giám sát D1–D3. |
| [p12-4.png](anh/p12-4.png) | Biểu C, vai trò Chủ trì, hiện các trường quyết định. |

## 3. Chỗ chưa chắc chắn

- Không có. Các giá trị số 0 đã lưu trong nháp từ trước được giữ như dữ liệu hiện có.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu cục bộ còn thiếu. Chưa đẩy nhánh, chưa merge và chưa chạy SQL lên Supabase theo phạm vi phiếu.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 10 – RÀ TRƯỜNG DỮ LIỆU UBKTTW

Người thực hiện: ChatGPT

## 1. Đã làm

- Đối chiếu ba bản chuyển chữ về KTGS01, KTGS02, KTGS03 và phần phân quyền với lược đồ, danh mục, biểu nhập A–E và đặc tả nghiệp vụ của dự án.
- Lập tài liệu năm phần theo phiếu, gồm bảng đối chiếu, danh mục giá trị, đề xuất theo biểu, các trường chưa nên thu và các câu hỏi cần quyết.

## 2. Kết quả

- [Tài liệu đối chiếu trường dữ liệu](../doi-chieu-truong-du-lieu.md) có **78 dòng đối chiếu theo màn hình, tương ứng 72 tên trường, mục hoặc thành phần dữ liệu khác nhau**.
- Phân loại **14 Giữ, 5 Thêm, 2 Sửa tên, 57 Bỏ khỏi phạm vi thu mới giai đoạn 1**. Số trường đang có được đề xuất xóa là **0**. Các đề xuất thêm và sửa tên áp dụng có điều kiện cho A–C. D/E tiếp tục dùng trường thống kê hiện có.
- Đã kiểm tra đủ năm phần, số thứ tự và nguồn của các dòng bảng. Đã đối chiếu tên của 78 dòng phần 1 với đoạn gốc trong bản chuyển chữ theo số dòng.

## 3. Chỗ chưa chắc chắn

- Có **05 câu hỏi** cần người dùng quyết ở mục 5 của tài liệu. Bản chữ chưa xác nhận quyền nhập trực tiếp của chi bộ dưới cấp cơ sở, danh mục đầy đủ của một số ô chọn và quy cách chuyển dữ liệu sang hệ thống Trung ương. Tài liệu đánh dấu các điểm này tại những vị trí liên quan.

## 4. Chưa làm được và lý do

- Không có hạng mục tài liệu còn thiếu. Phạm vi thực hiện chỉ gồm tài liệu, không sửa mã hoặc SQL.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 09 – GIAO DIỆN THEO UBKT DASHBOARD

Người thực hiện: ChatGPT

## 1. Đã làm

1. Đổi nhận diện sang Inter, nút xanh, nền khách xám xanh nhạt và nền bảng điều hành trắng ấm. Bỏ màu hồng, gradient và thanh cầu vồng của Phiếu 08.
2. Dùng logo và khối nhận diện trên trang nộp, màn đăng nhập và thanh bên. Trang nộp mở tại ô Đơn vị, dùng thanh tiến độ xanh, dấu tích cho bước hoàn thành, dải nút đáy và bảng hai cột trên màn đã nộp.
3. Cập nhật màn đăng nhập với ô Tài khoản và nút hiện, ẩn mật khẩu.
4. Chuyển ba mục UBKT vào thanh bên. Màn hình dưới 1024 px mở thanh bên bằng nút ba gạch và đóng bằng nút đóng, vùng ngoài thanh hoặc phím Escape. Đầu trang hiển thị đường dẫn, tên mục, kỳ báo cáo, số đơn vị đã nộp và nút xuất Excel theo mục hỗ trợ.
5. Giữ luồng nộp, màn xem lại, bộ lọc, chi tiết báo cáo, sao chép bảng và nội dung hai loại tệp Excel theo chức năng hiện có.

## 2. Kết quả

- `npm run typecheck`, `npm run build` và bản dựng `VITE_DEMO=1` đều thành công. Vite vẫn phát cảnh báo về kích thước gói JavaScript chính.
- Đã rà `web/src`, không còn mã màu hồng `#FF0052` hoặc khai báo gradient.
- Demo đạt ở 1280 px và 390 px. Đã kiểm tra nộp báo cáo, quyền hiển thị của trang đơn vị, hiện và ẩn mật khẩu, điều hướng UBKT, lịch sử nộp, sao chép bảng và hai nút xuất Excel trong đầu trang.
- Đã lưu 12 ảnh. Ảnh mẫu ở bên trái, ảnh demo ở bên phải theo kích thước ghi trong cột. Ảnh mẫu được co theo kích thước khung so sánh.

| Màn hình | 1280 px | 390 px |
| --- | --- | --- |
| Đăng nhập UBKT | [09-dang-nhap-1280.png](anh/09-dang-nhap-1280.png) | [09-dang-nhap-390.png](anh/09-dang-nhap-390.png) |
| Trang nộp bước 1 | [09-buoc-1-1280.png](anh/09-buoc-1-1280.png) | [09-buoc-1-390.png](anh/09-buoc-1-390.png) |
| Bước nhập biểu | [09-nhap-bieu-1280.png](anh/09-nhap-bieu-1280.png) | [09-nhap-bieu-390.png](anh/09-nhap-bieu-390.png) |
| Đã nộp báo cáo | [09-da-nop-1280.png](anh/09-da-nop-1280.png) | [09-da-nop-390.png](anh/09-da-nop-390.png) |
| Tổng hợp nhắc nhở | [09-tong-hop-nhac-nho-1280.png](anh/09-tong-hop-nhac-nho-1280.png) | [09-tong-hop-nhac-nho-390.png](anh/09-tong-hop-nhac-nho-390.png) |
| Danh sách đơn vị | [09-danh-sach-don-vi-1280.png](anh/09-danh-sach-don-vi-1280.png) | [09-danh-sach-don-vi-390.png](anh/09-danh-sach-don-vi-390.png) |

## 3. Chỗ chưa chắc chắn

- Không có.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu demo còn thiếu. Kiểm thử thực hiện cục bộ. SQL giữ nguyên.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 08 – GIAO DIỆN THEO HỆ THỐNG CŨ

Người thực hiện: ChatGPT

## 1. Đã làm

1. Dùng màu, gradient, bo góc và bóng đổ từ CSS tham khảo. Dùng Be Vietnam Pro và logo UBKT có sẵn ở khối tiêu đề, đăng nhập, thanh điều hành và favicon.
2. Trang nộp mở tại **Thông tin báo cáo**. Ô **Đơn vị** tìm được tên có hoặc không dấu, chia đơn vị theo nhóm và hiện chi bộ con thụt vào dưới đảng bộ. Sau khi chọn, giao diện hiện tên đơn vị và biểu A–E.
3. Đưa họ tên, chức danh và số điện thoại lên bước đầu. Chọn **Khác** mở ô ghi chức danh. Phân các mục của biểu vào từng bước, giữ tự lưu nháp theo đơn vị và kỳ. Biểu B chọn có UBKT trong bước Đảng viên, kế hoạch để mở bước Ủy ban kiểm tra. Mục Người lập báo cáo (chức danh) của biểu vẫn giữ riêng với thông tin người nộp theo dữ liệu hiện hành.
4. Thêm thanh tiến độ, nút điều hướng dính đáy, màn xem lại và dấu tích ở màn đã nộp. Ô Mã nộp tiếp tục vận hành theo phản hồi của hàm nộp. Đưa liên kết đăng nhập UBKT xuống chân trang.
5. Đổi giao diện đăng nhập và bảng điều hành theo khung, nền và thẻ của mẫu cũ. Giữ các tab và chức năng tổng hợp nhắc nhở.

## 2. Kết quả

- `npm run typecheck`, `npm run build` và bản dựng `VITE_DEMO=1` đều thành công. Vite vẫn phát cảnh báo về kích thước gói JavaScript chính.
- Demo tại 1280 px và 390 px tìm thành công **Chi bộ khu phố 5** và **Chi bộ 1 – Đảng bộ Trường Tiểu học Phú Mỹ**. Đã nộp cả hai báo cáo, vào UBKT xem lịch sử nộp và kiểm tra không tràn ngang ở các màn nghiệm thu.
- Đã kiểm tra khôi phục nháp sau tải lại, xóa nháp sau nộp, điều hướng theo biểu A–E, bước UBKT có điều kiện và màn xem lại trước khi nộp. Trang đơn vị không hiển thị kết quả thẩm định.
- Đã lưu 12 ảnh. Ảnh tham khảo hệ thống cũ ở bên trái, ảnh demo mới ở bên phải theo khổ ghi trong cột. Với khổ 390 px, ảnh tham khảo được thu từ bản máy tính đã cung cấp.

| Màn hình | 1280 px | 390 px |
| --- | --- | --- |
| Bước 1 – Thông tin báo cáo | [08-buoc-1-1280.png](anh/08-buoc-1-1280.png) | [08-buoc-1-390.png](anh/08-buoc-1-390.png) |
| Bước nhập biểu | [08-nhap-bieu-1280.png](anh/08-nhap-bieu-1280.png) | [08-nhap-bieu-390.png](anh/08-nhap-bieu-390.png) |
| Xem lại, nộp | [08-xem-lai-1280.png](anh/08-xem-lai-1280.png) | [08-xem-lai-390.png](anh/08-xem-lai-390.png) |
| Đã nộp báo cáo | [08-da-nop-1280.png](anh/08-da-nop-1280.png) | [08-da-nop-390.png](anh/08-da-nop-390.png) |
| Đăng nhập UBKT | [08-dang-nhap-1280.png](anh/08-dang-nhap-1280.png) | [08-dang-nhap-390.png](anh/08-dang-nhap-390.png) |
| Bảng điều hành | [08-bang-dieu-hanh-1280.png](anh/08-bang-dieu-hanh-1280.png) | [08-bang-dieu-hanh-390.png](anh/08-bang-dieu-hanh-390.png) |

## 3. Chỗ chưa chắc chắn

- Không có.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu demo còn thiếu. Kiểm thử thực hiện cục bộ. SQL giữ nguyên.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 07 – NỘP BÁO CÁO KHÔNG CẦN TÀI KHOẢN VÀ TỔNG HỢP NHẮC NHỞ

Người thực hiện: ChatGPT

## 1. Đã làm

1. Thay luồng đăng nhập của đơn vị bằng trang nộp chung bốn bước. Bước chọn đơn vị có tìm kiếm theo tên và chọn đảng bộ cấp trên khi nộp cho chi bộ trực thuộc đảng bộ. Chỉ tài khoản UBKT vào được bảng điều hành.
2. Dùng lại biểu A–E. Nháp được giữ trong bộ nhớ và lưu theo đơn vị, kỳ trên trình duyệt. Thông tin người nộp nhập ở bước cuối và gửi qua `tdk_nop_cong_khai`. Ô Mã nộp chỉ hiện sau thông báo tương ứng của hàm. Khi nhận xác nhận thành công, màn hình hiện đơn vị, kỳ, giờ ghi nhận trên trình duyệt, người nộp, số cuộc kiểm tra và giám sát, đồng thời xóa nháp của đơn vị trong kỳ.
3. Thêm tab đầu **Tổng hợp nhắc nhở** với ba mục theo phiếu. Mục I và II đọc view theo kỳ. Mục III đối chiếu danh mục đơn vị với trạng thái nộp. Tính năng sao chép cung cấp cả HTML và văn bản thuần. Tệp Excel có một sheet mỗi mục.
4. Thêm khối **Người nộp** và **Lịch sử nộp** trong báo cáo UBKT. Cập nhật demo với luồng nộp, ghi đè, nhật ký, thẩm định và dữ liệu tổng hợp.
5. Gỡ nút xuất phiếu Word từng đơn vị, mô-đun `phieuThamDinh.ts` và thư viện `docx`. Câu hỏi về xuất phiếu Word cho báo cáo nháp tại Phiếu 02 hết áp dụng theo Quyết định ngày 02/12/2026 ghi trong Phiếu 07.

## 2. Kết quả

- `npm run typecheck`, `npm run build` và bản dựng `VITE_DEMO=1` đều thành công. Vite vẫn phát cảnh báo về kích thước gói JavaScript chính.
- Demo ở cả hai khổ hoàn thành nộp cho Chi bộ khu phố 5, Chi bộ 1 – Đảng bộ Trường Tiểu học Phú Mỹ và Thường trực Hội đồng nhân dân phường. UBKT xem được người nộp và nhật ký của cả ba đơn vị. Đã kiểm tra khôi phục nháp, xóa nháp sau nộp, thông báo thiếu họ tên, khoảng chờ giữa hai lần nộp, ghi đè và trường hợp báo cáo đã được xác nhận.
- Đã kiểm tra nhánh yêu cầu mã nộp và từ chối đọc dữ liệu nghiệp vụ khi chưa đăng nhập trong demo. Trang nộp không hiển thị kết quả thẩm định. Tab tổng hợp có đủ ba mục, sao chép được ba bảng HTML và xuất được ba sheet Excel với đúng bốn cột.
- Đã lưu 10 ảnh nghiệm thu:

| Màn hình | 1280 px | 390 px |
| --- | --- | --- |
| Bước 1 – Chọn loại hình | [07-buoc-1-1280.png](anh/07-buoc-1-1280.png) | [07-buoc-1-390.png](anh/07-buoc-1-390.png) |
| Bước 3 – Nhập biểu | [07-buoc-3-1280.png](anh/07-buoc-3-1280.png) | [07-buoc-3-390.png](anh/07-buoc-3-390.png) |
| Bước 4 – Người nộp | [07-buoc-4-1280.png](anh/07-buoc-4-1280.png) | [07-buoc-4-390.png](anh/07-buoc-4-390.png) |
| Đã nộp báo cáo | [07-da-nop-1280.png](anh/07-da-nop-1280.png) | [07-da-nop-390.png](anh/07-da-nop-390.png) |
| Tổng hợp nhắc nhở | [07-tong-hop-nhac-nho-1280.png](anh/07-tong-hop-nhac-nho-1280.png) | [07-tong-hop-nhac-nho-390.png](anh/07-tong-hop-nhac-nho-390.png) |

## 3. Chỗ chưa chắc chắn

- View `tdk_tong_hop_nhac_nho` đếm theo mã đơn vị nhưng danh sách tại mục I và II gộp theo tên. Nếu nhiều chi bộ trùng tên cùng thuộc một nội dung nhắc nhở, số đơn vị có thể lớn hơn số tên hiển thị. Đề nghị Claude xem xét bổ sung tên đảng bộ cấp trên vào view để phân biệt các chi bộ trùng tên. Mục III đã kèm tên cấp trên cho chi bộ trực thuộc đảng bộ.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu demo còn thiếu. Kiểm thử thực hiện cục bộ bằng dữ liệu demo theo phiếu. SQL giữ nguyên.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 02 – PHIẾU THẨM ĐỊNH TỪNG ĐƠN VỊ (WORD)

Người thực hiện: ChatGPT

## 1. Đã làm

- Thêm nút **Xuất phiếu thẩm định (Word)** trong màn hình UBKT mở báo cáo của từng đơn vị. Màn hình đơn vị không hiện nút. Tệp được tạo trong trình duyệt bằng thư viện npm `docx`.
- Tách phần dựng tệp vào `web/src/phieuThamDinh.ts`. Phiếu dùng khổ A4, Times New Roman 14, tiêu đề hai cột, địa danh và ngày xuất theo giờ Việt Nam, tên kỳ báo cáo, tên đơn vị và vị trí ký **T/M ỦY BAN KIỂM TRA**.
- Trình bày đủ bốn bước cho mỗi lỗi hoặc cảnh báo. Căn cứ nguyên văn lấy từ dữ liệu khi xuất. Nếu chưa có nguyên văn, dùng căn cứ tóm tắt kèm dòng chữ theo mẫu. R02 và R03 dùng câu dành cho cảnh báo.
- Với mục gắn với một cuộc, phiếu lấy hình thức, nội dung danh mục, loại hoặc số lượng đối tượng và thời gian từ báo cáo. Với mục áp dụng chung cho báo cáo, phiếu dùng số liệu tổng hợp, thông tin kế hoạch hoặc ngày nộp tùy mục. Nhận định cuối phiếu lấy nội dung đã lưu của cán bộ thẩm định.

## 2. Kết quả

- `npm run typecheck`, `npm run build` và bản dựng `VITE_DEMO=1` đều thành công. Vite vẫn phát cảnh báo về kích thước gói chính. Mô-đun xuất Word chỉ tải khi dùng nút xuất.
- Vai UBKT xuất được `Phieu_tham_dinh_CB016_2026-N.docx` cho **Chi bộ khu phố 3** với R02, R03 và `Phieu_tham_dinh_TT008_2026-N.docx` cho **Đảng bộ Trường THPT Ngô Quyền** với R11, R17. Đã đối chiếu thứ tự bốn bước, căn cứ tóm tắt và câu nhận xét theo mức. Hai phiếu đều hiển thị đủ trong một trang Word.
- Đã kiểm tra thêm báo cáo không có lỗi, cảnh báo, nhận định đã lưu và căn cứ nguyên văn có xuống dòng bằng dữ liệu demo. Vai đơn vị không thấy nút xuất.

## 3. Chỗ chưa chắc chắn

- Đề nghị Claude xác nhận cách xử lý báo cáo nháp chưa có kết quả thẩm định. Phiếu giao việc quy định một câu chung khi danh sách lỗi và cảnh báo trống, nên hiện chức năng xuất áp dụng câu đó khi dữ liệu trả về danh sách trống.

## 4. Chưa làm được và lý do

- Không có.

---


# PHIẾU NỘP KẾT QUẢ – PHIẾU 06 – HOÀN THIỆN GIAO DIỆN

Người thực hiện: ChatGPT

## 1. Đã làm

1. Tách `Field`, `Section`, `StatusPill`, `Kpi` vào `web/src/ui/` và dùng lại trong biểu nhập, thẻ cuộc và bảng điều hành. Giữ tên trường và thứ tự các mục của biểu.
2. Thu gọn thẻ đã đủ dữ liệu tóm tắt thành một dòng gồm số thứ tự, hình thức, nội dung, đối tượng và thời gian. Thẻ mới mở sẵn. Đơn vị mở lại bằng nút **Sửa**.
3. Màn hình UBKT hiển thị báo cáo chỉ đọc và cột thẩm định dính khi cuộn từ 1.100 px. Trên màn hình hẹp, các phần xếp dọc. Cột thẩm định có tổng số lỗi, cảnh báo, danh sách kèm căn cứ, ô nhận định và ba nút xử lý. Mục có cuộc tương ứng cuộn đến và mở thẻ cuộc đó.
4. Thêm bộ lọc **Chỉ đơn vị có lỗi**, nhóm theo cấp trên có thể thu gọn và khối **Theo biểu** thống kê số đơn vị, đã nộp, có lỗi của từng biểu A–E. Số đã nộp tính cả báo cáo đang chờ thẩm định, đã trả lại và đã đạt như chỉ số tổng hợp hiện hành.
5. Dùng khung xương trong lúc tải phiên đăng nhập, dữ liệu ban đầu, biểu báo cáo và bảng điều hành.
6. Cập nhật demo để cảnh báo nộp sau hạn chỉ xét báo cáo có ngày nộp. Việc nộp báo cáo vẫn thực hiện qua luồng hiện hành.

## 2. Kết quả

- `npm run typecheck` và `npm run build` chạy thành công. Bản dựng `VITE_DEMO=1` cũng chạy thành công. Vite cảnh báo kích thước gói JavaScript vượt 500 kB sau khi nén mã.
- Kiểm tra demo bằng Chrome ở 1.280 px và 390 px. Vai đơn vị của cả năm biểu A–E không thấy lỗi, cảnh báo hoặc căn cứ. Vai Chi bộ Khu phố 1 nộp được báo cáo mẫu có kết quả thẩm định.
- Ở cả hai kích thước, vai UBKT mở Chi bộ Khu phố 1 thấy **1 lỗi, 2 cảnh báo**. Bấm **R08** cuộn đến và mở **Cuộc kiểm tra 1**. Đã kiểm tra thao tác mở, thu gọn thẻ, mở, thu gọn nhóm cấp trên, lọc đơn vị có lỗi và số liệu theo năm biểu.
- Đã lưu tám ảnh nghiệm thu:

| Màn hình | 1.280 px | 390 px |
| --- | --- | --- |
| Đăng nhập | [dang-nhap-1280.png](anh/dang-nhap-1280.png) | [dang-nhap-390.png](anh/dang-nhap-390.png) |
| Đơn vị nhập | [don-vi-nhap-1280.png](anh/don-vi-nhap-1280.png) | [don-vi-nhap-390.png](anh/don-vi-nhap-390.png) |
| Bảng điều hành | [bang-dieu-hanh-1280.png](anh/bang-dieu-hanh-1280.png) | [bang-dieu-hanh-390.png](anh/bang-dieu-hanh-390.png) |
| UBKT mở báo cáo | [ubkt-mo-bao-cao-1280.png](anh/ubkt-mo-bao-cao-1280.png) | [ubkt-mo-bao-cao-390.png](anh/ubkt-mo-bao-cao-390.png) |

## 3. Chỗ chưa chắc chắn

- Phiếu chưa liệt kê từng trường dùng để xác định thẻ “đã điền đủ”. Giao diện dùng hình thức, ngày bắt đầu và các trường nhận diện nội dung, đối tượng theo từng biểu. Với Biểu C, thẻ còn cần vai trò. Đây là điều kiện trình bày của thẻ, không phải điều kiện nộp.

## 4. Chưa làm được và lý do

- Không có hạng mục nghiệm thu nào còn thiếu. Đề nghị Claude xác nhận tiêu chí thu gọn nêu tại mục 3 khi nghiệm thu.








