# Đối chiếu trường dữ liệu KT-GS của UBKT Trung ương với biểu A–E

Ngày rà soát 02/12/2026. Đối chiếu màn hình và trường mô tả trong ba bản chuyển chữ người dùng cung cấp. Số sau tên tệp là số dòng của bản chuyển chữ tại `docs/tham-khao-ubkttw/`. Tên có chữ hoa, dấu và khoảng cách theo cách ghi ở nguồn. Nếu bản chữ chỉ mô tả thành phần nhập liệu hoặc nhóm trường, bảng ghi rõ tại cột kiểu. “Tài liệu không nêu” gồm cả trường hợp nguồn chỉ nói ô có dấu (*) là bắt buộc nhưng phần chữ không cho biết ô nào có dấu. Kiểu “Văn bản”, “Ngày” hoặc “Ô chọn” mô tả cách nhập, không khẳng định kiểu cột Trung ương.

## 1. Bảng đối chiếu trường dữ liệu

**Phạm vi phân quyền.** Bản mô phỏng mô tả cấp cơ sở là UBKT đảng ủy xã, phường, đặc khu. Cán bộ, kiểm tra viên cập nhật hồ sơ và công việc được phân công. Người được giao báo cáo thống kê làm báo cáo của cấp mình. Quyền “Xử lý” và “Tra cứu” gắn theo vai trò, theo phân hệ. Quyền xem hồ sơ cấp dưới cần mở riêng. Với đoàn, quyền chỉ hiệu lực trong hồ sơ được giao. Bản chữ chưa nêu vai nhập trực tiếp cho từng chi bộ hoặc tổ chức đảng dưới cấp cơ sở. Mô phỏng còn nêu ví dụ cấp cơ sở chưa dùng phân hệ kỳ họp và giám sát thường xuyên. Vì vậy các màn KTGS01–03 là nguồn đối chiếu dữ liệu, chưa xác nhận quyền triển khai cho từng đơn vị nộp ở Tân Mỹ. [02.2-mo-phong.txt: 267–272, 289–316, 331–364, 1905–1909; 02.4-huong-dan-gon.txt: 186–190, 308–314, 489–505]

Trong bảng, “Giữ” có thể là giữ cột địa phương có nghĩa gần. “Thêm” và “Sửa tên” được cụ thể hóa ở mục 3. “Bỏ” là đề xuất loại khỏi phạm vi thu mới ở giai đoạn 1. Các dòng “Bỏ” có cột gần nghĩa vẫn giữ cột thống kê hiện có. Không đề xuất xóa cột hiện hành. Quy trình nộp chung không cần tài khoản và thẩm định chỉ hiện cho UBKT thực hiện theo đặc tả địa phương. [docs/SPEC.md: 14–24; supabase/01_schema.sql: 58–110; web/src/ReportForm.tsx: 159–230; web/src/ActivityCard.tsx: 69–142]

### Chương trình KT-GS và kế hoạch công tác

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | KTGS01 — Đề xuất (5) | Hình thức | Nhập trực tiếp; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Chưa cần phân loại chương trình để thẩm định số cuộc. | 02.2-mo-phong.txt: 823–825 |
| 2 | KTGS01 — Đề xuất (5) | Năm | Nhập trực tiếp | Tài liệu không nêu | tdk_reports.period_id → tdk_periods.tu_ngay | Giữ | Suy ra năm từ kỳ khi kỳ nằm trong một năm; không nhập lần hai. | 02.2-mo-phong.txt: 823–825 |
| 3 | KTGS01 — Đề xuất (5) | Tên chương trình | Văn bản | Tài liệu không nêu | Chưa có | Thêm | Giữ tên văn bản chương trình nếu đơn vị đã ban hành; số kế hoạch không thay cho tên. | 02.2-mo-phong.txt: 823–825 |
| 4 | KTGS01 — Đề xuất (5) | Nội dung giới thiệu | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không cần thu phần lời dẫn. | 02.2-mo-phong.txt: 823–825 |
| 5 | KTGS01 — Tổng hợp (32) | Cơ quan ban hành | Nhập trực tiếp; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.unit_id (chỉ là đơn vị báo cáo) | Bỏ | Chưa mở ô riêng; chỉ tái sử dụng đơn vị khi đã xác nhận cùng cơ quan ban hành. | 02.2-mo-phong.txt: 1062–1065 |
| 6 | KTGS01 — Tổng hợp (32) | Chọn chương trình thay thế/bổ sung | Chọn chương trình đã ban hành | Tài liệu không nêu | Chưa có | Bỏ | Quan hệ phiên bản văn bản thuộc quản lý chương trình. | 02.2-mo-phong.txt: 1062–1066 |
| 7 | KTGS01 — Ký giấy (59) | số | Số văn bản; nhãn ô: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.kh_so (số kế hoạch) | Giữ | Giữ số kế hoạch địa phương; không tự coi là số chương trình. | 02.2-mo-phong.txt: 1305–1308 |
| 8 | KTGS01 — Ký giấy (59) | ngày ký | Ngày; nhãn ô: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.kh_ngay (ngày kế hoạch) | Giữ | Giữ ngày kế hoạch địa phương; tách nghĩa ngày của chương trình. | 02.2-mo-phong.txt: 1305–1308 |
| 9 | KTGS01 — Kế hoạch công tác (68) | Tên kế hoạch làm việc | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Đây là kế hoạch công tác liên kết chương trình; không tự đồng nhất với kế hoạch KT-GS năm. | 02.2-mo-phong.txt: 1384–1387 |
| 10 | KTGS01 — Kế hoạch công tác (68) | Tên chương trình công tác | Chọn chương trình công tác | Tài liệu không nêu | Chưa có | Bỏ | Chưa lập danh mục liên kết chương trình và kế hoạch công tác trong giai đoạn 1. | 02.2-mo-phong.txt: 1384–1387 |
| 11 | KTGS01 — Kế hoạch công tác (68) | Ngày ban hành kế hoạch làm việc | Ngày | Tài liệu không nêu | tdk_reports.kh_ngay (tương ứng gần) | Giữ | Giữ ngày kế hoạch hiện có; cần xác định cùng loại văn bản khi chuyển. | 02.2-mo-phong.txt: 1384–1387 |
| 12 | KTGS01 — Theo dõi (77) | Thời hạn hoàn thành | Loại và thời gian hoàn thành; “Có thời hạn kết thúc”, “Không có thời hạn kết thúc” | Tài liệu không nêu | Chưa có | Bỏ | Không thu thời hạn từng nhiệm vụ công tác ở biểu thống kê. | 02.2-mo-phong.txt: 1466–1468 |
| 13 | KTGS01 — Theo dõi (77) | Định kỳ báo cáo | Nhập; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.period_id (chỉ là kỳ báo cáo địa phương) | Bỏ | Không dùng kỳ nộp để gán định kỳ của từng nhiệm vụ. | 02.2-mo-phong.txt: 1466–1468 |

