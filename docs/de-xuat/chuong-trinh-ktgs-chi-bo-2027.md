# Chương trình kiểm tra, giám sát của chi bộ năm 2027

PGV_20261222_02 · Phương án trình đồng chí Kaz · Thứ tự B → C → A → D

Đề nghị duyệt phạm vi đơn vị và điều kiện ở B trước khi lập hồ sơ C. A dùng lại dữ liệu đã được phép khai thác. D chỉ nhận văn bản đã xác định quyền sử dụng. Đây là thiết kế trên mã nguồn, chưa dựng giao diện. Các câu chữ mới là dự thảo TODO(nghiệp vụ).

## Phát hiện phiên trước

| Nội dung | Phát hiện |
| --- | --- |
| Chọn đơn vị | Đã có tìm kiếm trực tiếp theo tên đơn vị. Giữ lại, cải tiến bố cục. |
| Số bước nhập báo cáo | Chi bộ 6 bước; đảng bộ có ủy ban kiểm tra 7 bước. Cần giảm số lần chuyển bước. |
| Hiển thị lỗi | PublicSubmission.tsx còn hiện nguyên văn thông báo lỗi từ máy chủ. Đợt A phải thay bằng câu tiếng Việt dễ hiểu; chi tiết lỗi chỉ ghi phía quản trị. |
| Danh mục tổ chức đảng | apps/bao-cao-ktgs/AGENTS.md ghi 42 chi bộ trực thuộc và 12 đảng ủy trực thuộc (54), khác con số 52 tổ chức đảng trực thuộc đồng chí Kaz đã xác nhận. KHÔNG tự sửa: liệt kê danh mục đơn vị đang có trong dữ liệu mẫu và mã nguồn (tên, loại, trực thuộc ai) vào mục câu hỏi. |
| Dữ liệu kế hoạch | Đã có cấu trúc lưu loại văn bản, số, ngày ban hành, trích yếu; kế thừa để tránh nhập lại. |
| Hướng B | Tách tình trạng ban hành, kết quả kiểm tra điều kiện và tình trạng quá hạn thành ba thông tin độc lập. |
| Hướng C | Tự động liên kết văn bản kế hoạch theo mã định danh đơn vị, không tạo bản ghi trùng khi cập nhật. |

## Quy ước áp dụng cho từng phiếu

Mỗi màn hình có sáu bước theo mục 4 và phiếu giao diện theo mục 5 của `docs/ky-nang/giao-dien-va-logic.md`. Tên hàm bắt đầu bằng **đề nghị** là phương án mới. Mọi quyền ngoài bảng đều bị từ chối. Kiểm tra quyền trên từng dòng (RLS) và trong hàm máy chủ trước khi đọc, ghi hoặc xuất. Hàm đặc quyền ở `tdk_private`, kiểm tra cán bộ bằng `tdk_is_ubkt()` và phạm vi địa bàn được giao. Không suy quyền từ bộ lọc. Trang công khai chỉ đọc danh mục được phép và gọi hàm nộp, không tra cứu hồ sơ bằng tên đơn vị.

**Bước 4 và 5 dùng chung** cho cả các tình huống dưới đây. Máy chủ so phiên bản trước khi ghi, từ chối ghi đè khi hai người cùng sửa. Mất mạng giữ nội dung đang nhập, thử lại cùng mã yêu cầu để tránh nhân đôi. Thu hồi quyền thì dừng thao tác, xóa kết quả đang mở. Đổi tên vẫn nối bằng mã ổn định. Thiếu dữ liệu cũ để trống, không suy thành số 0 hoặc “Không”. Nhiệm vụ đã hoàn thành chỉ được đối chiếu theo quyền, không đổi tiến độ. Bổ sung trường cho phép trống, giữ chữ ký hàm cũ và kiểm thử đồng thời hai bản giao diện. Khi lùi phiên bản, ẩn phần mới và bảo toàn dữ liệu.

**Giao diện chung.** Nền trắng, chữ Inter 14–15 px, đen và xám, một nút chính xanh dương. Trạng thái có cả chữ và màu. Một thanh công cụ cao 36 px trên máy tính, nội dung chính thấy ngay ở 1366 × 768. Nhãn trên ô, dấu * đỏ cho ô bắt buộc, ngày dd/mm/yyyy. Lỗi ngay dưới ô, chuyển tiêu điểm đến lỗi đầu, thông báo có `role="alert"`. Xóa giá trị phụ khi ẩn ô. Hộp thoại giữ tiêu điểm, đóng bằng Esc. Ở 375 px dùng một cột, vùng chạm 44 px, bảng thành thẻ, không che ô khi bàn phím mở. Bốn câu trong từng phiếu lần lượt ứng với đang tải, trống, có dữ liệu và lỗi.

**Bước 6** dưới đây là kịch bản dự kiến cho `tools/demo/test_pXX.py` bằng dữ liệu giả. Mỗi ca cần thử thêm gọi trực tiếp ngoài quyền và xác nhận không lộ dữ liệu. Khi dựng thử, kiểm tra thêm 390, 1024, 1280, 1366 và 1920 px, cuộn dọc 800 px và ngang 300 px với bảng. Chưa có ảnh hoặc kết quả chạy tính năng.

## B. Tiến độ xây dựng kế hoạch năm 2027

| Màn hình | Vai trò | Xem | Thêm | Sửa | Duyệt | Kiểm tra máy chủ đề nghị |
|---|---|---|---|---|---|---|
| B1 | Đơn vị thuộc danh sách năm | Danh mục và bản đang khai | Khai lần đầu | Nộp lại có xác minh | Không | nhận_kế_hoạch kiểm tra mã đơn vị, năm mở, quyền nộp lại |
| B2 | UBKT | Địa bàn được giao, điều kiện, danh sách nhắc | Không | Không | Không tự xác nhận đạt | đọc_tiến_độ kiểm tra quyền UBKT và phân công |
| B3 | Quản trị được phân quyền | Hạn, lịch sử | Đặt hạn | Đổi hạn | Không | đặt_hạn kiểm tra quyền quản trị riêng và ghi nhật ký |

### B1. Khai kế hoạch

