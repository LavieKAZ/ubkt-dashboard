# Phiếu 27B — Chỉnh sửa sau nghiệm thu

Tiếp tục trên nhánh `ux/nhap-kieu-excel` từ commit `325247e`. Bản vá `.p27b.patch` chỉ chứa thay đổi sau commit đó. Mục B.3 của phiếu 27 gốc cũng được sửa trực tiếp để khớp thứ tự mới. Tệp phiếu gốc nằm ngoài kho.

| Mục | Kết quả |
|---|---|
| 1–3 | Dòng nhập và dòng chờ khớp cột. Tab và Excel đi theo Số văn bản → Nội dung → Chủ trì → Phối hợp → Thời hạn. Dòng nhập giữ nền đặc khi cuộn, mọi dòng chờ có nền vàng và nút Tách nằm trong ô D. |
| 4 | Một khóa ở STT. Khóa VPĐU áp dụng khi `vpduAssessment = "Hoàn thành"` và loại nhiệm vụ khác `thuong_xuyen`. |
| 5 | Thanh lý do có giá trị cũ/mới, Lưu và Hủy. Enter lưu, Esc hủy và khôi phục ô. |
| 6 | Điều chỉnh nằm trong dòng thời gian, gộp theo `changed_at`, hiển thị ngày, giờ, vai trò và giá trị tiếng Việt. Có bộ lọc Điều chỉnh. |
| 7 | Khung rà soát liệt kê từng dòng và tình trạng cập nhật, chọn chủ trì và cuộn tới đúng STT. |

## Nghiệm thu bổ sung theo phụ lục cuộn dòng nhập

- Áp `27b-sua-cuon-dong-nhap.diff` bằng `git apply --3way`. Giải quyết xung đột CSS với phần căn cột đã có và commit riêng tại `1d0a24f`. Dòng nhập có nền đặc theo bộ màu hệ thống, theo dõi chiều cao hàng tiêu đề bằng `ResizeObserver` và có bóng khi cuộn.
- Kiểm tra cả chế độ thường và toàn màn hình tại `scrollTop = 1500`, `scrollLeft = 300` và khi cuộn dọc 2.000 px tới cuối chiều ngang. Kiểm tra lớp phủ tại ô Số văn bản và Nội dung, cùng việc cập nhật chiều cao sau khi thay đổi hàng tiêu đề.
- Giữ thứ tự Tab và Excel từ mục B.3, hai ô vai trò trong cột D, nền vàng cho dòng chờ và các luồng lý do, nhật ký, khóa, rà soát. Thêm kiểm thử gộp trên mock và xác nhận thẻ đã xử lý biến mất, số nhóm giảm.
- Chạy lại toàn bộ 9 bài PGlite, Playwright Phiếu 27B và hồi quy Phiếu 27. Đã tạo lại 10 ảnh nghiệm thu. Không chạy SQL lên CSDL thật và không merge.

## Tệp thay đổi

- `assets/task-intake.20261228.js`, `assets/task-grid-final.20261228.js`, `assets/task-grid-final.20261228.css`, `assets/task-workmode.20261228.js` xử lý bảng nhập, thanh lý do, nhật ký và khung rà soát.
- `supabase/migrations/20261228090000_vpdu_sua_va_luu_vet.sql` và `supabase/tests/vpdu-sua-luu-vet.pglite.mjs` cập nhật điều kiện khóa và ca thường xuyên.
- `tools/demo/mock-supabase.js`, `tools/demo/test_p27.py`, `tools/demo/test_p27b.py` và [10 ảnh nghiệm thu](../../tools/demo/out/p27b/) bàn giao kiểm thử. Ảnh 01 và ảnh 07 của chế độ thường được chụp sau khi cuộn dọc 1.500 px.
- `docs/codex/KET_QUA_DASHBOARD.md` ghi kết quả.

## Kiểm thử

| Kiểm thử | Kết quả |
|---|---|
| PGlite mới và hồi quy | Đạt cả 9 tệp, gồm phạm vi VPĐU, đăng ký, chỉ mục audit, QĐ225, Điều 32, nhật ký, phối hợp, đối chiếu 12 mẫu và lưu vết. Ca mới xác nhận VPĐU sửa được nhiệm vụ thường xuyên đã có kết quả Hoàn thành. |
| Playwright Phiếu 27B | Đạt thứ tự Tab, ánh xạ dán Excel, màu dòng chờ, cuộn dọc 2.000 px và ngang tới cột cuối ở hai chế độ, Esc và Enter, gộp nhiều trường trong nhật ký, khóa và cuộn tới STT. |
| Playwright Phiếu 27 và kiểm thử khói | Đạt luồng nhập, phối hợp và các màn hình Tổng quan, Sổ theo dõi, bảng tài khoản đơn vị. |

Một số bài PGlite cũ cần chuyển đường dẫn URL hoặc chuẩn hóa CRLF trong bản sao tạm trên Windows, như lần nghiệm thu Phiếu 27. Kiểm thử trình duyệt dùng dữ liệu mock cục bộ. Việc áp dụng migration và đối chiếu dữ liệu thật thuộc bước nghiệm thu triển khai.

---

# Phiếu 30 — Màn hình cập nhật kết quả nhiệm vụ của đơn vị

## Bàn giao

- Bước 0 đã hoàn tất: đọc toàn bộ `C:\Users\Admin\.codex\skills\ky-nang-giao-dien-ktgs\SKILL.md` (bản cài từ bộ kỹ năng Phiếu 30) và áp dụng các mục 1–7: biến `--ui-*`, kích thước đáp ứng, vùng chạm tối thiểu 44px trên điện thoại, ngày `dd/mm/yyyy`, hậu tố phiên bản tài nguyên, không alert/SQL và tự soát ảnh trước khi bàn giao.
- Nhánh: `ux/man-hinh-don-vi`, tạo từ `production-2026-10-03-1506` tại `6e67f1e`. Không merge, không chạy SQL lên Supabase thật.
- Chia thành sáu commit theo A–F, tiêu đề tiếng Việt. Patch cuối được xuất bằng `git format-patch --binary --stdout 6e67f1e..HEAD` tại `D:\Thẩm định hồ sơ\.p30.patch`.
- Commit A–F: `83c7345`, `c2a4a5d`, `9a7dff8`, `6f26659`, `0e9c568`, `HEAD` (commit F).

## Đã thực hiện

