# KỸ NĂNG: PHỐI HỢP GIỮA CLAUDE CODE VÀ CODEX TRONG VS CODE

Đồng chí Kaz không rành công nghệ. Claude Code và Codex tự nói chuyện với nhau qua tệp và lệnh `codex exec`, đồng chí không phải chuyển lời.

## 1. Vai trò

**Claude Code là người điều phối và chịu trách nhiệm cuối cùng.** Claude Code làm các việc sau:
- đọc yêu cầu;
- chia việc;
- giao việc cho Codex;
- kiểm tra kết quả bằng mắt và bằng kiểm thử;
- sửa những chỗ nhỏ;
- báo cáo đồng chí Kaz.

**Codex là người thực hiện.** Codex làm:
- dựng giao diện và bản mẫu;
- viết mã theo phiếu;
- tự kiểm theo kỹ năng;
- ghi báo cáo.

**Cả hai đều phải đọc trước khi làm:**
- `docs/ky-nang/ngon-ngu-thiet-ke-chuan.md` (màu, chữ, thành phần, tự kiểm bằng mắt);
- `docs/ky-nang/nang-cap-ubkt-dashboard.md` (quy tắc câu chữ, giới hạn);
- `docs/ky-nang/giao-dien-va-logic.md` (mô hình nghiệp vụ).

## 2. Nhánh làm việc

- Luôn tạo nhánh mới từ `origin/production-2026-10-03-1506`, là mã đang chạy thật. **Không** dùng nhánh `main` cũ.
- Trước khi tạo nhánh, chạy `git fetch origin`.
- Đặt tên nhánh: `thiet-ke/<ten>` cho bản mẫu, `tinh-nang/<ten>` cho mã thật.

## 3. Phiếu giao việc cho Codex

Ghi phiếu vào `.codex-viec/PGV_<yyyymmdd>_<ma>.md`, gồm:
1. Mục tiêu nghiệp vụ, một đoạn.
2. Tệp được sửa. Codex chỉ được sửa các tệp này.
3. Yêu cầu đo kiểm được: thành phần nào, lớp CSS nào, kích thước nào.
4. Ảnh mẫu phải so sánh, ví dụ `tools/demo/out/p40/02-chon-cuoc.png`.
5. Nơi ghi báo cáo: `.codex-viec/KQ_<yyyymmdd>_<ma>.md`. Báo cáo phải có phần trả lời từng câu tự kiểm ở mục 8 của kỹ năng thiết kế.

Lệnh giao việc, chạy trong cửa sổ dòng lệnh của VS Code tại thư mục kho:
```
codex exec --sandbox workspace-write "Đọc docs/ky-nang/phoi-hop-claude-codex.md và docs/ky-nang/ngon-ngu-thiet-ke-chuan.md, rồi thực hiện .codex-viec/PGV_<...>.md"
```

## 4. Kiểm tra kết quả của Codex (việc của Claude Code)

1. Đọc báo cáo của Codex.
2. Mở trang, chụp ảnh ở chiều rộng 1440px và 390px, đặt cạnh ảnh mẫu.
3. Đối chiếu từng mục trong kỹ năng thiết kế:
   - màu đúng biến;
   - không có khối màu đậm;
   - dấu và biểu tượng không lớn hơn 18px;
   - không có chữ tiếng Anh, chữ viết tắt;
   - không có cửa sổ bật lên.
4. Nếu sai, lập phiếu mới có dòng đầu "Sửa theo PGV_...", nêu đúng chỗ, đúng giá trị cần sửa. Tối đa ba vòng. Sau ba vòng mà vẫn sai thì Claude Code tự sửa.
5. Báo đồng chí Kaz bằng tiếng Việt, ngắn gọn:
   - đã làm gì;
   - đường dẫn tệp để mở xem;
   - việc đồng chí cần làm tiếp.

## 5. Giới hạn (cả hai bên)

- Màn hình mới phải làm bản mẫu có dữ liệu giả định trước. Chỉ viết mã thật khi đồng chí Kaz đã duyệt.
- Không đưa lên hệ thống chính, không hợp nhất vào nhánh `production-2026-10-03-1506`. Việc này do Claude trên ứng dụng Claude làm, sau khi đồng chí đồng ý.
- Không chạy lệnh trên cơ sở dữ liệu thật, không đụng khóa bí mật, không commit `private/`, `05_accounts.sql`, `.env*`.
- Không lưu họ tên đảng viên, chỉ chức danh và số lượng.
- Không gửi dữ liệu nội bộ của Đảng ra dịch vụ bên ngoài.
- Không thêm `package.json` vào gốc kho.