1. **Quyền** theo B1. Chưa cho phép xem bản nộp của người khác qua trang chung.
2. **Chuyển trạng thái.** Đơn vị chọn lần đầu một trong ba mức Chưa xây dựng → Đang dự thảo → Đã ban hành, được khai thẳng mức thực tế, không cần lý do. Chưa có dòng là chưa khai. Sửa văn bản đã ban hành cần lý do và phiên bản mới. Tạm khóa chuyển lùi sau ban hành đến khi có quy định.
3. **Dữ liệu.** Một bản hiện hành theo mã đơn vị và năm. Bắt buộc chọn có chi ủy và có tổ đảng trực thuộc (Có/Không), nhập tổng số đảng viên nguyên không âm và tình trạng. Kế thừa `co_chi_uy`, `tong_dv` và `van_ban_kh` trong `src/lib.ts` của phân hệ. Thêm cờ tổ đảng, tình trạng và danh sách nội dung. Khi đã ban hành, yêu cầu số, ngày hợp lệ, trích yếu, loại Kế hoạch. Bản dự thảo cho phép chưa đủ. Từng dòng ghi loại hoạt động, nội dung, đối tượng theo chức danh hoặc tổ chức đảng, mốc thời gian, phương pháp và phân công thành viên tổ theo chức danh. Không ghi họ tên. Đếm dòng nội dung có dữ liệu, bỏ dòng trắng, không có ô số cuộc dự kiến.
4. **Biên.** Không tự nhận văn bản cũ cùng năm là kế hoạch đã ban hành. Khi trùng số ở hai đơn vị, giữ riêng. Nếu thiếu thành phần nội dung, vẫn tiếp nhận để UBKT xem. Không cho ô ẩn của bản dự thảo tạo hồ sơ.
5. **Tương thích.** Giữ `PlanDocument` và `normalizeDraftReport` trong `planDocuments.ts`, bổ sung liên kết riêng tới bản năm, không đổi quy tắc văn bản tùy chọn của A.
6. **Thử.** Vào vai chi bộ mẫu, chọn Đang dự thảo và gửi. Nộp lại Đã ban hành, thử thiếu ngày rồi bổ sung, nhập hai dòng. Kiểm tra chỉ có một bản hiện hành, đếm hai nội dung, không thấy kết quả kiểm tra.

**Phiếu thiết kế giao diện B1.** Cán bộ đơn vị khai tiến độ và văn bản một lần. Trên chọn đơn vị và năm, giữa trái là đặc điểm tổ chức, phải là tình trạng và văn bản, dưới là danh sách nội dung rồi “Gửi thông tin”. Dùng `public-main`, `primary`, `blankPlanDocument`. Thêm thẻ nội dung vì `ActivityCard` thu kết quả thực hiện. Điện thoại mở từng thẻ ngay dưới số thứ tự.

> Đang tải danh mục đơn vị. / Chưa chọn đơn vị. Đề nghị chọn đơn vị. / Đã ghi nhận tình trạng đang dự thảo. / Chưa gửi được thông tin. Đề nghị thử lại.

### B2. Bảng theo dõi của Ủy ban Kiểm tra

1. **Quyền** theo B2. Chỉ UBKT thấy căn cứ và nội dung chưa đạt, kể cả khi mở danh sách nhắc.
2. **Chuyển trạng thái.** Khi nhận bản khai, máy chủ cập nhật tình trạng do đơn vị khai và tính lại điều kiện. Khi qua ngày hạn hoặc quản trị đổi hạn, tính lại quá hạn độc lập. Cán bộ lọc và lập danh sách, không đổi bản khai, không cần lý do.
3. **Dữ liệu.** Lấy toàn bộ danh mục năm đã duyệt làm gốc, nối trái bản khai theo mã và năm để không mất đơn vị chưa khai. Mỗi đơn vị một dòng. Giữ riêng ba cột sau.

| Cột | Cách xác định |
|---|---|
| Ban hành | Ba mức B1. Chưa khai hiển thị riêng, không suy ra Chưa xây dựng. |
| Điều kiện | Chưa đủ dữ liệu, Đạt, Chưa đạt hoặc Chờ xác định quy tắc. Chỉ kiểm tra nội dung bản đã ban hành. |
| Hạn | Theo ngày tại Việt Nam. Qua hết ngày hạn mà chưa ghi nhận ban hành thì đưa vào diện cần xác minh, tô đỏ và ghi rõ quá hạn theo dữ liệu hiện có. Đã ban hành sau hạn ghi “Ban hành muộn”, tách khỏi danh sách chưa ban hành. So ngày văn bản, không so ngày gửi. |

Theo Mục 3.1, 3.2 Khoản 3 Mục II Hướng dẫn 03-HD/TW như phiếu giao việc nêu, đề nghị kiểm tra tập trung ở máy chủ theo bảng sau, không tự chấm trên trình duyệt.

| Chi bộ | Yêu cầu khi đối chiếu |
|---|---|
| Tất cả | Có kế hoạch, có dòng nội dung và đủ đối tượng, mốc thời gian, phương pháp, phân công trên từng dòng. |
| Có chi ủy hoặc trên 30 đảng viên | Ít nhất 01 nội dung giám sát chuyên đề. |
| Không có chi ủy và không quá 30 đảng viên | Có nội dung giám sát thường xuyên. |
| Thiếu dữ kiện để phân nhóm | Yêu cầu UBKT đối chiếu. Không áp quy tắc chi bộ cho đảng ủy. |

4. **Biên.** Không lấy số tổ đảng thay cho số đảng viên. Nhiều cán bộ theo dõi không làm tăng tổng. Thiếu phân công vẫn hiện ở nhóm chưa phân công. Hạn chưa đặt thì chưa xét quá hạn.
5. **Tương thích.** Dùng bảng đọc riêng, không thay R00–R17 hoặc số liệu lũy kế tháng. Không lấy danh sách tài khoản nhiệm vụ làm mẫu số.
6. **Thử.** UBKT lọc cán bộ mẫu, mở lần lượt chi bộ không chi ủy có 30 và 31 đảng viên, chi bộ có chi ủy có 30 đảng viên. Chỉ khai thường xuyên, đủ các trường khác. Kỳ vọng đạt, chưa đạt, chưa đạt. Thêm chuyên đề và kiểm tra lại. Thử ban hành đúng hạn nhưng thiếu phương pháp, phải hiện chưa đạt và đúng hạn. Đối chiếu danh sách nhắc với đơn vị chưa khai.

**Phiếu thiết kế giao diện B2.** UBKT xác định đơn vị cần nhắc. Trên chọn năm, cán bộ, tình trạng, “Lập danh sách nhắc”. Giữa là lưới đơn vị × tình trạng, ba cột độc lập và số nội dung. Bên phải mở lý do, dưới là danh sách nhắc chung chia nhóm chưa khai, chưa ban hành, cần bổ sung, không tự gửi. Dùng `task-grid`, `ax-btn` nếu đặt tại bảng điều hành, thêm cột điều kiện vì trạng thái nhiệm vụ không phản ánh nội dung kế hoạch. Điện thoại xem thẻ và mở chi tiết từ dưới.

> Đang tổng hợp tiến độ. / Không có đơn vị phù hợp. Đề nghị đổi điều kiện lọc. / Có đơn vị quá hạn ban hành. / Chưa tải được tiến độ. Đề nghị thử lại.

### B3. Đặt hạn ban hành