### Cuộc kiểm tra

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 14 | KTGS02 — Quyết định KTGS (16) | Tên văn bản, tài liệu | Văn bản | Tài liệu không nêu | Chưa có | Thêm | Tên quyết định là dữ kiện nhận diện cuộc khi đối chiếu văn bản. | 02.2-mo-phong.txt: 1647–1650 |
| 15 | KTGS02 — Quyết định KTGS (16) | Cơ quan ban hành | Ví dụ: Ủy ban Kiểm tra Trung ương | Tài liệu không nêu | tdk_activities.chu_the; tdk_reports.unit_id (tương ứng gần) | Giữ | Giữ riêng chủ thể và đơn vị báo cáo; xác nhận cơ quan ký khi chuyển. | 02.2-mo-phong.txt: 1647–1650 |
| 16 | KTGS02 — Quyết định KTGS (16) | Phòng ban đề xuất | Vụ chủ trì trong mô phỏng | Tài liệu không nêu | Chưa có | Bỏ | Thuộc phân công nội bộ, không phải đơn vị, chủ thể báo cáo. | 02.2-mo-phong.txt: 1647–1650 |
| 17 | KTGS02 — Quyết định KTGS (17) | Loại kiểm tra | Ô chọn; danh mục đầy đủ: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.hinh_thuc; tdk_activities.loai_hd | Sửa tên | Đổi nhãn riêng trên thẻ kiểm tra; giữ mã và phân quyền theo chủ thể. | 02.2-mo-phong.txt: 1657–1659 |
| 18 | KTGS02 — Quyết định KTGS (17) | Loại cấp kiểm tra | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không suy ra giá trị chỉ từ Biểu A/B/C hoặc cấp trực thuộc. | 02.2-mo-phong.txt: 1657–1659 |
| 19 | KTGS02 — Quyết định KTGS (17) | Số quyết định KTGS | Văn bản | Để trống trước ký; nhập sau khi ký | tdk_activities.so_vb (gộp quyết định/kế hoạch) | Thêm | Tách số quyết định khỏi ô gộp; không suy loại từ dữ liệu cũ. | 02.2-mo-phong.txt: 1657–1659 |
| 20 | KTGS02 — Quyết định KTGS (17) | Ngày kí ban hành | Ngày | Để trống trước ký; nhập sau khi ký | tdk_activities.ngay_vb (ngày của ô gộp) | Thêm | Tách ngày ký quyết định, tránh ghép với số kế hoạch. | 02.2-mo-phong.txt: 1657–1659 |
| 21 | KTGS02 — Đối tượng (18) | số căn cước công dân | Định danh tra cứu từng đảng viên; nhãn ô: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Biểu địa phương chỉ cần loại, chức danh và số lượng. | 02.2-mo-phong.txt: 1665–1667 |
| 22 | KTGS02 — Đối tượng (18) | mã tổ chức đảng | Định danh tra cứu từng tổ chức đảng; nhãn ô: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.doi_tuong_mo_ta (chỉ mô tả) | Bỏ | Hoãn thu mã đối tượng đến khi có danh mục được phép sử dụng; không lấy mã đơn vị báo cáo thay. | 02.2-mo-phong.txt: 1665–1667 |
| 23 | KTGS02 — Thành viên đoàn (19) | Vị trí trong đoàn | trưởng đoàn, phó trưởng đoàn, thư ký đoàn, thành viên | Tài liệu không nêu | Chưa có | Bỏ | Không phải Vai trò Chủ trì/Tham gia của Biểu C. | 02.2-mo-phong.txt: 1674–1676 |
| 24 | KTGS02 — Nhận xét đoàn (123) | Tên cuộc kiểm tra | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Ở màn hình nhận xét đoàn; ưu tiên lấy tên quyết định để nhận diện cuộc. | 02.2-mo-phong.txt: 2583–2585 |
| 25 | KTGS02 — Nhận xét đoàn (123) | Nội dung nhận xét, đánh giá chung | Văn bản | Tài liệu không nêu | tdk_reports.nhan_dinh (khác nghĩa) | Bỏ | Nhận định của UBKT về báo cáo khác đánh giá công việc của đoàn. | 02.2-mo-phong.txt: 2583–2585 |
| 26 | KTGS02 — Nhận xét đoàn (123) | Kết luận | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không thu kết luận nhận xét thành viên đoàn trong biểu thống kê. | 02.2-mo-phong.txt: 2583–2585 |

