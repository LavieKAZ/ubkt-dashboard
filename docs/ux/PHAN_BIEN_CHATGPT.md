# Phản biện trải nghiệm Dashboard — Phiếu 19

Rà độc lập trên bản production `1716e21`, nhánh `review/ux`. Chrome Windows chạy bản cục bộ với 12 nhiệm vụ, hai đơn vị và hai đề nghị mẫu. Các luồng ngoài module có kết quả ghi nhận qua ba phiên mẫu; không giả định khả năng thông báo liên phiên từ dữ liệu giả lập. Các luồng lưu, duyệt và mất mạng dùng phản hồi giả lập. Không đăng nhập hệ thống thật. Ảnh chỉ chứa dữ liệu mẫu. Kiểm tra vai trò UBKT dựa vào cùng cấu hình quyền với admin và các điểm kiểm tra riêng trong mã.

## 1. Mười vấn đề ưu tiên

1. **Một việc quá hạn có thể đi cùng thẻ Trễ hạn bằng 0.** Tổng quan đang đặt hai định nghĩa cạnh nhau. Người quản lý có thể bỏ qua việc phải xử lý.
2. **Đơn vị dễ hiểu nhầm “Cập nhật” là “Gửi duyệt”.** Nút chính ghi vào lịch sử. Luồng gửi một đề nghị phải duyệt nằm ở cửa sổ chi tiết khác.
3. **Có thể mất nội dung khi đóng hộp hoặc tải lại.** Khi gửi lỗi và còn mở hộp, nội dung vẫn giữ. Mở lại cùng nhiệm vụ thì ô nhập trống.
4. **VPĐU chốt ngay khi đổi ô.** Một lựa chọn sai có thể cập nhật số liệu Tổng quan. Thiếu bước xem lại hoặc cách đảo lựa chọn có chỉ dẫn.
5. **Việc cần duyệt chưa có chỗ riêng ở Tổng quan VPĐU.** Có thẻ Chưa thẩm định, còn yêu cầu chờ duyệt phải xem ở chuông hoặc tab Duyệt.
6. **Bảng đơn vị ở 390 px khó biết việc nào cần làm ngay.** Thanh lọc thu gọn, ngày hạn và nút cập nhật nằm về phía phải bảng.
7. **Khó xác định đơn vị cần nhắc đầu tiên.** Thanh tiến độ và số trễ theo đánh giá hữu ích, nhưng chưa thấy số việc đã qua hạn theo ngày ngay trên dòng đơn vị.
8. **Thông báo thường đưa đến trang chung.** Người nhận phải dò lại nhiệm vụ hoặc đề nghị. Chưa có liên kết chia sẻ đến từng nhiệm vụ.
9. **Trạng thái công việc bị mất khi tải lại.** Đóng xem nhanh giữ được kết quả đang lọc. Tải lại làm mất cụm tìm và vị trí bảng.
10. **Toast có thể che gần hết màn hình 390 px.** Khi hộp thoại đang mở, toast trải từ gần mép trên xuống gần mép dưới, cản xem thông tin cần xử lý.

## 2. Luồng đã rà và số bước

Đếm sau khi màn hình đã tải. Mỗi lần bấm một nút, chọn một giá trị hoặc nhập một cụm tìm tính một bước. Các bước từ mã được ghi riêng. Thử kỹ thuật trong Chrome cho thấy các dấu hiệu trên màn hình, chưa thay cho phép đo thời gian đọc của lãnh đạo.