1. **Quyền** theo B3, UBKT xem hạn tại B2.
2. **Chuyển trạng thái.** Quản trị nhập hạn lần đầu → lưu → thay đổi có lý do. Giữ ngày cũ, ngày mới, thời điểm và người thực hiện.
3. **Dữ liệu.** Năm và ngày hạn bắt buộc, mỗi năm một hạn hiệu lực. 15/01/2027 là ngày dự kiến, chưa tự kích hoạt.
4. **Biên.** Chặn ngày không tồn tại và phiên sửa cũ. Đổi hạn sau khi đã lập danh sách thì yêu cầu lập lại.
5. **Tương thích.** Tách khỏi hạn nộp báo cáo `tdk_periods.han_nop`.
6. **Thử.** Quản trị lưu 15/01/2027. Mô phỏng cuối ngày 15 và đầu ngày 16, sau đó đổi thành 17 có lý do. Kiểm tra màu đỏ được gỡ, lịch sử còn đủ và đơn vị không sửa được.

**Phiếu thiết kế giao diện B3.** Quản trị đặt hạn theo năm. Trên là năm, giữa trái hạn hiện hành, phải ngày mới và lý do, dưới là lịch sử và “Lưu thời hạn”. Dùng `task-progress-dialog`, `ax-btn`, thêm lịch sử hạn chung vì nhật ký nhiệm vụ chỉ thuộc một việc. Điện thoại xếp ngày cũ trên ngày mới.

> Đang tải thời hạn. / Chưa đặt hạn. Đề nghị nhập ngày. / Đã lưu thời hạn ban hành. / Thời hạn đã thay đổi. Đề nghị xem lại.


## C. Liên thông Hồ sơ địa bàn

### C1. Danh mục hồ sơ của đơn vị

1. **Quyền.**

| Vai trò | Xem | Thêm | Sửa | Duyệt | Kiểm tra máy chủ |
|---|---|---|---|---|---|
| UBKT được phân công | Theo địa bàn và quyền văn bản | Không nhập lại | Theo nguồn B, không sửa bản sao | Không | Đề nghị đọc_hồ_sơ kiểm tra mã địa bàn và phạm vi từng mục |
| Người được giao xác định độ mật | Mục được giao | Không | Ghi mức đã xác định theo căn cứ | Chờ quyết định thẩm quyền | Đề nghị ghi_độ_mật kiểm tra phân quyền riêng |
| Hệ thống khi nhận B | Đúng nguồn | Tự tạo mục | Cập nhật cùng mục | Không | Đề nghị liên_kết_kế_hoạch chỉ gọi nội bộ khi ghi B |
| Đơn vị trên trang chung | Không | Không | Không | Không | Từ chối đọc bảng hồ sơ |

2. **Chuyển trạng thái.** Chưa xây dựng và đang dự thảo chưa sinh mục. B chuyển Đã ban hành thì ghi cùng giao dịch với mục hồ sơ, không cần bấm thêm. Sửa nguồn có lý do cập nhật đúng mục và lưu vết. Chưa có mã địa bàn thì giữ bản B và ghi việc chờ liên kết, tự xử lý lại sau khi xác minh. Không tự xóa hồ sơ khi nguồn bị đính chính.
3. **Dữ liệu dùng chung.**

| Nhóm | Trường và ràng buộc |
|---|---|
| Đơn vị | Mã đơn vị ổn định, mã Hồ sơ địa bàn duy nhất dạng A.29.129.03-… theo bảng đối chiếu được duyệt. Không tự suy từ tên hay mã đảng. |
| Mục hồ sơ | Mã mục, mã đơn vị, nhóm hồ sơ, số văn bản dạng chữ, ngày ban hành, trích yếu bắt buộc với kế hoạch đã ban hành. Nhóm khác dùng danh mục riêng. |
| Truy nguyên | Loại nguồn và mã văn bản nguồn ổn định là cặp duy nhất. Lưu năm, phiên bản nguồn, lần đồng bộ. Sửa số hoặc ngày không sinh mã nguồn khác. |
| Độ mật | Phân biệt chưa xác định và mức đã xác định. Lưu căn cứ, thời điểm và người xác định khi có. Chỉ “Không mật” mới đủ điều kiện lưu tệp về sau. |
| Dành cho đợt sau | Mã tệp Google Drive, tên gốc, tên lưu và thời điểm tải để trống. Chưa tải, đổi tên, chia sẻ hay tạo liên kết tệp. |

4. **Biên.** Hai mã cùng trỏ một hồ sơ thì dừng liên kết để đối chiếu. Hai lần gửi một phiên bản chỉ tạo một mục. Bản đến muộn không ghi đè bản mới. Không đưa văn bản chưa rõ độ mật vào xuất tệp. Văn bản thay thế có số riêng cần xác nhận quan hệ thay thế.
5. **Tương thích.** Giữ nguyên số và ngày trong `van_ban_kh`. Chỉ liên kết bản cũ sau khi xác minh mã nguồn, tránh ghép theo trích yếu. Bản giao diện cũ không phải gửi mã hồ sơ.
6. **Thử.** Đơn vị gửi dự thảo rồi ban hành. UBKT mở đúng địa bàn, kiểm tra từ không có thành một mục. Gửi lại và sửa số, vẫn một mục. Thử cùng số ở đơn vị khác, sai mã, chưa rõ độ mật và Không mật. Không trường hợp nào có nút tải tệp ở đợt này.

**Phiếu thiết kế giao diện C1.** Cán bộ UBKT tra cứu kế hoạch ngay trong Hồ sơ địa bàn. Trên chọn đơn vị, nhóm, năm. Trái là Hệ thống văn bản, giữa là số, ngày, trích yếu, độ mật, phải là nguồn và lịch sử. Dưới có “Xem kế hoạch”. Dùng `task-grid`, `ax-btn`, thêm liên kết nguồn vì số văn bản không duy nhất. Điện thoại thu phần chọn nhóm, mở lịch sử dưới thẻ.

> Đang tải hồ sơ địa bàn. / Chưa có kế hoạch đã ban hành trong năm đã chọn. / Đã liên kết kế hoạch với hồ sơ địa bàn. / Chưa xác định được mã hồ sơ. Đề nghị đối chiếu đơn vị.

## A. Trang thu thập báo cáo

Theo `PublicSubmission.tsx`, `ReportForm.tsx` và `docs/SPEC.md` của phân hệ, giữ tìm kiếm trực tiếp và trang chung không cần tài khoản. Chi bộ qua 6 bước, đảng bộ có UBKT qua 7 bước, tương ứng 5 và 6 lần chuyển nếu đi thẳng, chưa kể chọn, nhập và nộp. Đề nghị hai màn hình, một lần chuyển sau chọn đơn vị, rồi một lần bấm nộp. Biên nhận thay ngay phần nhập. Đây là mục tiêu thiết kế, chưa đo thao tác thực tế. Nguy cơ chọn nhầm chi bộ trùng tên, bỏ trống số 0, nhầm phần cấp ủy với phần UBKT và nhập lại văn bản là nhận định từ mã, chưa có thống kê tần suất.