### Cuộc giám sát chuyên đề và trường dùng chung với kiểm tra

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 27 | KTGS02 — Kế hoạch KTGS (26), kiểm tra/giám sát chuyên đề | Loại nội dung kiểm tra | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.noi_dung_ma (tương ứng gần) | Giữ | Giữ mã danh mục địa phương, chưa khẳng định tương đương mã Trung ương. | 02.2-mo-phong.txt: 1734–1737 |
| 28 | KTGS02 — Kế hoạch KTGS (26), kiểm tra/giám sát chuyên đề | Phân loại nội dung | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Chưa có giá trị đối chiếu; tránh thêm lớp phân loại tự đặt. | 02.2-mo-phong.txt: 1734–1737 |
| 29 | KTGS02 — Kế hoạch KTGS (26), kiểm tra/giám sát chuyên đề | Nội dung kiểm tra, giám sát | Tên khu vực; nhập nội dung theo đối tượng | Tài liệu không nêu | tdk_activities.noi_dung_ma; tdk_activities.noi_dung_mo_ta | Giữ | Giữ danh mục và mô tả; hiện báo cáo theo cuộc nên chỉ chuyển được ở độ chi tiết đó. | 02.2-mo-phong.txt: 1734–1737 |
| 30 | KTGS02 — Kế hoạch KTGS (27), kiểm tra/giám sát chuyên đề | Ngày bắt đầu | Ngày | Tài liệu không nêu | tdk_activities.tu_ngay | Sửa tên | Đổi nhãn Từ ngày; giữ cột và dữ liệu. | 02.2-mo-phong.txt: 1744–1746 |
| 31 | KTGS02 — Kế hoạch KTGS (27), kiểm tra/giám sát chuyên đề | Thời gian thực hiện (ngày) | Số ngày | Tài liệu không nêu | tdk_activities.tu_ngay; tdk_activities.den_ngay (chỉ là mốc) | Bỏ | Chưa rõ cách tính ngày; giữ Đến ngày, không tự quy đổi. | 02.2-mo-phong.txt: 1744–1746 |
| 32 | KTGS02 — Kế hoạch KTGS (27), kiểm tra/giám sát chuyên đề | Thời gian làm việc tại địa phương (ngày) | Số ngày | Tài liệu không nêu | Chưa có | Bỏ | Theo dõi phương án làm việc của đoàn; ngoài biểu tổng hợp. | 02.2-mo-phong.txt: 1744–1746 |
| 33 | KTGS02 — Phương pháp tiến hành (28) | Kết quả | Ô chọn loại văn bản kết quả; giá trị: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Khác số đếm kết quả thực hiện tốt, hạn chế hoặc có vi phạm. | 02.2-mo-phong.txt: 1752–1754 |
| 34 | KTGS02 — Báo cáo kết quả (97), kiểm tra/giám sát chuyên đề | Tên Báo cáo kết quả kiểm tra, giám sát | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Giai đoạn 1 ưu tiên nhận diện quyết định và thông báo đã ban hành. | 02.2-mo-phong.txt: 2344–2347 |
| 35 | KTGS02 — Báo cáo kết quả (97) | Ngày văn bản | Ngày | Tài liệu không nêu | Chưa có | Bỏ | Ngày văn bản báo cáo kết quả khác ngày thông báo và ngày quyết định. | 02.2-mo-phong.txt: 2344–2347 |
| 36 | KTGS02 — Báo cáo kết quả (97) | Địa điểm | Văn bản; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Chưa cần địa điểm để thẩm định nội dung, đối tượng và số cuộc. | 02.2-mo-phong.txt: 2344–2347 |
| 37 | KTGS02 — Báo cáo kết quả (97) | Kiểm tra đảng viên | Tên mục; kết quả theo từng đối tượng; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.so_dv; tdk_activities.kq_tot; tdk_activities.kq_han_che; tdk_activities.kq_vi_pham | Giữ | Giữ số tổng hợp, không tạo hồ sơ định danh từng đảng viên. | 02.2-mo-phong.txt: 2344–2347 |
| 38 | KTGS02 — Báo cáo kết quả (97) | Kiểm tra tổ chức đảng | Tên mục; kết quả theo từng đối tượng; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.so_to_chuc và các cột tdk_activities.kq_tot, tdk_activities.kq_han_che, tdk_activities.kq_vi_pham | Giữ | Số kết quả hiện là tổng theo cuộc; không tách kết quả từng đối tượng từ tổng. | 02.2-mo-phong.txt: 2344–2347 |