| Luồng | Số bước và điểm vướng | Căn cứ |
| --- | --- | --- |
| A1 · Lãnh đạo đăng nhập và biết việc hôm nay | 3 bước đăng nhập gồm nhập tài khoản, nhập mật khẩu và bấm Đăng nhập. Tổng quan mở thẳng. Có thể thấy thẻ 0 trễ hạn ngay đầu, còn lịch mặc định có mốc quá hạn 1 ngày và khi mở rộng thấy 46 ngày. Chưa thể kết luận lãnh đạo trả lời đúng trong 10 giây. | [Tổng quan mẫu](anh/01-admin-tong-quan.png), E1 |
| A2 · Đơn vị chậm và lịch sử | 4 thao tác sau khi chọn được đơn vị cần xem gồm bấm dòng đơn vị, mở xem nhanh bằng STT, đóng xem nhanh, mở Thêm kết quả hoặc Xem / cập nhật. Bảng vào đúng đơn vị. Xem toàn văn và đọc lịch sử là hai điểm vào. Việc xác định đơn vị chậm theo hạn còn phải đối chiếu ngày. | [Chi tiết mẫu](anh/02-admin-chi-tiet.png), E1, E2 |
| A3 · Tìm số văn bản và quay lại | 5 thao tác gồm Nhiệm vụ, Tìm, lọc, nhập 244-TB, mở xem nhanh và đóng. Tìm được 1 kết quả và đóng xem nhanh vẫn còn kết quả. Sau tải lại, mở lại bảng thấy cả 12 nhiệm vụ. | E2, E3 |
| A4 · Xuất ảnh và CSV | Mỗi loại 2 thao tác sau khi ở đúng trang. Tổng quan → Xuất ảnh → Tải ảnh PNG. Nhiệm vụ → Hiển thị → Xuất CSV. Chrome đã chạy bộ tạo biểu đồ xuất ảnh và lấy đầu ra CSV mẫu; điểm móc kiểm tra ghi nhận tệp PNG và 12 dòng CSV. | E1, E2 |
| A5 · Vào phân hệ | Mỗi phân hệ nằm sau 1 mục menu. Đã mở Kết luận, Tổ 1374, Nghị quyết trên Dashboard mẫu. Hai trang đầu bật toast giới thiệu khi vào. Mục Báo cáo, thẩm định KT-GS được xác nhận hiện và đi tới /bao-cao-ktgs/#ubkt. Đã mở [cổng module cục bộ](anh/13-cong-bao-cao.png) và thấy yêu cầu phiên UBKT riêng. Phần tham gia thẩm định bên trong được đối chiếu từ App.tsx; chưa chạy hàng đợi của module với phiên UBKT giả lập. | E4, E7 |
| B1 · Hai loại việc đang chờ | Sau đăng nhập thấy 11 nhiệm vụ chưa thẩm định trong mẫu. Thêm 1 lần bấm chuông hoặc tab Duyệt để tìm đề nghị cập nhật. Mẫu có 11 nhiệm vụ chưa thẩm định và 2 đề nghị chờ duyệt. | [Tổng quan VPĐU](anh/05-vpdu-tong-quan.png), [chuông](anh/11-vpdu-chuong.png), E1, E4 |
| B2 · Chốt lần lượt | 2 thao tác chuột mỗi ô gồm mở ô chọn và chọn kết quả. Ô tự lưu khi đổi, có thể phải cuộn ngang tới cột. Không thấy chức năng chốt hàng loạt trong bảng; đã thử ba nhiệm vụ liên tiếp và ghi nhận ba yêu cầu giả lập, mỗi yêu cầu có đúng ID nhiệm vụ. | [Bảng thẩm định](anh/06-vpdu-tham-dinh.png), E2 |
| B3 · Duyệt hoặc trả lại | Từ Tổng quan, tối thiểu 3 thao tác để duyệt gồm vào Duyệt, mở đề nghị, chọn Duyệt. Trả lại cần thêm bước nhập lý do. Khi thiếu lý do, biểu mẫu báo ngay và chưa gửi yêu cầu. Đã thử một lượt trả lại có lý do và một lượt duyệt bằng mock. Mã lưu lý do và đưa vào thông báo của đơn vị với đề nghị thuộc phạm vi dữ liệu của họ. Thu nhận thông báo trên phiên thật chưa được kiểm chứng. | [Lỗi thiếu lý do](anh/07-vpdu-ly-do.png), E4, E5 |
| C1 · Thấy việc của đơn vị sắp hoặc đã quá hạn | Đăng nhập vào Nhiệm vụ với 6 dòng mẫu thuộc đơn vị. Phải cuộn ngang để thấy Thời gian hoặc mở nhóm lọc cột ngày rồi chọn phạm vi. Bộ lọc cột có Quá hạn, tuần và tháng; không có bản tóm tắt việc cần làm ở đầu trang. | [Đơn vị 390 px](anh/08-don-vi-390.png), E2 |
| C2 · Cập nhật và theo dõi duyệt | 3 thao tác ở đường chính gồm Thêm kết quả, nhập nội dung, Cập nhật. Hành vi này ghi lịch sử. Luồng khác trong cửa sổ chi tiết dùng Gửi Admin phê duyệt, có cờ chờ và trạng thái ở chuông. Đã thử cả hai đường với dữ liệu mẫu. Đề nghị riêng xuất hiện dưới nhãn chờ Admin duyệt trong chuông. Trong phiên mẫu, mở trực tiếp cửa sổ chi tiết để thử 3 thao tác mở, nhập và gửi. Chuông cũ có đường tới chi tiết khi đã có đề nghị; đường chính của bảng là Cập nhật. | E2, E4, [Kết quả đã lưu](anh/09-don-vi-da-luu-390.png), [chờ duyệt](anh/14-don-vi-cho-duyet.png) |
| C3 · Mất mạng hoặc đóng nhầm | 3 thao tác như C2 với lần gửi giả lập lỗi. Nội dung vẫn ở hộp sau báo lỗi. Thêm 2 thao tác đóng và mở lại thì ô nhập trống. | [Lỗi mạng mẫu](anh/10-don-vi-loi-mang-390.png), E2 |