| Vai trò | Xem | Thêm | Sửa | Duyệt | Kiểm tra máy chủ |
|---|---|---|---|---|---|
| Người nộp không đăng nhập | A1 danh mục, A2 bản đang nhập | Nộp theo kỳ | Nộp lại theo quy định | Không | RLS danh mục, `tdk_nop_cong_khai`, `tdk_nop_thang` kiểm tra kỳ, đơn vị, mã khi cần và trạng thái |
| UBKT | Báo cáo và thẩm định | Nhận định | Trả lại có lý do | Xác nhận đạt | `tdk_is_ubkt()`, RLS và kiểm soát chuyển trạng thái |
| Quản trị kỹ thuật | Nhật ký lỗi đã lọc | Không | Không | Không | Đề nghị chính sách riêng cho nhật ký, không mở quyền xem thẩm định |

### A1. Chọn đơn vị

1. **Quyền** theo bảng A. Không cho tìm kiếm báo cáo đã nộp.
2. **Chuyển trạng thái.** Người nộp gõ tên, chọn dòng để mở A2 nếu chỉ có một kỳ phù hợp. Nhiều kỳ thì chọn kỳ trước khi tiếp tục. Đổi đơn vị không cần lý do, giữ nháp cũ riêng.
3. **Dữ liệu.** Bắt buộc mã đơn vị và kỳ đang mở. Suy biểu từ danh mục, loại hình chỉ là bộ lọc tùy chọn. Hiện cấp trên cạnh tên trùng, không đưa đơn vị ngoài phạm vi vào biểu.
4. **Biên.** Không chọn tự động kết quả đầu. Hai “Chi bộ 1” phải phân biệt được. Kỳ vừa đóng thì yêu cầu chọn lại. Chạm gợi ý trước khi ô mất tiêu điểm.
5. **Tương thích.** Giữ khóa nháp theo đơn vị và kỳ, giữ lối vào tháng, sáu tháng và năm, không đổi luồng biểu khác.
6. **Thử.** Mở không đăng nhập ở 375 px, gõ “Chi bộ 1”, chạm đúng cấp trên, đổi kỳ và quay lại. Kiểm tra bản nháp không đi theo đơn vị khác. Thử kỳ đóng và mất mạng.

**Phiếu thiết kế giao diện A1.** Người nộp chọn đúng đơn vị ngay khi mở trang. Trên là ô “Tìm đơn vị”, giữa là tên và cấp trên, dưới là kỳ khi cần chọn. Dùng `public-main`, tìm kiếm sẵn có và `setUnit`, bổ sung dòng cấp trên để phân biệt tên trùng. Điện thoại đặt danh sách ngay trên bàn phím, chặn mất tiêu điểm khi chạm.

> Đang tải danh mục đơn vị. / Chưa tìm thấy đơn vị. Đề nghị nhập lại tên. / Đã chọn đơn vị. Đề nghị chọn kỳ báo cáo. / Chưa tải được danh mục. Đề nghị thử lại.

### A2. Nhập, nộp và nhận kết quả tiếp nhận

1. **Quyền** theo bảng A. Chỉ UBKT xem kết quả `tdk_tham_dinh` và `tdk_private.tham_dinh_thang`. Biên nhận không có nhận định.
2. **Chuyển trạng thái.** Đơn vị nhập nháp → Nộp báo cáo → nhận biên nhận khi máy chủ xác nhận. UBKT trả lại kèm lý do thì được nộp lại. Xác nhận đạt thì ngừng nhận thay thế. Lỗi hoặc chưa rõ kết quả giữ nháp và không báo thành công.
3. **Dữ liệu.** Số lượng đang hiện bắt buộc là số nguyên không âm, kể cả 0. Chỉ hỏi số phải xem xét kỷ luật khi có vi phạm. Có UBKT mới mở B6. Các ô văn bản, ngày văn bản tùy chọn. Bỏ dòng trắng, dòng có dữ liệu thiếu loại lấy Kế hoạch theo đặc tả. Giữ thông tin người nộp và mã xác minh hiện hành. Không lấy họ tên làm đối tượng. Chỉ dùng lại văn bản B ở phía có quyền, không trả bản B ra trang chung.
4. **Biên và lỗi cần sửa.** Cả nhánh tháng và nhánh thường tại `PublicSubmission.tsx` (dòng 159, 207 tại bản rà soát) đang gọi `setNotice(error.message)`. Bỏ hiển thị trực tiếp ở cả hai. Máy chủ trả mã tình huống an toàn, chi tiết lỗi chỉ ghi phía quản trị, lọc nội dung báo cáo, mã xác minh và thông tin liên hệ. Không đưa chi tiết vào trình duyệt, nhật ký phía đơn vị hoặc biên nhận. Chặn bấm nộp liên tiếp.

| Tình huống | Câu cho đơn vị | Xử lý |
|---|---|---|
| Số chưa nhập | Đề nghị nhập số lượng. Nếu không phát sinh, nhập 0. | Mở đúng mục và đưa con trỏ về ô thiếu |
| Cần xác minh | Đề nghị nhập lại mã xác nhận. | Mở ô mã, giữ nội dung |
| Kỳ đã đóng | Kỳ báo cáo đã kết thúc. Đề nghị liên hệ Ủy ban Kiểm tra. | Giữ nháp, cho chọn kỳ khác |
| Mất kết nối sau khi nộp | Chưa xác nhận được việc tiếp nhận. Đề nghị kiểm tra kết nối và thử lại. | Dùng lại mã lần nộp |
| Lỗi khác | Chưa nộp được báo cáo. Đề nghị thử lại sau. | Giữ nháp, không chuyển nguyên văn lỗi |

5. **Tương thích.** Giữ hai hàm nộp và kết quả thành công `ok`, chuẩn hóa lỗi từ máy chủ để bản cũ cũng chỉ nhận câu an toàn. Giữ nhận diện yêu cầu mã của bản cũ. Dùng `normalizeDraftReport` khi mở nháp cũ. Không chuyển quy tắc thẩm định thành điều kiện chặn nộp.
6. **Thử.** Không đăng nhập, thử chi bộ và đảng bộ có UBKT, bỏ trống số rồi nhập 0, bỏ trống văn bản, tắt B6. Thử riêng tháng và năm với lỗi giả chứa chuỗi kỹ thuật, kiểm tra chuỗi không xuất hiện ở phản hồi công khai, trang hay nhật ký trình duyệt. Thử mất mạng, gửi lại, nhận đúng một biên nhận. UBKT trả lại rồi xác nhận đạt, kiểm tra khả năng nộp lại ở từng thời điểm.