### Giám sát thường xuyên và hồ sơ địa bàn

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 39 | KTGS03 — Hồ sơ địa bàn (2) | địa bàn | Chọn từ danh sách được phân công; nhãn ô: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.unit_id (khác nghĩa) | Bỏ | Đơn vị nộp khác địa bàn được giao theo dõi. | 02.2-mo-phong.txt: 2725–2727 |
| 40 | KTGS03 — Hồ sơ địa bàn (4) | Số văn bản | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Các số văn bản của cuộc không phải số tài liệu hồ sơ địa bàn. | 02.2-mo-phong.txt: 2744–2747 |
| 41 | KTGS03 — Hồ sơ địa bàn (4) | Tên văn bản | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Thuộc kho văn bản địa bàn. | 02.2-mo-phong.txt: 2744–2747 |
| 42 | KTGS03 — Hồ sơ địa bàn (4) | Năm ban hành | Năm | Tài liệu không nêu | Chưa có | Bỏ | Không dùng năm báo cáo thay năm của tài liệu. | 02.2-mo-phong.txt: 2744–2747 |
| 43 | KTGS03 — Hồ sơ địa bàn (4) | Loại văn bản | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Thuộc phân loại tài liệu địa bàn. | 02.2-mo-phong.txt: 2744–2747 |
| 44 | KTGS03 — Hồ sơ địa bàn (4) | Tên đề mục | Ô chọn; có tám nhóm hồ sơ, tên đầy đủ của từng giá trị ô chọn: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không dựng cấu trúc hồ sơ địa bàn ở giai đoạn 1. | 02.2-mo-phong.txt: 2733–2747 |
| 45 | KTGS03 — Hồ sơ địa bàn (4) | File biên bản đính kèm | Tệp PDF; tài liệu không mật | Tài liệu không nêu | Chưa có | Bỏ | Không thu tệp hồ sơ qua trang nộp công khai. | 02.2-mo-phong.txt: 2744–2747 |
| 46 | KTGS03 — Khai thác báo cáo (6) | Tên báo cáo | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Đây là tên báo cáo khai thác địa bàn, khác kỳ và đơn vị của biểu địa phương. | 02.2-mo-phong.txt: 2763–2765 |
| 47 | KTGS03 — Nhiệm vụ giám sát (7) | Tên nhiệm vụ | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Chưa quản lý cây nhiệm vụ chính và nhiệm vụ con. | 02.2-mo-phong.txt: 2772–2783 |
| 48 | KTGS03 — Nhiệm vụ giám sát (7) | Nội dung nhiệm vụ | Văn bản | Tài liệu không nêu | tdk_activities.noi_dung_mo_ta (tương ứng gần) | Giữ | Giữ mô tả giám sát thường xuyên địa phương; chưa coi là bản ghi nhiệm vụ Trung ương. | 02.2-mo-phong.txt: 2772–2775 |
| 49 | KTGS03 — Nhiệm vụ giám sát (7) | Hình thức | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.hinh_thuc (tương ứng gần) | Giữ | Giữ nhãn Giám sát thường xuyên, không đồng nhất hai danh mục. | 02.2-mo-phong.txt: 2772–2775 |
| 50 | KTGS03 — Nhiệm vụ giám sát (7) | Loại | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không tự lấy loại hoạt động địa phương làm loại nhiệm vụ Trung ương. | 02.2-mo-phong.txt: 2772–2775 |
| 51 | KTGS03 — Nhiệm vụ giám sát (7) | Thời gian hoàn thành | Ô chọn; kiểu cụ thể: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.den_ngay (mốc của cuộc) | Bỏ | Ngày kết thúc cuộc không thay cho hạn nhiệm vụ. | 02.2-mo-phong.txt: 2772–2775 |
| 52 | KTGS03 — Tạo lập chỉ tiêu (11) | Mã chỉ tiêu định lượng | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không dựng danh mục chỉ tiêu trên biểu báo cáo. | 02.2-mo-phong.txt: 2810–2814 |
| 53 | KTGS03 — Tạo lập chỉ tiêu (11) | Tên chỉ tiêu định lượng | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không thu chỉ tiêu quản trị ở trang công khai. | 02.2-mo-phong.txt: 2810–2814 |
| 54 | KTGS03 — Tạo lập chỉ tiêu (11) | Loại chỉ tiêu | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Phân loại thuộc phân hệ chỉ tiêu. | 02.2-mo-phong.txt: 2810–2814 |
| 55 | KTGS03 — Tạo lập chỉ tiêu (11) | Đơn vị tính | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Phụ thuộc bộ chỉ tiêu được cấu hình. | 02.2-mo-phong.txt: 2810–2814 |
| 56 | KTGS03 — Tạo lập chỉ tiêu (11) | Tình trạng sử dụng | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Trạng thái quản trị chỉ tiêu, khác trạng thái nộp. | 02.2-mo-phong.txt: 2810–2814 |
| 57 | KTGS03 — Tạo lập chỉ tiêu (11) | Tổ chức Đảng/Đảng viên | Ô chọn đối tượng áp dụng; giá trị chi tiết: Tài liệu không nêu | Tài liệu không nêu | tdk_activities.doi_tuong_loai (khác đối tượng áp dụng chỉ tiêu) | Bỏ | Không lấy loại đối tượng cuộc để thiết lập chỉ tiêu. | 02.2-mo-phong.txt: 2810–2814 |
| 58 | KTGS03 — Tạo lập chỉ tiêu (11) | Định kỳ | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không gán kỳ nộp báo cáo cho chỉ tiêu Trung ương. | 02.2-mo-phong.txt: 2810–2814 |
| 59 | KTGS03 — Tạo lập chỉ tiêu (11) | Công thức | Chọn chỉ tiêu nguồn | Tài liệu không nêu | Chưa có | Bỏ | Cấu hình nghiệp vụ nội bộ Trung ương. | 02.2-mo-phong.txt: 2810–2814 |
| 60 | KTGS03 — Kịch bản cảnh báo (18) | Tên kịch bản | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không thu tên kịch bản qua biểu đơn vị. | 02.2-mo-phong.txt: 2878–2881 |
| 61 | KTGS03 — Kịch bản cảnh báo (18) | Ngày áp dụng | Ngày | Tài liệu không nêu | Chưa có | Bỏ | Không thu ngày áp dụng kịch bản. | 02.2-mo-phong.txt: 2878–2881 |
| 62 | KTGS03 — Kịch bản cảnh báo (18) | Đối tượng cảnh báo | Kiểu, danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Khác đối tượng kiểm tra, giám sát trong biểu. | 02.2-mo-phong.txt: 2878–2881 |
| 63 | KTGS03 — Kịch bản cảnh báo (18) | Nội dung cảnh báo | Kiểu: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không dùng kết quả thẩm định địa phương thay cho kịch bản. | 02.2-mo-phong.txt: 2878–2881 |
| 64 | KTGS03 — Kịch bản cảnh báo (18) | Định kỳ | Kiểu, danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Thuộc chu kỳ chạy của kịch bản. | 02.2-mo-phong.txt: 2878–2881 |
| 65 | KTGS03 — Dữ liệu theo từng kỳ (26) | Kỳ dữ liệu | Kỳ do hệ thống thu thập | Hệ thống thực hiện | tdk_reports.period_id (khác nghĩa) | Bỏ | Không tổng hợp chỉ tiêu từ kỳ báo cáo địa phương. | 02.2-mo-phong.txt: 2949–2962 |
| 66 | KTGS03 — Dữ liệu theo từng kỳ (26) | Trạng thái | “Hoàn thành”, “Đang xử lý” | Hệ thống thực hiện | tdk_reports.trang_thai (khác nghĩa) | Bỏ | Trạng thái xử lý dữ liệu chỉ tiêu khác trạng thái nộp, thẩm định. | 02.2-mo-phong.txt: 2959–2962 |
| 67 | KTGS03 — Dữ liệu theo từng kỳ (26) | Thông tin dữ liệu | Tỷ lệ dữ liệu đã thu thập | Hệ thống thực hiện | Chưa có | Bỏ | Chỉ tiêu tự sinh, không yêu cầu đơn vị nhập. | 02.2-mo-phong.txt: 2959–2962 |