- A: dải **Việc cần làm** năm ô KPI, `aria-pressed`, lọc tuần/hạn/quá hạn/trả lại/phối hợp, trạng thái xanh khi đã cập nhật đủ và nhấn mạnh từ thứ Sáu.
- B: cột F có nút **Báo cáo**/**Gửi ý kiến**, mở thẳng phiếu bằng `openTaskLogModal(taskId, null, true)`, hỗ trợ nút báo cáo tuần khi kết quả cũ.
- C: thẻ nhiệm vụ cho màn hình dưới 768px; giữ bộ lọc/tìm kiếm/nguồn, thứ tự ưu tiên và hàng nút 44px; phiếu báo cáo mở toàn màn hình với nút lưu dính đáy.
- D: kỳ báo cáo hiển thị theo tháng + tuần, nút **Đổi tháng**, dấu `*` và viền minh chứng xuất hiện ngay khi chọn đề nghị kết thúc, toast và cập nhật danh sách sau lưu.
- E: hộp gia hạn hiển thị hạn hiện tại/quá hạn, kiểm tra dd/mm/yyyy ngay khi rời ô và nhãn **Chờ duyệt gia hạn** sau gửi.
- F: chỉ ở chế độ đơn vị ẩn hàng chữ cái, toàn màn hình, cấu hình cột và chân bảng; VPĐU/UBKT/Quản trị giữ luồng cũ.

## Trường nghiệp vụ đã dùng

- **Chưa báo cáo tuần này:** `latestProgressAt` chỉ được tính khi `latestProgressUnit` trùng đơn vị hiện tại; bản ghi mới nhất trong `task_progress_logs` (`entry_type = cap_nhat` hoặc `de_nghi_ket_thuc`, `author_role = unit`, `author_unit`/`author_id`) được nạp bổ sung khi cần. Mốc tuần là 00:00 thứ Hai theo giờ Việt Nam, còn `ky_bao_cao` vẫn lưu `YYYY-MM`.
- **Bị trả lại:** dùng `soLanTraLai` trên nhiệm vụ; khi thiếu trường này, đọc nhật ký `entry_type = tra_lai` theo `task_id` và `author_role` đơn vị để xác định báo cáo chưa gửi lại.

## Tệp và ảnh nghiệm thu

- Tệp nguồn: `index.html`, `assets/task-grid-final.20261231.js`, `assets/task-grid-final.20261231b.css`, `assets/task-progress.20261231.js`, `tools/demo/test_p30.py`.
- 13 ảnh trong `tools/demo/out/p30/`: dải 1366, lọc tuần, báo cáo một chạm, dấu bắt buộc, toast, gia hạn/hạn lỗi, thẻ 390 (đầu/cuộn), phiếu 390 chiều cao bàn phím, HĐND phối hợp, VPĐU đối chiếu và trạng thái đã cập nhật đủ. Ảnh `12-vpdu-doi-chieu-1366.png` là ảnh đối chiếu VPĐU ở 1366px; các thay đổi mới đều nằm trong nhánh `body.task-grid-unit-mode`, nên giao diện VPĐU giữ nguyên.

## Kiểm thử

- `node --check assets/task-grid-final.20261231.js` — đạt.
- `node --check assets/task-progress.20261231.js` — đạt.
- `git diff --check` — đạt.
- Chromium headless + DevTools Protocol với mock-supabase: 13/13 ảnh, 0 page exception, 0 console error/warning và 0 HTTP response lỗi. Đã mở và soát thủ công các ảnh 01, 03, 04, 06, 07, 08, 10, 11, 12, 13; sau soát đã ẩn hàng chữ cái trong chế độ đơn vị và sửa trình chạy ảnh để nạp mock trước khi điều hướng.
- `tools/demo/test_p30.py` đã viết đủ các trường hợp H.2; Python/Playwright launcher của môi trường không khả dụng (`python.exe` WindowsApps không khởi chạy), nên kịch bản chưa chạy trực tiếp.
- Các bộ `supabase/tests/*.pglite.mjs`, `test_p27.py`, `test_p27b.py`, `test_p28.py` chưa chạy lại được do không có launcher Python và workspace thiếu package PGlite; không truy cập CSDL thật.

## Chỗ còn vướng

- Không có phiên admin thật; đối chiếu VPĐU được thực hiện bằng mock cục bộ và kiểm tra nhánh điều kiện không thay đổi. Không merge/push và không chạy SQL.
# Phiếu 27 — Nhập kiểu Excel và lưu vết chỉnh sửa

- Nền: `origin/production-2026-10-03-1506` tại `28ff33c`, sau khi fetch. Nhánh bàn giao `ux/nhap-kieu-excel`, năm commit theo phần A–E.
- Bản vá nhị phân `.p27.patch` nằm ngoài thư mục kho. Ảnh dùng mock cục bộ nằm trong [tools/demo/out/p27](../../tools/demo/out/p27/). Không chạy SQL lên CSDL thật, merge hoặc đẩy nhánh.
- Khóa hoàn thành lấy từ `data.vpduAssessment === "Hoàn thành"`. Thẩm định định kỳ tiếp tục sử dụng dữ liệu theo tháng của `taskProgress`.

## Tệp thay đổi

| Tệp | Thay đổi |
|---|---|
| `index.html` | Thanh công cụ, vùng nhập, khung dòng và các tham chiếu tài sản mới |
| `assets/task-grid-final.20261228.js`, `assets/task-grid-final.20261228.css` | Cuộn liên tục, lọc, phân quyền ô, lý do và lịch sử |
| `assets/task-workmode.20261228.js`, `assets/task-workmode.20261228.css` | Thanh công cụ toàn màn hình và bố cục thường |
| `assets/app-core.20261228.js`, `assets/task-intake.20261228.js` | Bộ kiểm tra và tạo nhiệm vụ dùng chung, nhập bảng, Excel, phát hiện trùng |
| `assets/task-units.20261228.js`, `assets/dashboard-overview.20261228.js` | Danh mục chọn vai trò và lọc kết quả gộp |
| `supabase/migrations/20261228090000_vpdu_sua_va_luu_vet.sql`, `supabase/rollbacks/20261228090000_vpdu_sua_va_luu_vet.rollback.sql` | Quyền VPĐU, lưu vết, thông báo và RPC rà soát |
| `supabase/tests/vpdu-sua-luu-vet.pglite.mjs`, `supabase/tests/task-co-units-parity.pglite.mjs` | Ca kiểm thử quyền, nhật ký và cập nhật đường dẫn tài sản cho đối chiếu phối hợp |
| `tools/demo/mock-supabase.js`, `tools/demo/test_p27.py`, `tools/demo/out/p27/*.png` | Mock, kiểm thử trình duyệt và 12 ảnh |
| `docs/codex/KET_QUA_DASHBOARD.md` | Báo cáo này |

## Kiểm thử

| Ca | Kết quả |
|---|---|
| VPĐU sửa kết luận, ghi đúng một mục | Đạt |
| VPĐU sửa khóa ngoài danh sách hoặc đặt `mergedInto` | Bị chặn |
| VPĐU sửa nhiệm vụ có `vpduAssessment = "Hoàn thành"` | Bị chặn |
| Đổi hạn hoặc bớt phối hợp sau khi đơn vị cập nhật, thiếu lý do | Bị chặn |
| Đổi hạn có lý do | Đạt, có log, thông báo cho chủ trì và các đơn vị phối hợp; `_changeReason` được bỏ khỏi dữ liệu |
| Đơn vị cập nhật trực tiếp và RPC `unit_set_task_deadline` | Cập nhật trực tiếp bị chặn, RPC chạy và ghi log |
| RPC `vpdu_set_task_assessment` | Đạt |
| Đọc log bằng tài khoản chủ trì, phối hợp và đơn vị ngoài phạm vi | Đạt |
| Rà soát gộp và giữ dòng gốc, chặn gộp dòng đã cập nhật, đánh dấu song song | Đạt |
| PGlite cũ | Đạt tám tệp gồm phạm vi VPĐU, đăng ký, chỉ mục audit, QĐ225, Điều 32, nhật ký, đơn vị phối hợp và đối chiếu 12 mẫu |
| Playwright `tools/demo/test_p27.py` | Đạt nhập, dán, gộp/tách, cảnh báo, lý do, lịch sử, khóa, rà soát và 12 ảnh |
| Kiểm thử khói giao diện | Đạt mở Tổng quan, Sổ theo dõi và bảng của tài khoản đơn vị |

Ba bài PGlite cũ dùng đường dẫn URL không tương thích Windows nên được chạy trên bản sao tạm với `fileURLToPath()`. Bài Điều 32 được chạy với migration LF trong bản sao tạm để đối chiếu văn bản nguyên văn. Dùng PGlite 0.2.17 cho bộ test cũ thông thường và 0.6.2 cho hai bài dùng `pgcrypto`.

## Điểm còn vướng khi bàn giao

- Số liệu 7 nhóm, 21 dòng lấy từ phiếu. Rà soát thật và áp dụng migration do Claude thực hiện sau khi được duyệt. Kiểm thử trình duyệt dùng dữ liệu giả lập, không đo thời gian phản hồi với dữ liệu thật.
- Các kịch bản Playwright Phiếu 25 và 26 gọi thẳng hộp nhập cũ đã được thay bằng dòng nhập. Phiếu 27 kiểm tra luồng thay thế, đồng thời bộ kiểm thử SQL của Phiếu 26 vẫn đạt.

---
# Phiếu 26B — Giao diện đơn vị phối hợp

Nhánh `ux/phoi-hop` tiếp tục từ `5ba7965`, với ba commit cho Phần B, C và D. Giữ nguyên các migration và kiểm thử PGlite đã nghiệm thu. Chạy kiểm thử cơ sở dữ liệu trong PGlite cục bộ.

- Phần B thêm bộ chọn nhiều đơn vị phối hợp cho nhập đơn, nhập nhiều, cột 5 khi dán Excel và hộp sửa vai trò. Hai biểu mẫu dùng chung hàm tạo dữ liệu. Khi đổi chủ trì, đơn vị chủ trì mới được bỏ khỏi danh sách phối hợp.
- Phần C phân biệt chủ trì và phối hợp trên bảng, các tab đơn vị và nhật ký. Đơn vị phối hợp chỉ thấy thao tác ý kiến phối hợp. Với nhật ký cũ thiếu metadata đơn vị tác giả, nhãn vai trò được suy ra từ các trường còn có.
- Phần D thêm số lượt phối hợp vào dashboard và liên kết mở danh sách theo vai trò. Tổng hợp, tỷ lệ và sổ theo dõi tiếp tục tính theo chủ trì. Bản chốt cũ thiếu số phối hợp hiển thị dấu gạch.

## Kiểm thử

- Playwright Phiếu 26B đạt kiểm tra bộ chọn, hai đường nhập, đổi chủ trì, quyền đơn vị, nhật ký, dashboard và tạo đủ bảy ảnh trong [docs/ux/p26](../ux/p26/).
- Node và PGlite trả kết quả trùng nhau trên 10 mẫu cho `taskCoUnits` và `private.task_co_units`.
- Playwright Phiếu 25 đạt hồi quy nhập đơn và nhập nhiều, dán Excel, kiểm tra trùng, nhật ký và ba màn hình khói.

## Hạng mục còn vướng

Admin và UBKT có thể lưu đổi vai trò bằng luồng cập nhật hiện tại. VPĐU có thể mở hộp sửa nhưng chính sách RLS hiện tại chặn ghi vào `ubkt_tasks`, và hệ thống chưa có RPC đổi vai trò cho VPĐU. Giao diện báo rõ quyền khi VPĐU bấm lưu. Kiểm duyệt tự động từ chối bổ sung migration cho thao tác này theo phạm vi Phiếu 26B. Nghiệm thu lưu đổi vai trò bằng tài khoản VPĐU cần phê duyệt migration riêng.

---

# Phiếu 25 — Nhập nhiều nhiệm vụ và cột Kết quả thực hiện

Nhánh `ux/nhap-nhieu` lấy gốc từ `origin/ux/clip-3-4` tại `d71068b`. Ba phần có ba commit. Không chạy SQL, merge, đẩy nhánh hoặc sửa hai thư mục báo cáo chuyên biệt.

## Phần A — Dữ liệu dùng chung

Hai biểu mẫu dùng chung hàm tạo nhiệm vụ và hàm kiểm tra trường. Dữ liệu mới luôn có loại nhiệm vụ, tình trạng chưa triển khai và trạng thái chưa thực hiện. Dùng danh sách số văn bản tại thời điểm mở biểu mẫu để kiểm tra trùng.

## Phần B — Nhập nhiều nhiệm vụ cùng văn bản

Biểu mẫu dùng một số văn bản cho cả bảng. Rời ô số văn bản để kiểm tra trùng. Các dòng trống được bỏ qua. Dòng có dữ liệu được kiểm tra từng ô và nút lưu đếm số dòng đang nhập. Khi dán Excel, thứ tự cột là nội dung, loại nhiệm vụ, thời hạn rồi đơn vị chủ trì. Lưu thành công đóng biểu mẫu, ghi nhật ký kiểm toán, chọn và tô dòng đầu tiên mới lưu.

## Phần C — Cột F và Nhật ký

Cột F là nút mở Nhật ký và phân biệt nhật ký mới nhất, kết quả đã ghi nhận và chưa có báo cáo. Nhóm kết quả cũ xuất hiện ở cuối, giữ nguyên nội dung và xuống dòng, sử dụng ngày cập nhật khi có. Nhóm này không tính vào số lần báo cáo. CSV tiếp tục đọc trường `result`.

## Kiểm thử nghiệm thu

Chạy máy chủ cục bộ ở cổng 8777, sau đó chạy `python tools/demo/test_p25.py` với Playwright và Chromium đã cài. Kiểm thử đọc lại bản ghi đã lưu vào bộ nhớ của mock và so sánh cả hai đường nhập. Hai bộ dữ liệu trùng nhau sau khi bỏ mã, thứ tự, nguồn và thời gian, cho cả nhiệm vụ có thời hạn và thường xuyên. Đã thử dán Excel, ngày sai, đơn vị không khớp, trùng số văn bản, lưu hai dòng cùng lúc, khóa hạn, mở Nhật ký và lọc nhóm kết quả cũ. Kiểm thử khói với VPĐU, UBKT và màn hình đăng nhập thường không ghi nhận lỗi ứng dụng. Không dùng phiên Supabase thật.

| Hạng mục | Kết quả |
|---|---|
| Hai hộp nhập và chọn cách nhập không còn chữ nhỏ giải thích | Đạt |
| Một hàng nút lưu | Đạt |
| Lỗi dưới ô, focus lỗi đầu tiên | Đạt |
| Lưu N nhiệm vụ đếm đúng số dòng có dữ liệu | Đạt |
| Cột F mở bằng toàn ô, không còn nút Mở nhật ký riêng | Đạt |
| Hai đường nhập không tạo nhiệm vụ thiếu loại | Đạt |

## Ảnh nghiệm thu 1920×1080

1. [Chọn cách nhập](../ux/p25/01-chon-cach-nhap.png)
2. [Biểu mẫu nhập nhiều trống](../ux/p25/02-nhap-nhieu-trong.png)
3. [Lỗi dưới ô và hạn bị khóa](../ux/p25/03-nhap-nhieu-loi.png)
4. [Cảnh báo trùng số văn bản](../ux/p25/04-nhap-nhieu-trung.png)
5. [Ba trạng thái cột F](../ux/p25/05-cot-F.png)
6. [Nhật ký chỉ có kết quả cũ](../ux/p25/06-nhat-ky-ket-qua-cu.png)
7. [Nhật ký có mục mới và kết quả cũ](../ux/p25/07-nhat-ky-ca-hai.png)

---

# Phiếu 24 — Clip giới thiệu hệ thống và hướng dẫn đơn vị

Nhánh `ux/clip-3-4` lấy gốc từ `origin/tools/clip-kit` tại `d445021`. Hai clip sử dụng nguyên 21 đoạn lời đọc và MP3 được giao. Bộ dựng thêm phần đệm đầu, cuối và ghép âm thanh theo quy trình sẵn có. Không chạy SQL, merge, đẩy nhánh hoặc sửa hai thư mục báo cáo chuyên biệt.

## Phần A — Bộ demo và giao diện đơn vị

Bộ demo có bảy đơn vị trên Tổng quan UBKT. UBND phường có tám nhiệm vụ, gồm hai nhiệm vụ chưa có hạn, ba nhiệm vụ có hạn trong tháng 12/2026, một nhiệm vụ phối hợp và hai thông báo chuông. Đã thử mở đăng ký trực tiếp, nhập ngày Việt Nam và kiểm tra ngày không hợp lệ trong luồng báo cáo và gia hạn.

## Phần B — Quay

`tools/clip/director_3_4.py` tách ngữ cảnh theo clip và vai trò, chụp 1920×1080 với tiếng Việt và múi giờ Việt Nam. Tập lệnh ghi ảnh có tiền tố `c3_` và `c4_` vào bộ siêu dữ liệu đang có. Có chuỗi gõ cho báo cáo, minh chứng, gia hạn, phản hồi và đính chính.

## Phần C — Dựng và kiểm tra

| Clip | Luồng hình (giây) | Luồng tiếng (giây) | Lệch (giây) | Ảnh nghiệm thu |
|---|---:|---:|---:|---|
| 3 · Giới thiệu hệ thống | 134,166667 | 134,165333 | 0,001333 | [Lưới 12 khung](../ux/p24/clip-3-12-khung.jpg) |
| 4 · Hướng dẫn đơn vị | 134,299023 | 134,293333 | 0,005690 | [Lưới 12 khung](../ux/p24/clip-4-12-khung.jpg) |

MP4 nằm trong thư mục bàn giao `Clip huong dan VPDU` bên ngoài kho. Mỗi lưới lấy 12 mẫu cách đều tại trung điểm các khoảng thời gian của luồng hình cuối bằng FFmpeg. Không đưa MP4 hoặc thư mục làm việc của bộ dựng vào commit.

| Hạng mục | Kết quả |
|---|---|
| Chú thích tối đa chín từ, một khoanh vùng và một chú thích mỗi lúc | Đạt |
| Mốc bấm, gõ và đổi ảnh bám cụm từ lời đọc | Đạt theo mốc ước lượng `Scene.T` của bộ dựng |
| Hai khung xem trước mỗi cảnh, rà thêm bộ chọn tháng khi đang mở | Đạt |
| Bỏ chữ nhỏ thuộc phạm vi phiếu, ngày và tháng hiển thị tiếng Việt | Đạt |
| Quét hai tên đơn vị bị loại khỏi phạm vi phiếu | Không có kết quả trong `tools/demo`, `assets`, `index.html` |
| Hình và tiếng lệch dưới 0,1 giây | Đạt cả hai clip |
| Đối chiếu bộ dựng clip 1, 2 | Mã bộ dựng và cảnh cũ giữ nguyên. Dựng lại 2-05 từ hai phiên bản mã với cùng bộ ảnh và âm thanh, khung giữa có cùng SHA-256. |

---

# Phiếu 23 — Chuẩn bị quay clip VPĐU

Nhánh `ux/clip-vpdu` lấy gốc từ `origin/production-2026-10-03-1506` tại `2dbc685` (PR #28). Ba phần có ba commit. Tài sản giao diện đã sửa dùng hậu tố `.20261218`. Không chạy SQL, merge, đẩy nhánh hoặc sửa hai thư mục báo cáo chuyên biệt.

## A — Biểu mẫu thêm nhiệm vụ

Bỏ mô tả, khung giải thích, trợ giúp dưới ô và dòng ghi chú trường bắt buộc. Giữ nhãn, dấu sao và nhãn không bắt buộc của kết quả. Kiểm tra tại ô, đặt focus vào lỗi đầu tiên và gỡ lỗi khi sửa. Với nhiệm vụ thường xuyên, thời hạn vẫn hiện dưới dạng ô khóa, trống, có dấu gạch. So trùng theo danh sách tại thời điểm mở biểu mẫu. Sau khi đã lưu và tiếp tục cùng số trong phiên đó, biểu mẫu tiếp nhận lần nhập tiếp theo.

## B — Thẩm định

Dùng hộp thoại trong ứng dụng để chốt Không hoàn thành. Quay lại khôi phục giá trị trước đó; sau khi chốt có Hoàn tác. Thẩm định thường xuyên và Báo cáo tiến độ chọn kỳ trong 12 tháng gần nhất bằng nhãn tiếng Việt. Thẩm định tháng dùng lựa chọn Đạt và Chưa đạt. Đã thay các lời gọi hộp thoại trình duyệt còn sót ngoài vendor để đáp ứng điều kiện nghiệm thu.

## C — Bộ trình diễn

[Hướng dẫn và ví dụ Playwright Python](../../tools/demo/README.md). Có 36 nhiệm vụ ở 6 đơn vị và 8 văn bản giả định, gồm hai nhiệm vụ của 905-TB/ĐU, ba hồ sơ đề nghị kết thúc kèm báo cáo minh chứng và PDF mẫu. Client giả cập nhật dữ liệu trong bộ nhớ của trang, trì hoãn thao tác ghi 250 ms, hiển thị thời điểm 15/12/2026 09:00 và chỉ khởi tạo trên máy cục bộ khi được Playwright nạp. Trang thường không tải tệp trình diễn.

Playwright đã chạy qua VPĐU, UBKT, đơn vị và màn hình đăng nhập giả lập. Kiểm tra thêm nối tiếp cùng văn bản, thời hạn lỗi và bị khóa, phục hồi khi hủy chốt, chốt và hoàn tác, thẩm định tháng, ghi báo cáo trong bộ nhớ và truy cập PDF mẫu. Không ghi nhận lỗi Console ứng dụng trên luồng demo và màn hình đăng nhập của trang thường cục bộ. Kiểm thử cô lập yêu cầu mạng bên ngoài, không kiểm tra phiên Supabase thật.

## Ảnh nghiệm thu

1. [Biểu mẫu trống](../ux/p23/01-them-nhiem-vu.png)
2. [Lỗi tại ô bắt buộc](../ux/p23/02-loi-bat-buoc.png)
3. [Cảnh báo trùng 905-TB/ĐU](../ux/p23/03-trung-van-ban.png)
4. [Hộp thoại chốt Không hoàn thành](../ux/p23/04-chot-khong-hoan-thanh.png)
5. [Hộp thẩm định theo tháng](../ux/p23/05-tham-dinh-thang.png)
6. [Bảng sau thẩm định và nút Hoàn tác](../ux/p23/06-bang-sau-tham-dinh.png)

Cả sáu ảnh chụp ở 1920×1080 bằng dữ liệu giả lập.

---

# Phiếu 22 — Khung nhật ký và Sổ theo dõi tiến độ

Nhánh `ux/nhat-ky` lấy gốc từ `origin/ux/tien-do` tại `337ff10`. Thực hiện theo bốn phần A–D, mỗi phần một commit. Tài sản sửa đổi dùng hậu tố `.20261217`. Không sửa hai thư mục báo cáo chuyên biệt, chạy SQL, merge hoặc đẩy nhánh.

## A — Khung nhật ký

Khung neo phải rộng 640px trên màn hình lớn và toàn chiều rộng trên điện thoại. Tiêu đề có thể mở rộng, hàng số liệu và thanh công cụ đứng yên khi cuộn nhật ký. Dòng thời gian nhóm tháng, dùng nhãn màu và tên đơn vị hoặc vai trò thay cho họ tên cá nhân. Khung hỗ trợ Esc, nền mờ, giữ focus và trả focus khi đóng.

## B — Biểu mẫu

Biểu mẫu thay vùng nhật ký ngay trong khung, giữ quy trình kiểm tra trường bắt buộc, gọi RPC và gắn tệp. Kiểm tra bằng tài khoản đơn vị có bản nháp, lỗi minh chứng khi đề nghị kết thúc, quay lại nhập tiếp và làm nổi bật mục mới sau khi lưu.

## C — Sổ theo dõi

Chọn năm, phạm vi tháng, tìm đơn vị và mở chi tiết ô. Nhật ký chỉ truy vấn bốn cột yêu cầu, phân trang 1.000 dòng và đệm theo năm, tách theo tài khoản. Khi mở một nhiệm vụ từ chi tiết tháng, nút Quay lại đưa về đúng ô trước đó.

Xác định mốc hoàn thành hoặc tạm dừng từ nhật ký tạm dừng hoặc ngày thẩm định nếu có. Với hồ sơ cũ thiếu mốc thẩm định, dùng ngày cập nhật nhiệm vụ, rồi dùng tháng hiện tại nếu cũng thiếu ngày cập nhật. Số liệu lịch sử có thể lệch đối với hồ sơ thiếu mốc hoặc đã được sửa sau khi chốt kết quả. Phiếu này dùng dữ liệu hiện có, không bổ sung trường lịch sử.

## D — Dọn dẹp

Bỏ mã tạo tệp Word và hai lối xuất nhật ký. Giữ Xuất CSV. Quét tài sản và trang chính ngoài thư viện vendor, không còn mẫu câu hoặc đoạn mã tạo tệp được nêu trong phiếu. Cập nhật [bảng đối chiếu câu chữ](../ux/DOI_CHIEU_CAU_CHU.md).

## Kiểm thử khói

Chrome cục bộ với đăng nhập giả lập. Console không ghi lỗi ứng dụng khi chuyển qua Tổng quan, Nhiệm vụ, Sổ theo dõi, mở chi tiết tháng và nhật ký. Bộ dữ liệu 583 nhiệm vụ đi qua hai trang nhật ký. Lần dựng bảng từ dữ liệu đã tải đo khoảng 1 ms trên máy kiểm thử. Đổi phạm vi tháng, tìm đơn vị và quay lại cùng năm không tạo thêm truy vấn nhật ký.

## Ảnh nghiệm thu

| Tệp | Nội dung |
|---|---|
| [01-khung-1366.png](../ux/p22/01-khung-1366.png) | Khung ở 1366×768, hai tháng và bốn màu nhãn |
| [02-khung-rong.png](../ux/p22/02-khung-rong.png) | Khung ở 1920×1080, tiêu đề dài cắt ở ba dòng |
| [03-bieu-mau.png](../ux/p22/03-bieu-mau.png) | Báo cáo tiến độ, đề nghị kết thúc và lỗi minh chứng |
| [04-khung-dien-thoai.png](../ux/p22/04-khung-dien-thoai.png) | Khung điện thoại ở 390×844 |
| [05-so-theo-doi.png](../ux/p22/05-so-theo-doi.png) | Sổ ở 1366×768, bốn trạng thái ô và chấm trả lại |
| [06-so-theo-doi-o.png](../ux/p22/06-so-theo-doi-o.png) | Chi tiết ô theo đơn vị và tháng |

Ảnh được chụp bằng Playwright từ bản chạy cục bộ. Dữ liệu trong ảnh là dữ liệu giả lập.

## Bảng tự kiểm

| Hạng mục | Kết quả |
|---|---|
| Bỏ ký hiệu khỏi nhãn loại mục | Đạt |
| Không có dòng chữ nhỏ giải thích trong khung và Sổ | Đạt |
| Bỏ ngoặc kép bao tên khi hiển thị | Đạt |
| Nút đóng góc phải | Đạt |
| Chỉ vùng dòng thời gian cuộn trong chế độ nhật ký | Đạt |
| Esc đóng khung | Đạt |
| Giữ nội dung đang nhập khi đóng nhầm | Đạt |
| Tài khoản đơn vị chỉ thấy hàng của mình | Đạt |
| Không còn tạo tệp `.doc` | Đạt |

---

# Phiếu 21 — Văn phong, luồng tiến độ và nhật ký

Nhánh `ux/tien-do` lấy gốc từ `origin/ux/nang-cap` tại `2f832ab` theo mục 0. Giữ bản stash đã có. Không áp dụng SQL lên Supabase, merge, đẩy nhánh hoặc sửa hai thư mục báo cáo chuyên biệt.

## Phần A — Văn phong

- Bỏ trang Lộ trình, nhóm nhiệm vụ, đợt, ước tính giờ và nhật ký thời gian khỏi các luồng giao diện liên quan. Giữ dữ liệu JSON đã lưu.
- Chuẩn hóa nhãn, câu xác nhận, thông báo và lược bỏ các dòng hướng dẫn lặp lại tại các màn hình đã sửa. Xem [bảng đối chiếu](../ux/DOI_CHIEU_CAU_CHU.md). Đối chiếu từ mã nguồn cho các trang ngoài luồng nghiệm thu, chưa xác nhận trực quan từng trạng thái phụ của toàn hệ thống.

## Phần B — Dữ liệu và quyền

- Migration duy nhất là [20261207090000_tien_do_nhat_ky.sql](../../supabase/migrations/20261207090000_tien_do_nhat_ky.sql). Bài kiểm thử [PGlite](../../supabase/tests/20261207090000_tien_do_nhat_ky.pglite.mjs) dùng các định nghĩa quyền từ kho và chạy migration lặp lại. Các ca về phạm vi vai trò, nhật ký chỉ đọc/thêm, chứng cứ bắt buộc, đính chính, đặt hạn, duyệt gia hạn, thông báo, chốt kỳ và khóa chốt trùng đều đạt.
- Đã đối chiếu định nghĩa `private.is_admin`, `private.is_full_admin`, `private.is_approved_unit`, `private.current_unit`, `private.normalize_unit_name` và các RPC liên quan trong kho. Nhóm `is_admin` gồm Quản trị, UBKT, VPĐU. Duyệt gia hạn chỉ cấp cho vai trò Quản trị. Tạm dừng giới hạn Quản trị và VPĐU.
- Phạm vi dữ liệu dự kiến theo số liệu Claude cung cấp ngày 06/12/2026. Câu `ALTER TABLE` thêm giá trị mặc định `cap_nhat` cho 2 nhật ký cũ và các trường mới chưa có dữ liệu. Câu cập nhật JSON có thể chạm tối đa 583 nhiệm vụ có `loaiNhiemVu` chưa xác định. Dự kiến 127–156 nhiệm vụ thường xuyên cần rà soát và 427–456 nhiệm vụ có thời hạn, tùy mức trùng giữa 127 dòng trống hạn và 29 dòng dài hạn. Cơ cấu tình trạng dự kiến là 13 chưa triển khai, 126 đang thực hiện, 444 đề nghị kết thúc nếu cả 583 dòng chưa có loại. Phần còn lại của migration tạo hoặc thay thế định nghĩa, dự kiến không cập nhật dòng nghiệp vụ. Lần chạy lại dự kiến không điền lại JSON.
- Trình tự cho lần áp dụng sau khi Claude rà soát. Đối chiếu phiên bản schema, quyền và số liệu kiểm đếm với bản thật. Lưu định nghĩa hiện hành của RPC/chính sách/trigger sẽ thay và bản sao dữ liệu liên quan. Áp dụng một migration sau các migration nền, kiểm tra số dòng, phạm vi đọc/thêm và RPC, rồi triển khai giao diện mới.
- Hoàn tác khi còn trong giao dịch bằng rollback giao dịch. Sau khi đã commit, đưa giao diện về bản trước, thu hồi RPC mới và phục hồi định nghĩa cũ từ bản sao trong một migration bù riêng sau khi rà soát. Dùng danh sách ID và JSON đã sao lưu để đảo riêng dữ liệu điền ban đầu nếu cần. Giữ lại nhật ký và kỳ chốt đã phát sinh để đối chiếu. Nếu gia hạn hoặc thẩm định đã phát sinh, xử lý theo từng nhiệm vụ cùng lịch sử tương ứng.

## Phần C — Luồng tiến độ

- Thêm loại nhiệm vụ vào biểu mẫu và bộ lọc. Tách tình trạng thực hiện khỏi kết quả thẩm định. Tổng quan tính tỷ lệ hoàn thành cho nhiệm vụ có thời hạn, hiển thị riêng số nhiệm vụ thường xuyên đã báo cáo tháng.
- Có lọc vai trò chủ trì/phối hợp cho tài khoản đơn vị, rà soát loại theo từng dòng hoặc chọn nhiều, thẩm định tháng của VPĐU, đề nghị gia hạn và quyết định trong tab Duyệt, lịch sử hạn, tạm dừng kèm lý do, chốt tháng và xem số liệu đã chốt.

## Phần D — Báo cáo và nhật ký

- Báo cáo theo kỳ, lỗi tại trường, minh chứng bắt buộc khi đề nghị kết thúc. Nhật ký có lọc, đính chính, ý kiến chỉ đạo, phản hồi, đường dẫn từ chuông, ghi chú cũ và số lần trả lại. Thêm số nhiệm vụ chưa cập nhật trên Tổng quan và theo đơn vị. Ô kết quả mở nhật ký và hiển thị ngày, đơn vị, đoạn tóm tắt.
- Đã tải thử cả hai tệp Word `.doc` và kiểm tra HTML có phông Times New Roman 14, tiêu đề và bảng cột theo phiếu. Chưa mở bằng Microsoft Word.
- Chrome cục bộ dùng dữ liệu giả lập và kiểm tra Console cho Quản trị, VPĐU, đơn vị chủ trì và đơn vị phối hợp. Kiểm tra các thao tác chỉ đạo, mở thông báo, thẩm định tháng, báo lỗi minh chứng, gửi báo cáo kết thúc, mở đề nghị gia hạn và ghi ý kiến phối hợp.
- Ảnh nghiệm thu gồm [báo cáo tiến độ](../ux/tien-do/bao-cao-tien-do.png), [dòng thời gian](../ux/tien-do/dong-thoi-gian.png), [Tổng quan](../ux/tien-do/tong-quan.png) và [rà soát loại](../ux/tien-do/ra-soat-loai.png).

Các luồng lưu báo cáo có cấu trúc, đính chính, chỉ đạo và phản hồi, cập nhật tình trạng, gia hạn, tạm dừng, thẩm định theo kỳ, rà soát loại, chốt kỳ và xuất dữ liệu theo kỳ cần Claude rà và áp dụng migration trước khi hoạt động trên hệ thống thật. Chưa kiểm tra phiên đăng nhập hoặc dữ liệu thật.

---

# Phiếu 20 — Nâng cấp trải nghiệm Dashboard

Nhánh ux/nang-cap bắt đầu từ production 1716e21. Thư mục docs/ux lấy từ review/ux theo mục 0. Mỗi gói có một commit và dùng định danh phiên bản mới cho JS/CSS đã sửa. Không chạy SQL, đổi cấu trúc dữ liệu, sửa các module ngoài phạm vi, đẩy nhánh hay merge.

## Gói 1 — Sửa nhanh

- Toast điện thoại nằm trên hộp thoại, cao theo nội dung. Trường hợp kiểm tra ở 390 px đo được 68 px.
- Hai vị trí đếm Nhiệm vụ dùng số dòng của tab đang xem sau lọc. Nhãn và tên tệp CSV cho biết phạm vi. Giữ toàn bộ kết quả lọc, kể cả nhiều trang, và đính chính nhận định cũ trong báo cáo Phiếu 19. Mẫu xuất tab VPĐU được 6 dòng, tên dạng nhiem-vu_vpdu_YYYYMMDD-HHmm.csv.
- Đổi hiển thị kết nối thành giờ cập nhật hoặc cảnh báo kết nối. Avatar ưu tiên họ tên hồ sơ, có gợi ý họ tên và vai trò. Giữ chú thích Ctrl F trên nút Tìm, lọc.
- Đổi Roadmap, Epic, Sprint và Note đỏ tại các nhãn giao diện đã rà. Các thuật ngữ còn lại gồm Dashboard (có thể dùng Bảng điều khiển hoặc Tổng quan), Kanban (Bảng theo trạng thái), Gantt (Biểu đồ tiến độ), Clipboard/copy (Bộ nhớ tạm/sao chép), Email (Thư điện tử). Excel, Google và CSV là tên sản phẩm hoặc định dạng, nên giữ trong các thao tác tương ứng.

## Gói 2 — Số liệu rõ ràng

- Tách Quá hạn theo ngày khỏi Trễ hạn / Không hoàn thành (VPĐU). Dữ liệu mẫu cho kết quả 2 và 0, với 6 thẻ. Bấm thẻ Quá hạn mở đúng 2 dòng của bảng đã lọc.
- Tiến độ theo đơn vị có hai cột riêng. Mặc định ưu tiên số quá hạn theo ngày giảm dần rồi tỷ lệ hoàn thành tăng dần. Có tiêu đề đổi sắp xếp và cột mới trên ảnh xuất. Vòng tròn vẫn dùng kết quả thẩm định VPĐU.

## Gói 3 — Luồng thao tác an toàn

- Tách Ghi tiến độ và Gửi đề nghị duyệt, kèm chú giải và nhãn Chờ duyệt. Thêm dải việc chờ cho VPĐU, admin và UBKT, có nút mở bộ lọc tương ứng.
- Hỏi trước khi bỏ nội dung trong bốn hộp. Lỗi lưu hiện tại biểu mẫu, có Thử lại và Sao chép nội dung. Không ghi nháp vào bộ nhớ máy. Mock lỗi lưu xác nhận nội dung vẫn còn và nút Tiếp tục nhập không đóng hộp.
- Chốt Không hoàn thành yêu cầu xác nhận. Hoàn tác trong 10 giây dùng cùng hàm lưu và kiểm tra giá trị còn khớp. Mock ghi nhận hai lần lưu với giá trị Hoàn thành rồi Chưa thẩm định. Thêm gợi ý quyền ở ô chỉ đọc.

## Gói 4 — Đăng nhập và thông báo

- Khôi phục phiên cùng thẻ sau tải lại và tùy chọn ghi nhớ qua thẻ mới. Kiểm tra hồ sơ và trạng thái tài khoản trước khi mở ứng dụng. Đăng xuất xóa các cờ. Phiên hết hạn sau 8 giờ không thao tác.
- Chrome với phiên Supabase giả lập đã xác nhận tải lại cùng thẻ, thẻ Chrome mới khi bỏ chọn và khi bật ghi nhớ, khôi phục với mốc hoạt động quá 8 giờ, cùng tài khoản bị khóa khi tải lại. Chưa thử với tài khoản thật. Ba trang nghiệp vụ tiếp tục dùng chốt xác thực có sẵn.
- Mở trực tiếp nhiệm vụ và đề nghị bằng liên kết sâu, kể cả sau đăng nhập. Giữ bộ lọc, tab và trang bảng trong phiên. Có Xóa lọc ở thanh tác vụ, kể cả khi thanh Tìm, lọc đang thu gọn.
- Thêm tóm tắt ngày cho lãnh đạo, thông báo duyệt/trả lại có đích đến, và nút trợ giúp thay toast giới thiệu tự bật tại Kết luận và Tổ 1374.

## Đối chiếu luồng mẫu

Số bước tính sau đăng nhập, mỗi lần bấm, chọn hoặc nhập nội dung là một bước. Đây là so sánh đường thao tác, không phải đo thời gian đọc của người dùng.

| Luồng | Trước | Sau |
| --- | --- | --- |
| A1 · Nhận ra việc quá hạn | 0 thao tác để thấy thẻ theo VPĐU; cần cuộn để đối chiếu lịch theo ngày | 0 thao tác để thấy cả hai thẻ; 1 lần bấm để mở danh sách theo ngày |
| B1 · Hai số việc chờ của VPĐU | 0 thao tác để thấy Chưa thẩm định, thêm 1 lần bấm chuông hoặc Duyệt để xem đề nghị | 0 thao tác để thấy hai số khi có việc; 1 lần bấm vào số để xử lý |
| B2 · Chốt một nhiệm vụ | 2 thao tác chuột, mở và chọn giá trị | 2 thao tác thông thường. Không hoàn thành thêm 1 xác nhận. Hoàn tác thêm 1 lần bấm khi cần |
| C2 · Ghi tiến độ và gửi duyệt | 3 thao tác cho ghi tiến độ. Gửi duyệt là luồng riêng trong cửa sổ Chi tiết | Ghi tiến độ vẫn 3 thao tác. Từ bảng, gửi đề nghị có 4 thao tác gồm mở ghi tiến độ, chuyển sang gửi đề nghị, nhập và gửi |

Đã chạy bản cục bộ với admin, VPĐU và đơn vị mẫu. Phiên kiểm tra cuối không ghi nhận lỗi Console ở các luồng mẫu, các tab đã mở và ba trang nghiệp vụ. Các yêu cầu ghi và xác thực dùng mock cục bộ; chưa kiểm chứng chính sách máy chủ hoặc trạng thái liên phiên trên production.

| Màn hình | Trước 1.440 | Sau 1.440 | Trước 390 | Sau 390 |
| --- | --- | --- | --- | --- |
| Đăng nhập | [Ảnh](../ux/sau/truoc-dang-nhap-1440.png) | [Ảnh](../ux/sau/sau-dang-nhap-1440.png) | [Ảnh](../ux/sau/truoc-dang-nhap-390.png) | [Ảnh](../ux/sau/sau-dang-nhap-390.png) |
| Tổng quan | [Ảnh](../ux/sau/truoc-tong-quan-1440.png) | [Ảnh](../ux/sau/sau-tong-quan-1440.png) | [Ảnh](../ux/sau/truoc-tong-quan-390.png) | [Ảnh](../ux/sau/sau-tong-quan-390.png) |
| Nhiệm vụ | [Ảnh](../ux/sau/truoc-nhiem-vu-1440.png) | [Ảnh](../ux/sau/sau-nhiem-vu-1440.png) | [Ảnh](../ux/sau/truoc-nhiem-vu-390.png) | [Ảnh](../ux/sau/sau-nhiem-vu-390.png) |
| Duyệt | [Ảnh](../ux/sau/truoc-duyet-1440.png) | [Ảnh](../ux/sau/sau-duyet-1440.png) | [Ảnh](../ux/sau/truoc-duyet-390.png) | [Ảnh](../ux/sau/sau-duyet-390.png) |

[Ảnh báo lỗi lưu của đơn vị ở 390 px](../ux/sau/sau-don-vi-loi-luu-390.png).

---

# Phiếu 18 — Làm gọn Tổng quan

## Đã làm

- Tạo nhánh ui/dashboard-gon từ origin/ui/giao-dien-moi tại d715935, đã có Phiếu 17.
- Bỏ khối Công cụ quản trị, liên kết Lịch công việc, Cảnh báo thông minh, Xuất JSON và Khôi phục dữ liệu gốc khỏi Tổng quan. Lịch công việc trước đây là liên kết ra ứng dụng khác. Bản gốc không có hộp thoại hoặc mã vẽ lịch tại đó.
- Chuyển Xuất CSV vào bảng Hiển thị của tab Nhiệm vụ. Giữ quyền admin/UBKT và dùng chung bộ lọc, thứ tự, phân trang với bảng. CSV xuất đúng các dòng của trang đang xem, giữ các cột xuất cũ và mã hóa UTF-8 để đọc tiếng Việt trong Excel.
- Chuyển Nhật ký thao tác vào menu avatar, chỉ admin và UBKT được mở. Giữ tải khi mở, từng đợt tối đa 50 dòng. Avatar truy cập được ở 390 px.
- Lịch xử lý hiển thị tối đa năm ngày khác nhau gần hiện tại, có mốc quá hạn nếu dữ liệu có. Các nhiệm vụ chung một ngày nằm chung một mốc. Nội dung giới hạn hai dòng. Bấm Xem nhiệm vụ để chuyển đến đúng trang bảng và mở chi tiết của nhiệm vụ. Bảng chưa có bộ lọc khớp toàn bộ phạm vi lịch nên Xem tất cả dựng thêm mốc tại chỗ. Thu gọn bỏ các mốc khỏi DOM.
- Xóa các đường vẽ Tổng quan cũ và CSS chỉ dùng cho chúng. Giữ cách tính số liệu, bảng màu, phông và các khối còn lại. Chuông thông báo và hộp thoại của chuông vẫn dùng cho tài khoản, yêu cầu duyệt và thông báo nhiệm vụ. Giữ hàm tải tệp dùng chung vì xuất bảng chấm công còn gọi. Giữ Xuất ảnh của Tiến độ theo đơn vị và Xuất JSON riêng của Bản đồ KTGS.
- Không chạy SQL, sửa dữ liệu trên Supabase, push hay merge. Không thay đổi các thư mục ngoài phạm vi.

## Kiểm tra

| app-core.js | Dung lượng tệp chưa nén trên ổ D |
| --- | ---: |
| Trước, app-core.20261208.js | 287.577 byte |
| Sau, app-core.20261209.js | 269.764 byte |
| Giảm | 17.813 byte, khoảng 6,2% |

Chrome Windows dùng 65 nhiệm vụ mẫu và nhật ký giả lập. Xác nhận năm mốc mặc định, tám mốc khi mở rộng, quay lại năm khi thu gọn và mở chi tiết đúng nhiệm vụ. CSV trang hai khớp 15 dòng đang nhìn thấy sau khi lọc còn 45 nhiệm vụ. Nhật ký đọc các khoảng 0–49 và 50–99 sau khi mở, chưa được yêu cầu khi vào Tổng quan. VPĐU không thấy CSV hoặc menu Nhật ký; admin và UBKT giữ quyền cũ.

Đã mở các tab Dashboard, ba trang nghiệp vụ, chuông thông báo, menu Xuất ảnh và khối tồn đọng. Không ghi nhận lỗi Console trong phiên dữ liệu mẫu. Chưa đối chiếu phiên admin hoặc dữ liệu thật.

[Ảnh Tổng quan 1.440 px](../giao-dien/dashboard-gon/tong-quan-1440.png) · [Ảnh Tổng quan 390 px](../giao-dien/dashboard-gon/tong-quan-390.png).

---

# Phiếu 17 — Hiệu ứng tương tác Dashboard

## Đã làm

- Tạo nhánh ui/hieu-ung từ origin/ui/giao-dien-moi tại 6d988e8 theo mục 0. Bản gốc gồm thanh Tìm, lọc thu gọn và chế độ toàn màn hình ở tab Nhiệm vụ.
- Bốn trang tải chung ui-motion.20261208.css và ui-motion.20261208.js. Thêm phản hồi rê chuột, nhấn và viền bàn phím cho nút, nâng nhẹ cho thẻ bấm được ở Tổng quan, tô dòng, thanh chỉ báo điều hướng và chuyển cảnh ngắn.
- Dùng khung xương của Tổng quan và Nhiệm vụ, thêm khung xương cho Kết luận khi đang đọc dữ liệu. Số trên thẻ Tổng quan đếm trong 600 ms ở lần hiển thị đầu trong mỗi lượt tải trang.
- Dùng lại các hàm thông báo. Toast hiện ở góc phải dưới trong 3 giây, dùng màu trạng thái theo loại. Modal có hiệu ứng mở và đóng. Chart.js hiện dần 400 ms. Hiệu ứng toàn màn hình bám theo lớp trạng thái hiện có. Các tệp task-workmode giữ nguyên.
- Tôn trọng tùy chọn giảm chuyển động cho CSS, Chart.js, cuộn theo lệnh và bộ đếm. Gỡ các hiệu ứng lặp cũ trong stylesheet đang dùng, giữ vệt sáng của khung xương.
- Đổi mã phiên bản của mọi JS/CSS đã sửa. Giữ nguyên bảng màu chung, phông, bố cục, phân quyền, header bảo mật và các thư mục ngoài phạm vi. Không chạy SQL, sửa dữ liệu Supabase, push hoặc merge.

## Chrome Windows và bảng 500 dòng

Chrome Headless trên Windows, viewport 1.440 × 1.000 px, ba lượt cho mỗi phiên bản. Mỗi lượt cuộn dọc cùng bảng dữ liệu mẫu 500 dòng trong khoảng 2 giây, quãng cuộn 49.926 px. Dùng Chrome Performance qua DevTools Protocol để đếm sự kiện DrawFrame và lấy nhịp requestAnimationFrame. Con trỏ nằm ngoài bảng khi đo, nên kết quả phản ánh việc cuộn liên tục. Máy chủ cục bộ chỉ mở giới hạn 500 dòng cho phép đo, còn mã ứng dụng giữ phân trang hiện có.

| Phiên bản | Lượt | DrawFrame | FPS qua requestAnimationFrame | p95 khoảng cách giữa khung |
| --- | ---: | ---: | ---: | ---: |
| 6d988e8 | 1 | 98 | 49,1 | 33,4 ms |
| 6d988e8 | 2 | 90 | 44,8 | 33,4 ms |
| 6d988e8 | 3 | 82 | 40,7 | 33,4 ms |
| Phiếu 17 | 1 | 94 | 46,1 | 33,4 ms |
| Phiếu 17 | 2 | 95 | 47,1 | 33,4 ms |
| Phiếu 17 | 3 | 96 | 47,6 | 33,4 ms |

FPS trung vị từ 44,8 lên 47,1 và p95 giữ 33,4 ms trong bộ đo cục bộ này. Tô nền dưới con trỏ dừng trong lúc cuộn và trở lại khi cuộn nghỉ. Nền dòng đang chọn lấy từ lớp trạng thái có sẵn của bảng Excel.

## Kiểm tra và ảnh

- Phiên admin mẫu kiểm tra Tổng quan, Nhiệm vụ, Kết luận, Tổ 1374, Tài khoản, Duyệt, Roadmap, Nghị quyết và ba trang nghiệp vụ. Không ghi nhận lỗi Console trong phiên kiểm tra.
- Khi giả lập prefers-reduced-motion: reduce, không còn hiệu ứng đang chạy trong bài kiểm tra chuyển trang, toast và modal. Chart.js dùng animation: false, cuộn theo lệnh dùng instant. Khi bật chuyển động, Chrome xác nhận thời lượng Chart.js là 400 ms.
- Kiểm tra chế độ toàn màn hình ở mức giao diện trong Chrome Headless. Chưa đối chiếu thao tác toàn màn hình cấp hệ điều hành hay phiên admin thật.

[Khung xương Tổng quan](../giao-dien/hieu-ung/01-khung-xuong-tong-quan.png) · [Nhiệm vụ](../giao-dien/hieu-ung/02-khung-xuong-nhiem-vu.png) · [Kết luận](../giao-dien/hieu-ung/03-khung-xuong-ket-luan.png) · [Rê nút](../giao-dien/hieu-ung/04-re-chuot-nut.png) · [Chuyển trang](../giao-dien/hieu-ung/05-chuyen-trang.png) · [Rê dòng bảng](../giao-dien/hieu-ung/06-re-chuot-dong-bang.png) · [Dòng đang chọn](../giao-dien/hieu-ung/07-dong-bang-dang-chon.png) · [Toast](../giao-dien/hieu-ung/08-toast.png).

---

# Phiếu 16 — Giao diện Dashboard

## Đã làm

- Tạo nhánh ui/giao-dien-moi từ origin/perf/tang-toc-dashboard tại 4c95067 theo mục 0, gồm commit thu nhỏ logo.
- Bỏ Dự án / Chương trình và Hồ sơ KTGS khỏi thanh bên, vùng nội dung, hộp thoại, thẻ chỉ số và luồng tải dữ liệu. Loại hai trang khỏi phân quyền. #projects, #dossiers, các biến thể #page- và lời gọi switchPage cũ chuyển về Tổng quan trước khi áp dụng quyền truy cập hiện hành.
- Giữ Epic, Sprint và trạng thái tùy chỉnh đã nằm trong bản ghi nhiệm vụ vì Roadmap và phương thức hiển thị nhiệm vụ vẫn dùng chúng. Bỏ trình chỉnh sửa dự án và nút bút trên Roadmap. Trường tên hồ sơ trong luồng Kết luận vẫn thuộc luồng nghiệp vụ Kết luận.
- Tự lưu Inter Variable 5.3.0 với ba bộ latin, latin-ext và vietnamese cùng giấy phép OFL. Cột Số văn bản dùng độ đậm 600 ở cả ô hiển thị và ô chỉnh sửa.
- Áp dụng bảng màu và phông chung cho Dashboard, Tổng hợp KTGS, Bản đồ KTGS và Báo cáo PTĐL. Dùng nền phẳng, cập nhật trạng thái biểu đồ và dòng phụ dưới logo. Đổi mã phiên bản của tài nguyên thay đổi, thêm cache cho woff2 và giữ các header bảo mật.
- Không chạy SQL, sửa dữ liệu Supabase, push hoặc merge. Không thay đổi các thư mục module báo cáo và Supabase.

## Kết quả kiểm tra

- Chrome Windows với dữ liệu mẫu cục bộ kiểm tra đăng nhập, mở đăng ký, Tổng quan, Nhiệm vụ, Roadmap, Tổ 1374, Kết luận, Tài khoản, Duyệt và ba trang nghiệp vụ. Không ghi nhận lỗi Console trong phiên kiểm tra. Dịch vụ xác thực và dữ liệu là giả lập, ngoài hệ thống thật.
- Kiểm tra với vai trò admin mẫu cho thấy hai trang cũ bị từ chối bởi phân quyền, liên kết cũ trở về Tổng quan và không phát sinh yêu cầu đọc ubkt_programs hoặc ubkt_dossiers.
- Chrome ở 1.440 px và 390 px dùng Inter SemiBold tự lưu cho chuỗi kiểm tra tiếng Việt. Kiểu tính toán của ô Số văn bản là 600. Ảnh phóng to gồm “số”, “về”, “Đảng”, “Thông báo” và “Kế hoạch”.
- Bốn màn hình có ảnh trước–sau ở hai độ rộng. Ảnh dùng dữ liệu mẫu hoặc biểu mẫu trống.

| Màn hình | Trước 1.440 | Sau 1.440 | Trước 390 | Sau 390 |
| --- | --- | --- | --- | --- |
| Đăng nhập | [Ảnh](../giao-dien/sau/truoc-dang-nhap-1440.png) | [Ảnh](../giao-dien/sau/sau-dang-nhap-1440.png) | [Ảnh](../giao-dien/sau/truoc-dang-nhap-390.png) | [Ảnh](../giao-dien/sau/sau-dang-nhap-390.png) |
| Tổng quan | [Ảnh](../giao-dien/sau/truoc-tong-quan-1440.png) | [Ảnh](../giao-dien/sau/sau-tong-quan-1440.png) | [Ảnh](../giao-dien/sau/truoc-tong-quan-390.png) | [Ảnh](../giao-dien/sau/sau-tong-quan-390.png) |
| Nhiệm vụ | [Ảnh](../giao-dien/sau/truoc-nhiem-vu-1440.png) | [Ảnh](../giao-dien/sau/sau-nhiem-vu-1440.png) | [Ảnh](../giao-dien/sau/truoc-nhiem-vu-390.png) | [Ảnh](../giao-dien/sau/sau-nhiem-vu-390.png) |
| Tổng hợp KTGS | [Ảnh](../giao-dien/sau/truoc-tong-hop-ktgs-1440.png) | [Ảnh](../giao-dien/sau/sau-tong-hop-ktgs-1440.png) | [Ảnh](../giao-dien/sau/truoc-tong-hop-ktgs-390.png) | [Ảnh](../giao-dien/sau/sau-tong-hop-ktgs-390.png) |

[Ảnh phóng to cột Số văn bản](../giao-dien/sau/sau-so-van-ban-phong-to-1440.png).

## Chỗ chưa kiểm tra trên hệ thống thật

- Chưa có phiên admin thật để đối chiếu giao diện với dữ liệu thực tế và xác minh Vercel trả header cache như cấu hình. Trong phiên Chrome cục bộ, các yêu cầu đến Supabase thật và lớp nền bản đồ bên ngoài được chặn.
- Bảng Nhiệm vụ tiếp tục cuộn ngang trong khung ở 390 px. Trang không tràn ngang trong phiên mẫu.

[Tham khảo cách phối xanh và trắng trên Color Hunt](https://colorhunt.co/palettes/blue-white). [Nguồn Inter Variable và giấy phép](https://fontsource.org/fonts/inter/about).

---

# Phiếu 29 — Trang thẩm định báo cáo KT-GS

## Mục H — Bàn giao

- Bước 0: đã cài và đọc toàn bộ `C:\Users\Admin\.codex\skills\ky-nang-giao-dien-ktgs\SKILL.md`, đồng thời đọc `apps/bao-cao-ktgs/AGENTS.md`, README, `src/index.css` và `src/ui/index.tsx`. Đã áp dụng biến `--ui-*`, khung 36/64px, bố cục responsive, sidebar sticky, review panel sticky, ngày `dd/mm/yyyy` không có giây, và quy tắc kiểm tra ảnh của kỹ năng.
- Nhánh làm việc: `ux/trang-tham-dinh-bao-cao`, tạo từ `origin/production-2026-10-03-1506` tại `66e3f8e64d807d4c14bffd271091eb32da61e41d`. Không merge, không chạy SQL và không đổi logic quy tắc/dữ liệu Supabase.
- Đã làm theo A–F: khung chung; bảng đơn vị 5 KPI, lọc/sắp xếp/ngày nộp; màn hình thẩm định với điều hướng, lỗi/cảnh báo, số đọc, nhận định bắt buộc khi trả lại; tổng hợp nhắc nhở gom nhóm mục III và giữ nội dung sao chép/xuất Excel; thẻ quy tắc; đồng bộ màu/phông trang nộp báo cáo.
- Tệp nguồn chính: `apps/bao-cao-ktgs/src/index.css`, `lib.ts`, `Review.tsx`, `ReportForm.tsx`, `ActivityCard.tsx`, `Reminders.tsx`, `PublicSubmission.tsx`. Đã cập nhật bản build trong `bao-cao-ktgs/` và thêm `tools/demo/test_p29.py`.

## Kiểm thử và ảnh nghiệm thu

- TypeScript: `apps/bao-cao-ktgs/.\\node_modules\\.bin\\tsc.cmd -b` đạt.
- Lint: `oxlint` không có lỗi mới; còn 3 cảnh báo có sẵn trong `Reminders.tsx`/`PublicSubmission.tsx` về setState trong effect và dependency `stages`.
- Build production (không `VITE_DEMO`) đạt; chỉ còn cảnh báo hiện có về `config.js` thiếu `type="module"` và chunk lớn.
- PGlite QĐ 225/Điều 32: không chạy được vì workspace không có package `@electric-sql/pglite`; không truy cập CSDL thật.
- Kịch bản `tools/demo/test_p29.py` đã viết đủ các luồng H.3. Python/Playwright launcher không khả dụng, nên nghiệm thu bằng Chromium headless + DevTools Protocol trên `VITE_DEMO=1`: 22 ảnh, 0 page/console error. Ảnh nằm tại `tools/demo/out/p29/`:
  - danh sách và lọc ở 390/1024/1280/1366/1920: `01-danh-sach-*.png`, `02-cho-tham-dinh-*.png`;
  - thẩm định cuộn 800px, không lỗi, thiếu nhận định: `03-tham-dinh-co-loi-cuon-800.png`, `04-tham-dinh-khong-loi.png`, `05-bao-thieu-nhan-dinh.png`;
  - nhắc nhở thu gọn/mở nhóm: `06-nhac-nho-thu-gon.png`, `06-nhac-nho-mo-nhom.png`;
  - quy tắc/căn cứ: `07-quy-tac-can-cu.png`;
  - nộp báo cáo 390px: `08-nop-bao-cao-390.png`.

## Tự soát sau ảnh

- Sửa lỗi sắp xếp KPI/lọc khi mở chi tiết (tránh TDZ), giữ ngày nộp trong bảng, bảo toàn danh sách đơn vị mục III trong bản sao chép và Excel, đồng thời thu gọn lịch sử/người nộp theo dữ liệu thực tế.

## Bàn giao

- Sáu commit A–F trên nhánh `ux/trang-tham-dinh-bao-cao`: `71dec55`, `3f9d009`, `29691e0`, `b996913`, `ea8a7d1`, `HEAD` (commit F). Patch được xuất bằng `git format-patch --binary --stdout 66e3f8e..HEAD` tại `D:\Thẩm định hồ sơ\\.p29.patch`.
- Không merge, không push, không chạy SQL lên Supabase.

---

# Kết quả Phiếu 15

## Đã làm

- Tạo nhánh perf/tang-toc-dashboard từ origin/production-2026-10-03-1506 tại fd8d421 theo mục 0. Git không có thay đổi cục bộ để stash.
- Tách JavaScript và CSS từ trang chính, Tổng hợp KTGS, Bản đồ KTGS và Báo cáo PTĐL. Giữ vị trí tải theo thứ tự ban đầu vì các script dùng hàm và trạng thái của nhau.
- Dùng tên tệp có phiên bản cho JS, CSS và logo dashboard thay cho query string. Vercel chỉ cấp cache immutable một năm cho đường dẫn có phiên bản. Mỗi sửa đổi nội dung tài nguyên cần đổi mã trong tên và tham chiếu HTML. Trang index tiếp tục no-store, các header bảo mật giữ nguyên.
- Tải Chart.js khi cần vẽ biểu đồ. Lucide được Bản đồ KTGS dùng cho biểu tượng nên giữ lại. CSS được giữ nguyên nội dung và thứ tự.
- Giảm số cột đọc của bộ nạp collection và hai truy vấn Báo cáo PTĐL. Bản đồ chỉ đọc bản ghi có module ktgs-map từ máy chủ. Ba bộ nạp được nêu trong phiếu đã dùng danh sách cột tường minh trước khi sửa. Nhật ký chỉ đọc khi mở hộp và cuộn, tối đa 50 dòng mỗi yêu cầu và tối đa 250 dòng trong cửa sổ lịch sử.
- Đo Chrome trước và sau trên màn hình đăng nhập. Lập danh mục giao diện và lưu bốn ảnh công khai cục bộ. Phiên đo chặn Supabase. Không chạy SQL, sửa dữ liệu, push hoặc merge.

## Kết quả

- Kích thước index.html trong bản làm việc giảm từ khoảng 498 KB xuống khoảng 119 KB trước nén.
- Lượt mở lại màn hình đăng nhập từ 532.796 byte xuống 29.411 byte, giảm 94,5% theo phép đo HTTP cục bộ. Lượt mở đầu từ 660.041 byte xuống 591.227 byte.
- Node kiểm tra cú pháp các script mới. Đối chiếu nội dung CSS đã tách, tham chiếu tài nguyên theo phiên bản, header bảo mật và quy tắc bỏ qua ảnh.
- Chrome mở đăng nhập và đăng ký ở hai kích cỡ. Ba trang nghiệp vụ hiện màn hình yêu cầu đăng nhập. Phiên kiểm tra không ghi nhận lỗi JavaScript ở các đường dẫn đó.
- Chi tiết ở [TRUOC.md](../hieu-nang/TRUOC.md), [SAU.md](../hieu-nang/SAU.md) và [KIEM_KE.md](../giao-dien/KIEM_KE.md).

## Chỗ chưa chắc chắn

- Số đo thu trên Chrome cục bộ với gzip và mô phỏng cache theo cấu hình repo. Chưa xác nhận header hay thời gian trên bản chạy Vercel. Thời gian là số từ từng lượt đo, có thể dao động.
- Cần phiên admin để xác nhận hiệu ứng tải biểu đồ, các trang nhật ký, truy vấn Supabase, kích thước tải lại khi đã đăng nhập và các luồng thêm/sửa thử.
- Các collection phục vụ thống kê toàn tập vẫn đọc theo phạm vi như bản gốc. Việc đẩy bộ lọc theo đơn vị lên máy chủ cần kiểm chứng dữ liệu cũ và tên đơn vị chuẩn hóa để tránh bỏ sót bản ghi.

## Chưa làm được

- Chưa đo Dashboard sau đăng nhập, chưa thu lượt gọi Supabase theo trang, chưa thử thêm/sửa không lưu và chưa xác nhận Console trong phiên admin.
- Chưa chụp các trang nội bộ ở 1.440 px và 390 px, chưa xác nhận kiểu chữ, bảng biểu và lỗi hiển thị điện thoại trên các trang đó. Hiện không có phiên admin.
# Phiếu 28 — Ý kiến chỉ đạo của TTĐU

## Mục F — kết quả nghiệm thu

- Nhánh làm việc: `ux/y-kien-chi-dao`. Mốc production từ xa `origin/production-2026-10-03-1506` là `28ff33c`; để giữ toàn bộ quy tắc 27B, nhánh được tạo từ commit nghiệm thu cục bộ `9c9e5ef`.
- Đã thêm nguồn trung tâm `Ý kiến chỉ đạo của TTĐU`, chuyển asset sang hậu tố `.20261230`, bộ lọc/toggle nguồn ở Nhiệm vụ và Tổng quan, khung intake mở rộng (số đến, cơ quan, ngày văn bản, trích yếu, người chỉ đạo, ngày bút phê), mã nhanh `bt/tt/ct`, tìm kiếm toàn bộ trường và CSV bổ sung trường nguồn.
- Đã thêm migration `supabase/migrations/20261230090000_nguon_chi_dao_ttdu.sql`: guard/log cho sáu trường mới, thông báo giao nhiệm vụ theo nguồn, chuyển đúng hai dòng nhóm `Công văn chỉ đạo` có kiểm tra số lượng. Migration chỉ được viết, không chạy trên Supabase thật.
- Đã thêm kiểm thử PGlite/parity tại `supabase/tests/nguon-chi-dao-ttdu.pglite.mjs` và kịch bản demo 10 ảnh tại `tools/demo/test_p28.py` (đầu ra dự kiến `tools/demo/out/p28/`).

## Kiểm thử

- `node --check` đạt cho các asset `.20261230.js` đã sửa.
- `git diff --check` đạt.
- PGlite và Playwright demo chưa chạy được trong môi trường này vì workspace không có package `@electric-sql/pglite` và không có Python launcher; không có truy cập CSDL thật.

## Bàn giao

- Patch: `.p28.patch` ở thư mục gốc repo.
- Không merge, không push, không chạy SQL lên CSDL thật.

---