**Phiếu thiết kế giao diện A2.** Đơn vị khai và nộp trên một trang. Trên giữ tên, kỳ và “Đổi đơn vị”. Giữa trái là các mục, phải là phần nhập theo thứ tự thông tin chung, kế hoạch, kiểm tra, giám sát, UBKT nếu có, kỷ luật. Kỳ tháng dùng biểu tháng. Dưới là thông tin người nộp và “Nộp báo cáo”. Dùng `ReportForm`, `ActivityCard`, `public-receipt`, `facts`. Thay chuyển bước bắt buộc bằng mục thu mở để quay lại ô thiếu. Điện thoại xếp dọc, mở mục lỗi đầu tiên, đặt nút dưới vùng nhập.

> Đang mở biểu báo cáo. / Chưa có số liệu. Đề nghị nhập các ô bắt buộc. / Đã tiếp nhận báo cáo. / Chưa nộp được báo cáo. Đề nghị thử lại sau.


## D. Tương thích iCPV

Căn cứ khảo sát chỉ xem ngày 22/12/2026 trong `iCPV_cau_truc.md`, mục 3a–3f. Phân biệt Danh mục công việc đơn vị, Quản lý nhiệm vụ và Nộp sản phẩm công việc → Cập nhật. Sản phẩm chuẩn gắn trục và quý. Một nhiệm vụ được giao có thể có nhiều văn bản minh chứng. Không suy việc đánh giá cá nhân từ tình trạng kế hoạch B.

### Bảng ánh xạ trường iCPV

| Trường iCPV | Lấy từ đâu trong hệ thống | Còn thiếu gì hoặc cần đối chiếu |
|---|---|---|
| Mã công việc | Bảng đối chiếu mã sản phẩm với mã iCPV | Cần mã do iCPV cấp khi cập nhật hàng loạt. Không dùng mã nhiệm vụ nội bộ thay thế |
| Trạng thái | Trạng thái sản phẩm chuẩn | Mặc định Hoạt động trên iCPV, không lấy trạng thái ban hành |
| Tên công việc * | Tên nhiệm vụ hoặc trích yếu đã rà soát | Xác nhận tên sản phẩm, tối đa 2.000 ký tự, không tự cắt |
| Trục kết quả trọng tâm * | Người có thẩm quyền chọn từ sáu trục bên dưới | Thiếu mã danh mục và quyết định gán trục, không tự chọn trục 4 |
| Kỳ đánh giá * | Quý và năm được chọn, đối chiếu kỳ chính thức | Cần mã kỳ. Đã thấy quý III, IV/2026 và I/2027. Bỏ kỳ thử, không mặc định đã mở cả năm |
| Đơn vị | Mã đơn vị phụ trách và bảng đối chiếu | iCPV mặc định đơn vị tài khoản. Xác minh khi khác đơn vị ban hành |
| Kết quả đầu ra | Loại sản phẩm do người lập xác nhận | Chọn một trong tám loại bên dưới, không suy chỉ từ đuôi tệp |
| Thời hạn hoàn thành * | Hạn nhiệm vụ được giao, kể cả gia hạn đã duyệt | Ngày dd/mm/yyyy. Không lấy hạn chung B3 thay cho từng nhiệm vụ |
| Điểm chuẩn * | Định mức sản phẩm được duyệt | Số, iCPV mặc định 10. Cần xác nhận trước khi xuất |
| Hệ số độ khó * | Mức được giao cho sản phẩm | Chọn 100%, 110% hoặc 120%. Thiếu nguồn phê duyệt |
| Điểm quy đổi tối đa | iCPV tự tính | Không tự đặt công thức, chờ mẫu để biết có cột nhập hay không |
| Ghi chú | Ghi chú đã rà soát | Tùy chọn, loại thông tin thẩm định nội bộ |
| Tệp đính kèm sản phẩm chuẩn | Văn bản đủ quyền sử dụng | Tùy chọn, tám định dạng bên dưới, 45 MB/tệp và 100 MB tổng. C chưa lưu tệp |
| Loại, tình trạng giao | Đối chiếu nhiệm vụ Thường xuyên hoặc Có thời hạn và giao cấp dưới | Thấy ở danh sách, chưa xác nhận là trường nhập. Không đồng nhất quá hạn, bị từ chối và hoàn thành với đánh giá |
| Ngày hoàn thành thực tế | Ngày kết thúc thực tế đã xác minh | Cần để tính điểm tiến độ. Không lấy ngày nộp hoặc ngày ký thay thế |
| Tự đánh giá mức độ hoàn thành chất lượng | Cá nhân tự chọn | Cần để tính điểm. Các mức 100%, 75%, 50%, 25%, 0%. Không tự tính từ kết quả UBKT |
| Đề xuất vượt chất lượng | Cá nhân đánh dấu | Tùy chọn, chỉ khi chọn 100%, bỏ dấu khi giảm mức |
| Mô tả chi tiết kết quả | Kết quả thực hiện đã được phép trích xuất | Cần mô tả hoặc ít nhất một tệp minh chứng thực có. Chỉ ghi tên tệp không đáp ứng |
| Dòng minh chứng — Số văn bản | Số tại C hoặc cặp `qd_so`, `tb_so` của hoạt động tương ứng | Một văn bản một dòng. Giữ số 0 đầu, dấu gạch và ký hiệu, tránh nhân đôi cùng nguồn |
| Dòng minh chứng — Ngày ban hành | Ngày tại C hoặc `qd_ngay_ky`, `tb_ngay` cùng văn bản | dd/mm/yyyy. Không ghép số quyết định với ngày thông báo |
| Dòng minh chứng — Ô chọn thứ ba | Chưa xác định | Chưa mở được danh sách, chưa coi là loại văn bản |
| Dòng minh chứng — Tệp | Tệp đã xác định Không mật, đúng quyền và được phép cung cấp | Nhiều tệp mỗi dòng, tối đa 20 MB/tệp. PDF, DOC, DOCX, XLS, XLSX, JPG, JPEG, PNG. Chưa hỗ trợ lấy tệp cấp dưới |

Dấu * chỉ trường bắt buộc khi tạo sản phẩm chuẩn. Tám định dạng trên cũng áp dụng cho tệp đính kèm sản phẩm chuẩn.

| Trục | Nội dung theo danh mục đã khảo sát |
|---|---|
| 1 | Thực hiện mục tiêu phát triển kinh tế - xã hội và nhiệm vụ chính trị được giao |
| 2 | Hoàn thiện thể chế, đẩy mạnh phân cấp, phân quyền gắn với kiểm tra, giám sát |
| 3 | Thúc đẩy phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số |
| 4 | Xây dựng Đảng và hệ thống chính trị trong sạch, vững mạnh, giữ gìn đoàn kết, thống nhất nội bộ, phòng, chống tham nhũng, lãng phí, tiêu cực |
| 5 | Phát triển văn hóa, con người, bảo đảm an sinh xã hội, nâng cao đời sống nhân dân |
| 6 | Củng cố quốc phòng, an ninh, giữ vững ổn định chính trị - xã hội, nâng cao hiệu quả đối ngoại và hội nhập quốc tế |