## 3. Bảng chi tiết

S là sửa tại một điểm, M là thay đổi một luồng hoặc một nhóm màn hình, L là thay đổi nhiều phân hệ.

| Mã | Màn hình | Vai trò | Hiện trạng | Vấn đề | Phương án A | Phương án B | Mức độ | Công sức |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UX01 | Tổng quan, lịch | UBKT, VPĐU | Thẻ dùng đánh giá VPĐU, lịch dùng ngày hạn. Mẫu có [thẻ 0](anh/01-admin-tong-quan.png) và [lịch mở rộng quá hạn 46 ngày](anh/12-lich-qua-han-46.png). E1 | Cùng chữ trễ hạn nhưng khác mẫu số. Nhóm Không hoàn thành cũng góp vào nhóm trễ của thẻ; ngày hạn có thể chưa qua. | Đặt hai nhãn rõ: “Quá hạn theo ngày” và “Trễ hạn / không hoàn thành theo thẩm định”. Cho cả hai đi tới danh sách đúng định nghĩa. | Ưu tiên một chỉ số theo ngày ở đầu; số theo đánh giá đặt trong Tiến độ tổng thể. | Cao | M |
| UX02 | Kết quả và chi tiết nhiệm vụ | Đơn vị, VPĐU | Cập nhật ghi lịch sử trực tiếp. Gửi Admin phê duyệt tạo đề nghị riêng. E2, E4 | Hai thao tác dễ bị coi là cùng một luồng. Đơn vị có thể tưởng hồ sơ đã vào hàng chờ. | Đổi nhãn thành “Ghi cập nhật tiến độ” và “Gửi đề nghị thẩm định”; hiện trạng thái cạnh nhiệm vụ. | Một cửa sổ, hai lựa chọn có giải thích ngắn theo việc cần làm. | Cao | M |
| UX03 | Hộp cập nhật | Đơn vị | Lỗi giữ ô nhập ở hộp hiện tại; hàm mở lại đặt các trường về trống. E2, [ảnh](anh/10-don-vi-loi-mang-390.png) | Đóng nhầm hoặc tải lại có thể mất phần đã nhập. | Hỏi khi đóng với nội dung chưa lưu. Lỗi dùng thông báo tiếng Việt và giữ nút thử lại. | Bản nháp cục bộ theo tài khoản và nhiệm vụ, có hết hạn, không tự lưu tệp minh chứng. | Cao | M |
| UX04 | Ô Đánh giá VPĐU | VPĐU | Đổi ô gọi saveVpduAssessment và vẽ lại Tổng quan. E2 | Chọn nhầm tạo thay đổi có hiệu lực ngay, không có hoàn tác trực tiếp. | Chỉ thêm xác nhận với kết quả cuối “Hoàn thành”, “Không hoàn thành”. Cho thấy giá trị trước và sau. | Cho hoàn tác ngắn hạn khi yêu cầu máy chủ cho phép và dữ liệu chưa bị sửa tiếp. | Cao | M |
| UX05 | Tổng quan, chuông, Duyệt | VPĐU | Thẻ Chưa thẩm định và hàng đợi đề nghị là hai luồng. Hàng đợi có bộ đếm riêng. E1, E4, E5 | Không nhìn được khối lượng của cả hai luồng ở một chỗ. | Dải công việc nhỏ gồm “Nhiệm vụ chờ thẩm định” và “Đề nghị chờ duyệt”, mỗi số có đường vào đúng bộ lọc. | Ghim hai hành động ở đầu chuông, chỉ khi có việc. | Cao | S |
| UX06 | Nhiệm vụ 390 px | Đơn vị, lãnh đạo | Thông tin hạn nằm trong bảng cuộn ngang, thanh Tìm, lọc mặc định thu gọn. Không tràn ngang toàn trang ở 390 px. E2, E3, [ảnh đơn vị](anh/08-don-vi-390.png), [Tổng quan 390 px](anh/03-admin-390.png), [chi tiết 390 px](anh/04-chi-tiet-390.png) | Khó rà việc gấp và tiếp cận nút cập nhật khi dùng một tay. | Ghim chip Quá hạn và Sắp đến hạn cùng tác vụ cập nhật ngắn. | Thêm chế độ danh sách đọc gọn trên điện thoại, giữ bảng khi cần nhập nhiều. | Cao | M |
| UX07 | Tiến độ theo đơn vị | UBKT | Dòng đơn vị hiện số trễ theo đánh giá; bấm mở sheet. E1, E2 | Không thấy ngay đơn vị có nhiều hồ sơ đã qua hạn theo ngày. | Cho sắp thứ tự theo số quá hạn theo ngày, giải thích khi bằng nhau. | Thêm nút “Đơn vị cần đôn đốc” và lý do ưu tiên. | Cao | M |
| UX08 | Thông báo, chia sẻ | Cả ba | Đề nghị bên duyệt dẫn tới tab Duyệt; thông báo hệ thống chủ yếu trỏ action_page. Hash chỉ xử lý mã trang. E2, E4 | Cần tìm lại mục sau khi bấm hoặc khi gửi đường dẫn cho đồng nghiệp. | Thêm “Mở đề nghị” và “Sao chép liên kết nhiệm vụ” theo ID; kiểm tra quyền khi mở và báo khi mục mất. | Giữ CTA trang nhưng kèm bộ lọc theo số văn bản hoặc trạng thái liên quan. | Cao | M |
| UX09 | Tìm và quay lại | Cả ba | Bộ lọc, trang và sheet nằm trong gridState. localStorage ghi tùy chọn trình bày và chiều rộng. E2, E3 | Tải lại mất ngữ cảnh khi đang rà nhiều việc. | Ghi nhớ bộ lọc, sheet và trang trong phiên theo vai trò; có Xóa lọc rõ ràng. | Mã hóa bộ lọc không nhạy cảm trong URL để sử dụng Nút Quay lại. | TB | M |
| UX10 | Xuất CSV | Admin, UBKT | Xuất từ trang bảng đang xem; tên tệp cố định và nút chỉ ghi Xuất CSV. E2 | Dễ đưa thiếu dòng vào báo cáo. | Nhãn “Xuất CSV trang này (N dòng)” và thêm tên sheet/ngày vào tên tệp. | Thêm “Xuất toàn bộ kết quả lọc (N dòng)” cho quyền hiện có, có xem trước số dòng. | TB | S |
| UX11 | Chuông, toast, trạng thái lỗi | Cả ba | Toast giới thiệu khi vào Kết luận và Tổ 1374. Hộp lịch sử có chỉ báo tải, hướng dẫn khi rỗng. Một số lỗi nối thẳng error.message. Xem chuông đánh dấu các thông báo hệ thống chưa đọc. E2, E4, E5 | Thông tin hướng dẫn lặp, trong khi lỗi lưu và mục chưa xử lý có thể chìm. | Chuyển lời giới thiệu sang trợ giúp tại chỗ. Lỗi có câu tiếng Việt và nút thử lại. Tách đã đọc khỏi đã xử lý. | Chỉ gửi bản tóm tắt theo phiên đối với mục còn mở, không bật toast theo từng mục. | TB | M |
| UX12 | Thao tác nhiều, câu chữ | Cả ba | Ctrl+F hỗ trợ tìm bảng, Escape đóng hoặc hủy chỉnh ô; dán Excel dùng luồng thêm nhiệm vụ. Còn “Roadmap”, “Note đỏ”, “Epic” ở các ngữ cảnh tác nghiệp. E2, E3, E6 | Có phím tắt hữu ích nhưng khó khám phá; từ khó hiểu với người mới. | Gợi ý Ctrl+F ở thanh bảng. Dùng “Lộ trình”, “Ghi chú cần theo dõi”, “Nhóm nhiệm vụ” khi đúng nghĩa. | Cho chốt lô nhỏ cùng kết quả, xem trước danh sách và loại ngoại lệ. | TB | M |
| UX13 | Tìm chung | UBKT, VPĐU | Nhiệm vụ, Kết luận, Tài khoản, hàng đợi có ô tìm riêng. Ô bảng chỉ dò số văn bản và nội dung nhiệm vụ. E2, E5, E6 | Người biết số văn bản nhưng không biết phân hệ phải tìm nhiều lần. | Nút “Tìm theo số văn bản” dùng lại bộ tìm, nhóm kết quả theo phân hệ và quyền. | Giữ tìm cục bộ, thêm liên kết giữa nhiệm vụ và kết luận theo mã có sẵn. | TB | M |
| UX14 | Quyền và xác nhận | UBKT, VPĐU, đơn vị | Bảng quyền ẩn tác vụ ngoài vai trò. Edit tài khoản còn có chặn chỉ Admin. Xóa nhiệm vụ và xóa mềm nghiệp vụ có confirm. Trả lại bắt buộc lý do, duyệt hiệu lực sau nút trong hộp so sánh. E2, E4, E5 | Lý do nút ẩn hoặc bị chặn chưa luôn rõ. Xác nhận xóa còn phụ thuộc hộp trình duyệt; chưa có hoàn tác qua UI cho các luồng đã rà. | Hiện giải thích quyền cạnh phần chỉ xem; giữ lý do trả lại. Cho biết cụ thể bản ghi và hậu quả trước khi xóa/chốt. | Hàng “Đã xóa mềm” có quyền khôi phục, hiển thị thời điểm và người thực hiện. | TB | M |
| UX15 | Toast khi modal mở ở 390 px | Cả ba | Khi mở chuông ngay sau gửi đề nghị, nền toast che gần toàn bộ khung nhìn. [Ảnh chờ duyệt](anh/14-don-vi-cho-duyet.png), E8 | Toast cản thao tác và che mất trạng thái đang tìm. Hai quy tắc đặt đồng thời mép trên và dưới. | Chốt một vị trí theo trạng thái modal, dùng chiều cao nội dung và phần đệm vùng an toàn. | Đặt thông báo lưu và thử lại ngay trong khu vực thao tác của modal. | Cao | S |