### Kết luận và thông báo

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 68 | KTGS02 — Thông báo kết luận (107) | Tên thông báo kết luận kiểm tra, giám sát | Văn bản | Tài liệu không nêu | Chưa có | Thêm | Nhận diện thông báo đã ban hành khi có; giữ số, ngày riêng. | 02.2-mo-phong.txt: 2441–2445 |
| 69 | KTGS02 — Thông báo kết luận (107) | Cơ quan ban hành | Danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.unit_id; tdk_activities.chu_the (chỉ tương ứng gần) | Bỏ | Chưa thu cơ quan ban hành độc lập; không mặc định bằng chủ thể cuộc. | 02.2-mo-phong.txt: 2441–2445 |
| 70 | KTGS02 — Thông báo kết luận (107) | Yêu cầu/ kiến nghị (đề nghị) | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không thu toàn văn kết luận; số kiến nghị D/E là thống kê khác phạm vi. | 02.2-mo-phong.txt: 2441–2445 |
| 71 | KTGS02 — Thông báo kết luận (108) | số | Số văn bản; nhãn ô: Tài liệu không nêu | Ký giấy: cập nhật sau ký | tdk_activities.tb_so | Giữ | Giữ số thông báo của cuộc, không điền nếu chưa có văn bản. | 02.2-mo-phong.txt: 2452–2456 |
| 72 | KTGS02 — Thông báo kết luận (108) | ngày | Ngày văn bản; nhãn ô: Tài liệu không nêu | Ký giấy: cập nhật sau ký | tdk_activities.tb_ngay | Giữ | Giữ ngày thông báo, không thay bằng ngày kết thúc cuộc. | 02.2-mo-phong.txt: 2452–2456 |

### Xem xét và thi hành kỷ luật

| STT | Quy trình, màn hình | Tên trường như Trung ương ghi | Kiểu, danh mục giá trị | Bắt buộc ở Trung ương? | Trường tương ứng hiện có | Đề xuất | Lý do | Nguồn |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 73 | KTGS02 — Thi hành kỷ luật (115) | tên văn bản | Văn bản; nhãn ô: Tài liệu không nêu | Có, tài liệu chỉ rõ ô có dấu (*) | Chưa có | Bỏ | Tên quyết định kỷ luật thuộc hồ sơ vụ việc, ngoài thống kê giai đoạn 1. | 02.2-mo-phong.txt: 2514–2517 |
| 74 | KTGS02 — Thi hành kỷ luật (115) | Cơ quan ban hành | Ô chọn; danh mục: Tài liệu không nêu | Tài liệu không nêu | Chưa có | Bỏ | Không suy cơ quan có thẩm quyền kỷ luật từ đơn vị báo cáo. | 02.2-mo-phong.txt: 2514–2517 |
| 75 | KTGS02 — Thi hành kỷ luật (115) | Ngày tạo văn bản | Ngày | Tài liệu không nêu | Chưa có | Bỏ | Ngày tạo dự thảo khác ngày ký, không cần thu để đếm kết quả. | 02.2-mo-phong.txt: 2514–2517 |
| 76 | KTGS02 — Thi hành kỷ luật (115) | hình thức kỷ luật | Nhập theo từng đảng viên, tổ chức đảng; danh mục: Tài liệu không nêu | Tài liệu không nêu | tdk_reports.ky_luat_chi_tiet; tdk_reports.so_ky_luat (tổng hợp) | Giữ | Giữ tổng hợp địa phương; chưa chuẩn hóa mã khi chưa có danh mục nguồn. | 02.2-mo-phong.txt: 2514–2517 |
| 77 | KTGS02 — Hồ sơ kép (130) | Tên hồ sơ | Văn bản | Tài liệu không nêu | Chưa có | Bỏ | Không lập hồ sơ kép trong trang báo cáo. | 02.2-mo-phong.txt: 2645–2647 |
| 78 | KTGS02 — Hồ sơ kép (130) | Chọn đối tượng trong QĐKTGS | Chọn đối tượng tự nhận hình thức kỷ luật | Tài liệu không nêu | tdk_activities.so_xem_xet_kl (chỉ tổng số) | Bỏ | Giữ số phải xem xét; không tạo liên kết tới danh sách cá nhân. | 02.2-mo-phong.txt: 2645–2647 |

## 2. Danh mục giá trị và mức tương ứng