Tám loại kết quả đầu ra gồm Văn bản / Tài liệu, Báo cáo tổng hợp, Quyết định / Chỉ thị, Kế hoạch thực hiện, Sản phẩm phần mềm, Hội nghị / Hội thảo, Kết quả kiểm tra / Giám sát và Khác.

### D1. Chọn phạm vi và rà soát sản phẩm

1. **Quyền cho D1 và D2.**

| Vai trò | Xem | Thêm | Sửa | Duyệt | Kiểm tra máy chủ đề nghị |
|---|---|---|---|---|---|
| Cá nhân đăng nhập | Sản phẩm được giao cho mình | Lập bảng riêng | Bổ sung ánh xạ trong bản làm việc | Không | lọc_sản_phẩm kiểm tra mã người nhận việc |
| Cán bộ được ủy quyền | Một đơn vị hoặc một người thuộc phạm vi | Lập bảng theo quý | Đối chiếu mã | Không | lọc_sản_phẩm và xuất_theo_quý kiểm tra ủy quyền và quyền từng văn bản |
| Người nộp công khai | Không | Không | Không | Không | Từ chối cả xem trước và tải |

2. **Chuyển trạng thái.** Người lập chọn phạm vi → rà soát → đủ thông tin hoặc cần bổ sung. Đổi quý phải lập lại kết quả, không cần lý do. Không duyệt thay trên iCPV.
3. **Dữ liệu.** Bắt buộc năm, quý I–IV và đúng một người hoặc một đơn vị. Nối bằng mã phân công đã xác minh, không dùng tên người ghi nhật ký. Một dòng mỗi sản phẩm trong kỳ. Giữ mã nguồn để nối minh chứng. Chưa gán được kỳ thì tách ra đối chiếu.
4. **Biên.** Nhiệm vụ kéo dài qua quý dùng kỳ đánh giá được giao. Nhiều người cùng thực hiện không nhân bản sản phẩm của đơn vị. Không cho xuất vượt quyền khi thay mã người.
5. **Tương thích.** Dùng bảng đối chiếu riêng, không sửa `ubkt_tasks` hay nhật ký cũ. Thiếu mã iCPV không đủ điều kiện cập nhật.
6. **Thử.** Đăng nhập cá nhân mẫu, chọn quý I/2027, đối chiếu hai nhiệm vụ cùng mã sản phẩm. Thử đổi sang người khác ngoài quyền. Đăng nhập người được ủy quyền, chọn đơn vị, kiểm tra không lẫn quý IV/2026 và không đếm đôi.

**Phiếu thiết kế giao diện D1.** Người lập kiểm tra danh mục quý trước khi xuất. Trên chọn năm, quý, phạm vi. Giữa trái bảng sản phẩm, phải trường còn thiếu. Dưới “Xem minh chứng”. Dùng `task-grid`, `ax-btn`, thêm bảng ánh xạ do mã hai hệ thống khác nhau. Điện thoại chọn phạm vi trước rồi xem thẻ sản phẩm.

> Đang tổng hợp sản phẩm. / Chưa có sản phẩm trong kỳ đã chọn. Đề nghị kiểm tra kỳ. / Đã lập danh mục sản phẩm theo quý. / Chưa xác định được phạm vi. Đề nghị kiểm tra phân công.

### D2. Đối chiếu minh chứng và xuất bảng tính

1. **Quyền** theo D1, kiểm tra lại tại thời điểm xuất. Không tự đăng nhập, gửi đánh giá hay truyền tệp cho iCPV.
2. **Chuyển trạng thái.** Người lập chọn tạo mới hoặc cập nhật → xem trước → xuất bản đối chiếu. Chỉ mở xuất theo mẫu sau khi kiểm tra đúng mẫu tương ứng. Tải lại không thay đổi nhiệm vụ, không cần lý do.
3. **Dữ liệu.** Đề nghị một tệp Excel .xlsx cho phạm vi đã chọn, trang “Sản phẩm” và “Minh chứng” nối bằng mã sản phẩm và kỳ. Một dòng minh chứng cho mỗi văn bản, danh sách tệp cùng dòng, không nhúng tệp. Khi có mẫu, xuất riêng danh mục đúng thứ tự, tên cột, kiểu ô và số trang của mẫu tạo mới hoặc cập nhật theo Mã công việc. iCPV nhận .xlsx, .xls, .csv tối đa 10 MB cho danh mục. Chưa có căn cứ nhập hàng loạt minh chứng, giữ bảng đối chiếu để nhập tại Nộp sản phẩm công việc.
4. **Biên.** Loại dữ liệu ngoài quyền và tài liệu chưa xác nhận Không mật khỏi bản xuất. Không dùng tệp bị loại để đáp ứng điều kiện minh chứng. Chặn cập nhật thiếu mã hoặc trùng mã trong kỳ. Tách lô dưới giới hạn nếu vượt 10 MB, giữ liên kết từng sản phẩm. Ghi số văn bản dưới dạng chữ, không thực thi công thức từ nội dung nhập.
5. **Tương thích.** Phiên bản mẫu độc lập với dữ liệu gốc. Khi chưa có mẫu hoặc mẫu thay đổi chỉ xuất bản đối chiếu, không ghi là nhập được. Chưa khảo sát mục Chi tiết của Bảng giám sát hoặc mẫu Báo cáo số.
6. **Thử.** Cán bộ được ủy quyền chọn một đơn vị và quý, xem một sản phẩm có hai văn bản, một văn bản có hai tệp. Kiểm tra số dòng lần lượt 1 và 2. Thử tệp đúng 20 MB, vượt 20 MB, sai định dạng, thiếu mô tả lẫn tệp, thiếu mã cập nhật và thu hồi quyền trước khi tải. Mở lại bảng kiểm tra ngày, số 0 đầu và không lẫn dữ liệu ngoài quyền.

**Phiếu thiết kế giao diện D2.** Người lập kiểm tra từng dòng và tải bảng quý. Trên hiện phạm vi, kỳ và cách nhập. Giữa trái sản phẩm, phải số, ngày, tệp và tình trạng minh chứng. Dưới là số dòng đủ điều kiện và “Xuất bảng đối chiếu”. Dùng `task-grid`, `ax-btn`, `#moduleToast`, thêm nhóm văn bản theo sản phẩm để giữ quan hệ một với nhiều. Điện thoại mở từng sản phẩm, chọn xuất ở cuối danh sách.