## 4. Popup và thông báo thông minh

| Vai trò | Khi nào | Nội dung hiển thị | Hành động | Cách tắt và tần suất tối đa |
| --- | --- | --- | --- | --- |
| Lãnh đạo UBKT | Lần đầu mở Tổng quan trong ngày, khi có việc qua hạn theo ngày | “Có {N} nhiệm vụ đã qua hạn theo ngày. {M} nhiệm vụ chưa được VPĐU thẩm định.” | “Xem việc quá hạn” | Dải gọn. Đóng hoặc “Ẩn hôm nay”. Tối đa 1 lần/ngày. |
| VPĐU | Có đề nghị mới chưa xử lý | “Có {N} đề nghị cập nhật chờ duyệt.” | “Mở hàng đợi chờ duyệt” | Huy hiệu và một thông báo gộp, tối đa 1 lần/phiên trừ khi người dùng bấm Làm mới. |
| VPĐU | Trả lại khi để trống lý do | “Nhập lý do trả lại để đơn vị biết cần bổ sung gì.” | Đưa tiêu điểm vào ô “Lý do” | Lỗi ngay tại ô. Mỗi lần bấm khi còn thiếu hiển thị một lỗi, không chồng toast. |
| VPĐU | Chọn kết quả cuối có hiệu lực lên báo cáo | “Chốt ‘{kết quả}’ cho {số văn bản}? Kết quả này sẽ cập nhật số liệu Tổng quan.” | “Chốt đánh giá”, “Quay lại” | Hộp xác nhận, Escape hủy. Một lần mỗi thay đổi kết quả cuối. |
| Đơn vị | Đề nghị được duyệt hoặc trả lại | “Đề nghị của {số văn bản} đã được duyệt.” hoặc “Đề nghị của {số văn bản} cần bổ sung. Lý do: {lý do}.” | “Mở nhiệm vụ”, “Xem nội dung cần bổ sung” | Giữ trong chuông đến khi xem. Tối đa một mục mỗi lần đổi trạng thái; gộp toast nếu nhiều mục. |
| Cả ba | Lưu lỗi do mất kết nối | “Chưa lưu được. Nội dung vẫn còn trong cửa sổ này. Kiểm tra kết nối rồi thử lại.” | “Thử lại”, “Sao chép nội dung” | Giữ thông báo tại biểu mẫu đến khi thành công hoặc đóng. Một thông báo mỗi biểu mẫu, cập nhật theo lần thử. |
| Cả ba | Đóng cửa sổ còn nội dung chưa lưu | “Nội dung đang nhập chưa được lưu. Anh/chị muốn tiếp tục nhập hay bỏ nội dung?” | “Tiếp tục nhập”, “Bỏ nội dung” | Ưu tiên tiếp tục nhập. Một lần mỗi lần yêu cầu đóng khi biểu mẫu có thay đổi. |
| Admin, UBKT | Xuất CSV thành công | “Đã xuất {N} dòng của trang {P}, theo bộ lọc đang chọn.” | “Xem bộ lọc” nếu cần quay lại | Toast 3 giây, một lần mỗi lần xuất. |