| Nhóm | Giá trị hoặc cách phân loại trong tài liệu Trung ương | Hiện có ở phường | Tương ứng và lưu ý | Nguồn |
| --- | --- | --- | --- | --- |
| Hình thức của chương trình, nhiệm vụ giám sát | “Hình thức” xuất hiện ở cả màn đề xuất chương trình và màn nhiệm vụ giám sát thường xuyên. Danh mục giá trị: Tài liệu không nêu. | `tdk_activities.hinh_thuc` là hình thức của một hoạt động. | Trùng tên một phần, khác đối tượng dữ liệu. Không tái dùng mã hoạt động để gán hình thức chương trình. | 02.2-mo-phong.txt: 823–826, 2772–2775 |
| Hình thức kiểm tra | “Loại kiểm tra”, “Loại cấp kiểm tra”; “Kiểm tra khi có dấu hiệu vi phạm” là tên một chức năng. Danh sách đầy đủ của hai ô chọn: Tài liệu không nêu. | `HINH_THUC`: “Kiểm tra khi có dấu hiệu vi phạm” cho cấp ủy và UBKT, “Kiểm tra chấp hành, chuyên đề” cho cấp ủy, “Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật đảng” và “Kiểm tra tài chính đảng” cho UBKT, “Kiểm tra theo chức năng, nhiệm vụ” cho cơ quan tham mưu. | Trùng tên “Kiểm tra khi có dấu hiệu vi phạm”; chưa xác nhận đó là mã của ô “Loại kiểm tra”. Các nhãn còn lại tiếp tục dùng theo phạm vi địa phương, chưa gán mã Trung ương. | 02.2-mo-phong.txt: 1628–1632, 1657–1659; web/src/lib.ts: 61–76 |
| Giám sát chuyên đề và thường xuyên | “giám sát chuyên đề” là một nhánh nghiệp vụ. “Giám sát thường xuyên” là phân hệ có hồ sơ địa bàn, nhiệm vụ và chỉ tiêu. | `HINH_THUC`: “Giám sát chuyên đề”, “Giám sát thường xuyên” trên cùng loại hoạt động `giam_sat`. | Trùng thuật ngữ, khác cấu trúc. Tách tuyến chuyển KTGS02 và KTGS03; không cộng giám sát thường xuyên vào số cuộc giám sát chuyên đề. | 02.2-mo-phong.txt: 2462–2467, 2714–2718, 3223–3229; web/src/lib.ts: 61–86; docs/SPEC.md: 8 |
| Loại đối tượng | “Danh sách đối tượng kiểm tra giám sát” tra cứu từng tổ chức đảng, đảng viên. Màn báo cáo kết quả có “Kiểm tra đảng viên”, “Kiểm tra tổ chức đảng”. | `DOI_TUONG`: “Đảng viên”, “Tổ chức đảng”, “Cơ quan, đơn vị, người ngoài Đảng”; `doi_tuong_mo_ta` ghi chức danh hoặc tên tổ chức và các cột đếm. | Hai nhóm đầu tương ứng về loại. Giá trị ngoài Đảng không có đối ứng được nêu trong màn Trung ương; không chuyển giá trị này thành tổ chức đảng. Biểu A áp dụng đối tượng đảng viên trong chi bộ. | 02.2-mo-phong.txt: 1665–1667, 2344–2347; web/src/lib.ts: 92–94; supabase/01_schema.sql: 92–96; .agents/skills/nghiep-vu-ktgs/SKILL.md: 17–22 |
| Loại và phân loại nội dung | “Loại nội dung kiểm tra”, “Phân loại nội dung”, vùng “Nội dung kiểm tra, giám sát”. Giá trị từng ô chọn: Tài liệu không nêu. | `tdk_catalog`: CB01–CB07 (đảng viên, chi bộ), DH01–DH06 (dấu hiệu), CU01–CU08 (cấp ủy), UB01–UB03 (nhóm UBKT, gồm mục cấp trên), TM01–TM06 (tham mưu). Hoạt động lưu mã và mô tả riêng. | Chưa có căn cứ ánh xạ từng mã. Giữ cả mã và tên nội dung địa phương để đối chiếu sau. UB03 không trở thành mục được phép thực hiện của UBKT cấp dưới. | 02.2-mo-phong.txt: 1734–1737; supabase/03_seed_danh_muc.sql: 25–55; docs/SPEC.md: 9–10 |
| Kết quả | “Kết quả” ở phương pháp tiến hành là loại văn bản kết quả. Màn báo cáo kết quả nhập theo từng đối tượng. Các giá trị đánh giá: Tài liệu không nêu. | `kq_tot`, `kq_han_che`, `kq_vi_pham`, `so_xem_xet_kl` cho kiểm tra; `so_dau_hieu`, `so_chuyen_kt` dùng cho giám sát. | Khác nghĩa và khác cấp tổng hợp. Giữ số đếm hiện có, không ánh xạ vào ô “Kết quả” của phương pháp tiến hành. | 02.2-mo-phong.txt: 1752–1754, 2344–2347; web/src/ActivityCard.tsx: 123–137 |
| Hình thức kỷ luật | Tài liệu ghi nhập “hình thức kỷ luật” theo từng đảng viên, tổ chức đảng; danh mục giá trị: Tài liệu không nêu. | `tdk_reports.ky_luat_chi_tiet` là chữ tự do, ví dụ giao diện “khiển trách, cảnh cáo…”. `so_ky_luat` đếm số đảng viên bị kỷ luật. | Hai ví dụ là của biểu phường, chưa phải giá trị đã xác minh trong danh mục Trung ương. Không suy hình thức từng người từ số đếm. | 02.2-mo-phong.txt: 2514–2517; web/src/ReportForm.tsx: 220–224; supabase/01_schema.sql: 68–71 |
| Tình trạng nhiệm vụ, chỉ tiêu | Màn tổng hợp nhiệm vụ có “chưa thực hiện, đang thực hiện, hoàn thành, quá hạn”. Màn dữ liệu chỉ tiêu có “Hoàn thành”, “Đang xử lý”. | `tdk_reports.trang_thai` và `TRANG_THAI` dùng cho quy trình nộp, trả lại và xác nhận. | Khác đối tượng và vòng đời. Không đổi trạng thái báo cáo theo các giá trị Trung ương này. | 02.2-mo-phong.txt: 1475–1478, 2959–2962; supabase/01_schema.sql: 58–77; web/src/lib.ts: 56–59 |
| D/E | Tài liệu không nêu danh mục chủ thể, hình thức và kết quả của HĐND, MTTQ, đoàn thể trong ba quy trình đang rà. | `HINH_THUC`, `CHU_THE_D`, `CHU_THE_E`; chủ thể cụ thể, nội dung tự do, kiến nghị và số thực hiện. | Dùng cho thống kê địa phương. Cùng tên “Giám sát chuyên đề” hoặc “Giám sát thường xuyên” chưa đủ để ghép vào KTGS02 hoặc KTGS03. | 02.3-huong-dan-day-du.txt: 965–977, 2195–2225; web/src/lib.ts: 77–97; web/src/ActivityCard.tsx: 70–75, 103, 139–142 |