> Đang kiểm tra minh chứng. / Chưa có minh chứng. Đề nghị kiểm tra kết quả thực hiện. / Đã lập bảng đối chiếu. / Chưa xuất được bảng. Đề nghị thử lại.

## Câu hỏi cần đồng chí Kaz quyết định

1. **Phạm vi 52 tổ chức đảng trực thuộc.** Xin đối chiếu từng mã ở hai bảng đầu với danh sách chính thức năm 2027, chỉ rõ đơn vị đổi tên, chuyển cấp, hợp nhất hoặc khác phạm vi và ngày hiệu lực. Có theo dõi riêng các chi bộ thuộc đảng bộ ở bảng thứ ba không? Không loại hai dòng theo suy đoán và chưa dùng 54 làm mẫu số thay 52.
2. **B.** Với đảng ủy, trường có chi ủy có áp dụng không và dùng điều kiện nào? Đơn vị xác minh lần nộp lại bằng cách nào? Ai được đính chính hoặc chuyển lùi sau ban hành? Có cho nhiều kế hoạch cùng năm không? Xin xác nhận hạn dự kiến, nguồn phân công địa bàn, cách tính khi chưa khai và thẩm quyền đổi hạn.
3. **C.** Xin cung cấp bảng mã địa bàn được duyệt, nhóm hồ sơ, thẩm quyền xác định độ mật, phạm vi cho phép lưu thông tin mô tả và cách xử lý văn bản thay thế.
4. **A.** Có cho phép lấy lại dữ liệu B sau xác minh đơn vị không? Khi chưa có quyết định, chỉ liên kết phía có quyền. Xin duyệt câu thông báo mới trước khi triển khai.
5. **D.** Ai được lập bảng cho người khác, ai gán trục, kỳ, điểm và hệ số? Xin xác nhận hai mẫu nhập, ô chọn thứ ba, khả năng nhập minh chứng hàng loạt và phạm vi được phép chuyển sang iCPV.

### Danh mục để đối chiếu câu 1

Nguồn tại nhánh gốc `a6dcfec` gồm `apps/bao-cao-ktgs/src/demoData.json` (tdk_units), `apps/bao-cao-ktgs/scripts/gen_units.py` và `supabase/migrations/20261203090000_tham_dinh_ktgs_qd225.sql`. Đối chiếu 108 dòng tổ chức đảng theo mã, tên, nhóm, biểu và mã cấp trên. Tên giữ nguyên từ nguồn, kể cả cách viết hoa. Nhóm đảng bộ giữ tên tổ chức, cột loại ghi đảng ủy theo biểu B. Với biểu A, B có mã cấp trên trống, cấp trực tiếp được diễn giải theo hướng dẫn phân hệ và cách sinh danh mục. Các dòng khác tra đúng mã cấp trên. Không gộp bảy dòng cơ quan, chủ thể báo cáo thuộc biểu C, D, E, X vào tổ chức đảng.

Theo `src/demoThang.ts` và `supabase/migrations/20261231140000_so_lieu_ktgs_thang.sql`, G là biểu B, I là biểu A không có mã cấp trên, J là biểu A có mã cấp trên. Số dòng G và I trong mẫu cộng lại là 12 + 42 = 54. Nhóm J có 54 dòng khác, không cộng vào cấp phường. Đây là kiểm kê nguồn, chưa xác nhận hiện trạng tổ chức năm 2027.


#### Chi bộ trực thuộc Đảng ủy phường (42)

| Mã | Tên trong nguồn | Loại | Trực thuộc |
|---|---|---|---|
| CB001 | Chi bộ Ban Xây dựng Đảng Đảng ủy phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB002 | Chi bộ Văn phòng Đảng ủy phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| QS | Chi bộ Quân sự phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB003 | Chi bộ Cơ quan Ủy ban kiểm tra Đảng ủy phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB004 | Chi bộ Cơ quan Hội đồng nhân dân phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB005 | Chi bộ Cơ quan Ủy ban Mặt trận Tổ quốc Việt Nam phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB006 | Chi bộ Trung tâm Chính trị phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB008 | Chi bộ phòng Văn hóa - Xã hội phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB009 | Chi bộ phòng Kinh tế, Hạ tầng và Đô thị phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB010 | Chi bộ Trung tâm phục vụ hành chính công phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB011 | Chi bộ Cơ sở Trạm Y Tế phường Tân Mỹ | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB012 | Chi bộ cơ sở Trung tâm Cung ứng Dịch vụ công phường Tân Mỹ | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB040 | Chi bộ Phòng Nội vụ | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB008B | Chi bộ phòng Văn hóa - Khoa học | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB013 | Chi bộ cơ sở Ban Quản lý dự án đầu tư xây dựng phường Tân Mỹ | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB014 | Chi bộ khu phố 1 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB015 | Chi bộ Khu phố 2 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB016 | Chi bộ khu phố 3 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB017 | Chi bộ khu phố 4 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB007 | Chi bộ Văn phòng Hội đồng nhân dân và Ủy ban nhân dân phường | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB018 | Chi bộ khu phố 5 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB019 | Chi bộ khu phố 6 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB020 | Chi bộ khu phố 7 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB021 | Chi bộ khu phố 8 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB022 | Chi bộ khu phố 9 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB023 | Chi bộ khu phố 10 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB024 | Chi bộ khu phố 11 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB025 | Chi bộ khu phố 12 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB026 | Chi bộ khu phố 13 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB027 | Chi bộ khu phố 14 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB028 | Chi bộ khu phố 15 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB029 | Chi bộ khu phố 16 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB030 | Chi bộ khu phố 17 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB031 | Chi bộ khu phố 18 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB032 | Chi bộ khu phố 19 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB033 | Chi bộ khu phố 20 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB034 | Chi bộ khu phố 21 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB035 | Chi bộ khu phố 22 | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB036 | Chi bộ CTY CP trường TH,THCS & THPT quốc tế CANADA | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB037 | Chi bộ CTY TNHH TMSX TIẾN HÙNG | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB038 | Chi bộ CTY CP ĐỨC KHẢI | Chi bộ | Đảng ủy phường Tân Mỹ |
| CB039 | Chi bộ Cty CP SohaFarm | Chi bộ | Đảng ủy phường Tân Mỹ |

#### Đảng ủy trực thuộc Đảng ủy phường (12)