## 5. Những điều không nên làm

- Không bật một popup cho mỗi việc quá hạn hoặc mỗi lần mở tab. Số lượng lớn che mất bảng và làm người dùng quen với việc đóng cảnh báo.
- Không lấy số quá hạn theo ngày thay thẳng vào chỉ tiêu đánh giá đang dùng trong báo cáo. Cần tên, nguồn và bộ lọc nhất quán cho từng chỉ tiêu.
- Không tự động gửi duyệt hoặc chốt hàng loạt theo trạng thái lọc. Cần thấy danh sách cụ thể, kết quả, lý do và các ngoại lệ trước khi xác nhận.
- Không đưa toàn bộ dữ liệu các phân hệ vào tìm kiếm phía trình duyệt. Chỉ trả kết quả theo quyền và giới hạn phạm vi, tránh tải lớn và lộ dữ liệu.
- Không lưu nháp tệp minh chứng, phân quyền hoặc dữ liệu nhạy cảm lâu dài trên máy dùng chung. Ưu tiên cảnh báo đóng và chỉ lưu nháp văn bản theo tài khoản, có thời hạn nếu được chọn.
- Không dùng thông báo máy chủ nguyên văn làm thông báo nghiệp vụ. Thông điệp nên nói việc gì chưa hoàn tất, dữ liệu đã nhập còn hay mất và cách tiếp tục.