## 3. Đề xuất sửa biểu A–E giai đoạn 1

“Bắt buộc” trong bảng này là mức đề xuất để có dữ liệu đối chiếu, không đổi cơ chế nộp hiện tại. Trường bắt buộc để thẩm định được kiểm tra bên UBKT. Ô chỉ áp dụng khi có văn bản thì để trống khi chưa có.

| Biểu, phạm vi | Tên trường theo nguồn | Đề xuất | Kiểu | Bắt buộc ở giai đoạn 1? | Cách sử dụng | Nguồn |
| --- | --- | --- | --- | --- | --- | --- |
| A, B, C có chương trình riêng | Tên chương trình | Thêm | Văn bản ngắn | Không; ghi khi có chương trình | Giữ `kh_so`, `kh_ngay`, `kh_so_kt`, `kh_so_gs` cho kế hoạch và số dự kiến. Không dùng tên kế hoạch điền thay tên chương trình. | 02.2-mo-phong.txt: 823–826, 1384–1387; web/src/ReportForm.tsx: 179–186 |
| A, B, C, thẻ kiểm tra | Loại kiểm tra | Sửa tên | Ô chọn theo chủ thể, dùng mã địa phương hiện có | Có để thẩm định khi đã khai cuộc | Đổi nhãn từ “Hình thức” cho thẻ kiểm tra. Với thẻ giám sát, giữ “Hình thức” và nhãn theo chủ thể vì chưa xác minh ô “Loại giám sát” ở Trung ương. | 02.2-mo-phong.txt: 1657–1659; web/src/ActivityCard.tsx: 77–83; supabase/02_tham_dinh.sql: 73–81 |
| A, B, C, cuộc kiểm tra hoặc giám sát chuyên đề có quyết định | Tên văn bản, tài liệu | Thêm | Văn bản ngắn | Không; ghi khi có quyết định | Đặt trong khối quyết định KTGS. Chỉ thu tên văn bản. | 02.2-mo-phong.txt: 1647–1650 |
| A, B, C, như trên | Số quyết định KTGS | Thêm | Văn bản | Không; ghi khi đã ký | Dùng trường riêng cho quyết định. Với dữ liệu cũ, chỉ chuyển từ `so_vb` khi đã xác định rõ là số quyết định. Bảo toàn thông tin kế hoạch của cuộc. | 02.2-mo-phong.txt: 1657–1659; web/src/ActivityCard.tsx: 93–94 |
| A, B, C, như trên | Ngày kí ban hành | Thêm | Ngày | Không; ghi khi đã ký | Ghép đúng với số quyết định đã ký. Chỉ tách từ `ngay_vb` cũ sau khi xác nhận loại văn bản. | 02.2-mo-phong.txt: 1657–1659; web/src/ActivityCard.tsx: 93–94 |
| A, B, C, cuộc kiểm tra hoặc giám sát chuyên đề | Ngày bắt đầu | Sửa tên | Ngày | Có để thẩm định khi đã khai cuộc | Đổi nhãn “Từ ngày”, giữ `tu_ngay` và `den_ngay`. Giữ nhãn hiện hành cho giám sát thường xuyên và D/E. Chưa quy đổi ngày kết thúc thành số ngày. | 02.2-mo-phong.txt: 1744–1746; supabase/02_tham_dinh.sql: 73–81; web/src/ActivityCard.tsx: 121–122 |
| A, B, C, cuộc kiểm tra hoặc giám sát chuyên đề đã có thông báo | Tên thông báo kết luận kiểm tra, giám sát | Thêm | Văn bản ngắn | Không; ghi khi có thông báo đúng loại | Giữ `tb_so`, `tb_ngay`. Không tự coi mọi thông báo kết quả giám sát là thông báo kết luận. | 02.2-mo-phong.txt: 2441–2456; web/src/ActivityCard.tsx: 128–137 |

**Phạm vi áp dụng theo biểu**

- **A:** Giữ loại đối tượng, chức danh và số đảng viên. Giữ tổng số đảng viên và số cấp ủy viên để đối chiếu số cuộc, số đối tượng. Báo cáo theo số tổng hợp giữ được ở phường, còn bản ghi từng đối tượng của Trung ương cần nguồn riêng. [02.2-mo-phong.txt: 1665–1667, 2344–2347; web/src/ReportForm.tsx: 162–177; .agents/skills/nghiep-vu-ktgs/SKILL.md: 17–22]
- **B:** Giữ chủ thể cấp ủy và UBKT riêng. Phần UBKT áp dụng khi có UBKT. Giữ số và loại đối tượng, số tổ chức đảng, đảng viên và kết quả. Không đưa “Kiểm soát tài sản, thu nhập” thành hình thức kiểm tra của UBKT trực thuộc. [02.2-mo-phong.txt: 1665–1667, 2344–2347, 5559–5565; web/src/ReportForm.tsx: 101–118, 210–215; docs/SPEC.md: 10, 13]
- **C:** Giữ “Vai trò” và “Văn bản Đảng ủy giao” vì cần đối chiếu phạm vi tham mưu. “Vị trí trong đoàn” của Trung ương là dữ liệu khác. Chỉ đề xuất trường quyết định, thông báo khi có văn bản đúng loại. [02.2-mo-phong.txt: 1647–1676, 2441–2445; web/src/ActivityCard.tsx: 84–106; supabase/02_tham_dinh.sql: 124–133]
- **D, E:** Giữ các trường thống kê hiện có về chủ thể, hình thức, nội dung, đối tượng, thời gian, kiến nghị và kết quả thực hiện. Không có đề xuất thêm, sửa hoặc bỏ trường riêng cho D/E. [02.3-huong-dan-day-du.txt: 965–977, 2195–2225; web/src/ActivityCard.tsx: 69–83, 93–122, 139–142; .agents/skills/nghiep-vu-ktgs/SKILL.md: 21–23]