| Mã | Tên trong nguồn | Loại | Trực thuộc |
|---|---|---|---|
| TT001 | Đảng bộ Trường Mầm non Phú Mỹ | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT002 | Đảng bộ Trường Tiểu học Lê Văn Tám | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT003 | Đảng bộ Trường Tiểu học Đinh Bộ Lĩnh | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT004 | Đảng bộ trường Tiểu học Phạm Hữu Lầu | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT005 | Đảng bộ Trường Tiểu học Phú Mỹ | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT006 | Đảng bộ Trường THCS Hoàng Quốc Việt | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT007 | Đảng bộ Trường THCS Phạm Hữu Lầu | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT008 | Đảng bộ Trường THPT Ngô Quyền | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT009 | Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7 | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT010 | Đảng bộ Công ty Cổ phần Sữa Việt Nam | Đảng ủy | Đảng ủy phường Tân Mỹ |
| TT011 | Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập | Đảng ủy | Đảng ủy phường Tân Mỹ |
| CA | Đảng bộ Công an phường Tân Mỹ | Đảng ủy | Đảng ủy phường Tân Mỹ |

#### Chi bộ thuộc các đảng bộ (54)

| Mã | Tên trong nguồn | Loại | Trực thuộc |
|---|---|---|---|
| TT001.CB001 | Chi bộ 1 | Chi bộ | TT001 · Đảng bộ Trường Mầm non Phú Mỹ |
| TT001.CB002 | Chi bộ 2 | Chi bộ | TT001 · Đảng bộ Trường Mầm non Phú Mỹ |
| TT002.CB002 | Chi bộ 2 | Chi bộ | TT002 · Đảng bộ Trường Tiểu học Lê Văn Tám |
| TT002.CB001 | Chi bộ 1 | Chi bộ | TT002 · Đảng bộ Trường Tiểu học Lê Văn Tám |
| TT003.CB001 | Chi bộ 1 | Chi bộ | TT003 · Đảng bộ Trường Tiểu học Đinh Bộ Lĩnh |
| TT003.CB002 | Chi bộ 2 | Chi bộ | TT003 · Đảng bộ Trường Tiểu học Đinh Bộ Lĩnh |
| TT004.CB001 | Chi bộ 1 | Chi bộ | TT004 · Đảng bộ trường Tiểu học Phạm Hữu Lầu |
| TT004.CB002 | Chi bộ 2 | Chi bộ | TT004 · Đảng bộ trường Tiểu học Phạm Hữu Lầu |
| TT005.CB001 | Chi bộ 1 | Chi bộ | TT005 · Đảng bộ Trường Tiểu học Phú Mỹ |
| TT005.CB002 | Chi bộ 2 | Chi bộ | TT005 · Đảng bộ Trường Tiểu học Phú Mỹ |
| TT006.CB001 | Chi bộ 1 | Chi bộ | TT006 · Đảng bộ Trường THCS Hoàng Quốc Việt |
| TT006.CB002 | Chi bộ 2 | Chi bộ | TT006 · Đảng bộ Trường THCS Hoàng Quốc Việt |
| TT007.CB001 | Chi bộ 1 | Chi bộ | TT007 · Đảng bộ Trường THCS Phạm Hữu Lầu |
| TT007.CB002 | Chi bộ 2 | Chi bộ | TT007 · Đảng bộ Trường THCS Phạm Hữu Lầu |
| TT008.CB001 | Chi bộ 1 | Chi bộ | TT008 · Đảng bộ Trường THPT Ngô Quyền |
| TT008.CB002 | Chi bộ 2 | Chi bộ | TT008 · Đảng bộ Trường THPT Ngô Quyền |
| TT008.CB003 | Chi bộ 3 | Chi bộ | TT008 · Đảng bộ Trường THPT Ngô Quyền |
| TT009.CB001 | Chi bộ Văn phòng | Chi bộ | TT009 · Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7 |
| TT009.CB002 | Chi bộ Vận chuyển Vận hành trạm | Chi bộ | TT009 · Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7 |
| TT009.CB003 | Chi bộ Dịch vụ Vệ sinh Môi trường | Chi bộ | TT009 · Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7 |
| TT009.CB004 | Chi bộ Dịch vụ Đô thị | Chi bộ | TT009 · Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7 |
| TT010.CB001 | Chi bộ Chi nhánh Hà Nội | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB002 | Chi bộ Chi nhánh - Nhà máy Sữa Đà Nẵng | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB003 | Chi bộ Nhà máy Nước giải khát Việt Nam | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB004 | Chi bộ Nhà máy Sữa Bình Định | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB005 | Chi bộ Nhà máy Sữa bột Việt Nam | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB006 | Chi bộ Nhà máy Sữa Cần Thơ | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB007 | Chi bộ Nhà máy sữa Dielac | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB008 | Chi bộ Nhà máy Sữa Lam Sơn | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB009 | Chi bộ Nhà máy Sữa Nghệ An | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB010 | Chi bộ Nhà máy Sữa Sài Gòn | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB011 | Chi bộ Nhà máy sữa Thống Nhất | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB012 | Chi bộ Nhà máy sữa Tiên Sơn (Bắc Ninh) | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB013 | Chi bộ Nhà máy sữa Trường Thọ | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB014 | Chi bộ Nhà máy Sữa Việt Nam | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB015 | Chi bộ Trang trại bò sữa Bình Định | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB016 | Chi bộ Trang trại Bò sữa Hà Tĩnh | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB017 | Chi bộ Trang trại bò sữa Nghệ An | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB018 | Chi bộ Trang trại Bò sữa Như Thanh - Thanh Hóa | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB019 | Chi bộ Trang trại bò sữa Thanh Hóa | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB020 | Chi bộ Trang trại bò sữa Tuyên Quang | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB021 | Chi bộ Trang trại bò sữa Vinamilk Đà Lạt | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB022 | Chi bộ Trang trại Bò sữa Tây Ninh | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB023 | Chi bộ Trung tâm Kho vận- Sản xuất và Phân phối phía Bắc Kho vận Hà Nội | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB024 | Chi bộ Trung tâm Kho vận và Phân phối phía Nam | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB025 | Chi bộ Văn phòng Công ty | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT010.CB026 | Chi bộ Văn phòng CTy TNHH MTV Bò sữa Việt Nam | Chi bộ | TT010 · Đảng bộ Công ty Cổ phần Sữa Việt Nam |
| TT011.CB001 | Chi bộ Hành chính | Chi bộ | TT011 · Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập |
| TT011.CB002 | Chi bộ Hậu cần | Chi bộ | TT011 · Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập |
| TT011.CB003 | Chi bộ Ngoại trú | Chi bộ | TT011 · Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập |
| TT011.CB004 | Chi bộ Nội trú | Chi bộ | TT011 · Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập |
| CA.CB1 | Chi bộ Cảnh sát khu vực | Chi bộ | CA · Đảng bộ Công an phường Tân Mỹ |
| CA.CB2 | Chi bộ Tổng hợp - An Ninh | Chi bộ | CA · Đảng bộ Công an phường Tân Mỹ |
| CA.CB3 | Chi bộ Cảnh sát Phòng chống tội phạm - Cảnh sát Trật tự | Chi bộ | CA · Đảng bộ Công an phường Tân Mỹ |