## Điểm đối chiếu trong mã

- **E1** [dashboard-overview.20261209.js](../../assets/dashboard-overview.20261209.js) — summarizeDashboard, renderUnits, dueInfo, paintDeadlines và exportUnitProgressImage. Thẻ trễ theo nhóm đánh giá; lịch dùng chênh ngày và chỉ đưa tác vụ chưa hoàn thành, không tạm dừng, có hạn trong phạm vi.
- **E2** [task-grid-final.20261209.js](../../assets/task-grid-final.20261209.js) — ROLE_ACCESS, applyNavigationScope, filteredGridRows, taskGridPage, exportTaskGridCSV, openTaskGridView, openTaskRowViewer, saveVpduAssessment, openTaskLogModal, submitTaskProgressLog và routeFromHash. Hàm cài quyền tài khoản còn kiểm tra vai trò admin riêng.
- **E3** [task-workmode.20261207.js](../../assets/task-workmode.20261207.js) — setToolbar, install và trình xử lý Ctrl+F. Lưu tùy chọn mở thanh lọc và phục hồi khi tải trang.
- **E4** [app-core.20261209.js](../../assets/app-core.20261209.js) — loadFromDatabase, switchPage, showModuleToast, buildWorkflowNotifications, openDetailModal, saveDetailProgress, deleteTask và softDeleteConclusion. Chuông còn được bọc bởi buildWorkflowNotifications và openAlertsModal ở E2.
- **E5** [task-approvals.20261005tap1.js](../../assets/task-approvals.20261005tap1.js) — fetchUpdateRequests, renderTaskApprovals, openTaskApprovalModal và submitTaskApprovalDecision.
- **E6** [index.html](../../index.html) — các vị trí data-admin-only, data-full-access-only, taskCenterSearch, clSearch, accountSearch, taskGridViewPanel và các nhãn Roadmap, Note đỏ.
- **E7** [App.tsx của Báo cáo KT-GS](../../apps/bao-cao-ktgs/src/App.tsx) — chuyển nhánh giao diện theo #ubkt, tải dữ liệu và mở Review sau điều kiện phiên/kỳ báo cáo. [Review.tsx](../../apps/bao-cao-ktgs/src/Review.tsx).
- **E8** [task-approvals.20261208.css](../../assets/task-approvals.20261208.css) — quy tắc toast khi modal mở trên điện thoại đặt mép trên. [ui-motion.20261208.css](../../assets/ui-motion.20261208.css) — quy tắc theo ID toast đặt mép dưới. Cùng áp dụng tại ảnh 390 px.

## Đính chính Phiếu 20

Từ 05/12, Xuất CSV lấy toàn bộ danh sách đang lọc qua taskGridPage().filtered, gồm cả những trang khác. Nhận định chỉ xuất trang đang xem ở UX10 và mục A4 đã lỗi thời. Tên nút nay hiển thị số dòng sẽ xuất.