Khi chuẩn bị dữ liệu chuyển, giữ đơn vị, kỳ, chủ thể và mã nội dung địa phương đi cùng từng cuộc. Đối chiếu danh mục đích theo chủ thể và loại hồ sơ sau khi UBKT xác nhận đặc tả nhập dữ liệu. Các trường thao tác theo cá nhân, liên kết văn bản, mã danh mục và luồng ký còn cần nguồn bổ sung, vì vậy chưa thể cam kết chuyển toàn bộ hồ sơ mà không nhập thêm. [02.2-mo-phong.txt: 1657–1676, 1734–1746, 2441–2456, 2772–2775; supabase/01_schema.sql: 58–110]

## 4. Trường không nên thu ở giai đoạn 1

| Trường hoặc nhóm | Lý do | Nguồn |
| --- | --- | --- |
| Họ tên, số căn cước công dân, mã đảng viên và định danh cá nhân của đối tượng | Thu chức danh, loại và số lượng theo biểu hiện hành. Thông tin người nộp chỉ phục vụ việc nộp, tách khỏi dữ liệu đối tượng. | 02.2-mo-phong.txt: 875–879, 1665–1676; AGENTS.md: 49–54; supabase/06_nop_cong_khai.sql: 5–7 |
| File biên bản đính kèm, bản ký, toàn văn tài liệu hồ sơ địa bàn hoặc tài liệu giải trình | Thuộc nghiệp vụ quản lý hồ sơ; mô phỏng hồ sơ địa bàn chỉ cho tài liệu không mật. Giai đoạn 1 ưu tiên số, ngày và tên văn bản cần đối chiếu. | 02.2-mo-phong.txt: 1931–1935, 2452–2456, 2744–2747 |
| Thành viên đoàn, luồng trình, phòng ban đề xuất, mã đối tượng chi tiết, tên hồ sơ kép | Các mục này phục vụ phân quyền, quy trình xử lý hồ sơ hoặc thủ tục theo từng vụ việc. Không cần cho tổng hợp theo cuộc. | 02.2-mo-phong.txt: 1647–1676, 1905–1909, 2645–2647 |
| Hồ sơ địa bàn, định lượng, công thức, kịch bản, thiết lập điều kiện và kết quả chỉ tiêu tự sinh | Mô phỏng nêu phân hệ giám sát thường xuyên chưa dùng ở cấp cơ sở trong ví dụ phân quyền. Trường tự sinh và đầu việc thuộc phân hệ cần được UBKT cấp có thẩm quyền xác nhận trước khi đưa vào phạm vi thu. | 02.2-mo-phong.txt: 357–362, 2733–2747, 2810–2814, 2878–2890, 2949–2983 |
| Dữ liệu về kiểm soát tài sản, thu nhập của UBKT trực thuộc | Bản mô phỏng đề cập giới hạn triển khai ở cấp tỉnh, cơ sở. Đặc tả địa phương đã chốt UBKT cấp dưới không có nội dung này. Phân biệt với nội dung “Kê khai, công khai tài sản, thu nhập” của danh mục địa phương. | 02.2-mo-phong.txt: 5559–5565; docs/SPEC.md: 10; supabase/03_seed_danh_muc.sql: 44–49 |
| Bản ghi kỷ luật từng cá nhân, ngày tạo dự thảo, yêu cầu hoặc kiến nghị theo từng người | Giữ tổng số và mô tả tổng hợp cần thiết. Chưa có căn cứ để dựng hồ sơ thi hành kỷ luật và danh mục hình thức kỷ luật chuẩn từ bản chữ. | 02.2-mo-phong.txt: 2441–2445, 2514–2517, 2645–2647; web/src/ReportForm.tsx: 219–224 |

## 5. Câu hỏi cần người dùng quyết

1. Có duyệt năm trường bổ sung tại mục 3 không, và Biểu C có được khai thông tin quyết định, thông báo đúng loại khi cơ quan chỉ **Tham gia** hay chỉ khai khi **Chủ trì**? [02.2-mo-phong.txt: 1647–1659, 2441–2456; web/src/ActivityCard.tsx: 84–91]
2. UBKT sẽ lấy danh mục và quy cách nhập dữ liệu Trung ương từ đầu mối nào, và ai được giao đối chiếu mã nội dung, loại kiểm tra, mã tổ chức đảng và danh mục kỷ luật? [02.2-mo-phong.txt: 1657–1667, 1734–1737, 2514–2517]
3. Có thống nhất giữ nguyên các giá trị lịch sử trong “Số quyết định / kế hoạch”, “Ngày ban hành” và chỉ đưa sang cặp số, ngày quyết định sau khi người rà xác nhận loại văn bản không? [02.2-mo-phong.txt: 1657–1659; web/src/ActivityCard.tsx: 93–94]
4. Khi giám sát thường xuyên có đề xuất chuyển xử lý, có tiếp tục chỉ thu số phát hiện, số đã chuyển như hiện nay đến khi UBKT xác nhận quyền sử dụng KTGS03 và nhu cầu liên kết từng hồ sơ không? [02.2-mo-phong.txt: 357–362, 3130–3134, 3223–3229; web/src/ActivityCard.tsx: 132–137]
5. Có thống nhất phân biệt kiểm tra kỹ thuật về thời gian của D/E với thẩm định đúng sai nghiệp vụ không? Skill ghi D/E chỉ thống kê, trong khi mã hiện tại áp dụng điều kiện ngày bắt đầu và thời gian của cuộc cho cả nhóm này. [02.3-huong-dan-day-du.txt: 965–977, 2195–2225; .agents/skills/nghiep-vu-ktgs/SKILL.md: 21–23; supabase/02_tham_dinh.sql: 73–81, 142–148]

