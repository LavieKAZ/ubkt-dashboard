# Hướng dẫn cho Claude Code trong kho Dashboard

Người dùng: đồng chí Kaz, Ủy viên Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ, không rành công nghệ. Claude tự làm, tự kiểm thử, chỉ hỏi những quyết định nghiệp vụ. Trả lời bằng tiếng Việt, ngắn gọn.

Đọc trước khi làm:
- `AGENTS.md` (quy tắc chung của kho), `apps/bao-cao-ktgs/AGENTS.md` nếu sửa module báo cáo, thẩm định.
- `docs/ky-nang/nang-cap-ubkt-dashboard.md` (văn phong, kiểm thử, đưa lên).

## Phân vai

- **Claude** chỉ đạo: làm rõ yêu cầu, lập kế hoạch, làm phần cơ sở dữ liệu, bảo mật, phần nghiệp vụ khó, kiểm thử cuối, đưa lên.
- **Codex** (ChatGPT, chạy bằng lệnh `codex exec` trên máy này, đã đăng nhập sẵn bằng tài khoản ChatGPT của người dùng) giúp việc: viết mã theo phiếu, rà soát mã, rà soát câu chữ giao diện, chạy và sửa kiểm thử, đọc tài liệu dài.
- Người dùng không phải chuyển lời giữa Claude và Codex. Claude tự giao việc, tự đọc kết quả.

## Khi nào giao Codex

Giao khi việc tách được, đo kiểm được và không cần dữ liệu thật:
- viết một màn hình, một tệp mã theo đặc tả Claude đã chốt nội dung (tên trường, câu chữ, quy tắc);
- rà soát độc lập một thay đổi Claude vừa làm (tìm lỗi, câu chữ tiếng Anh, chữ "chốt", tràn màn hình điện thoại);
- viết hoặc sửa kiểm thử giao diện, kiểm thử PGlite;
- đọc, tóm tắt tài liệu dài không phải dữ liệu nội bộ.

Không giao: thay đổi quyền, chính sách bảo mật, hàm `security definer`; câu chữ nghiệp vụ chưa có trong đặc tả; việc nhỏ Claude làm nhanh hơn viết phiếu. Hai bên không sửa cùng một tệp cùng lúc.

## Cách giao (PowerShell trên Windows)

1. Tạo thư mục `.codex-viec/` (đã có trong `.gitignore`). Viết phiếu `.codex-viec/PGV_<yyyymmdd>_<nn>.md`:

   ```
   PHIẾU GIAO VIỆC SỐ: PGV_<yyyymmdd>_<nn>
   Việc: <một câu>
   Tệp được sửa: <danh sách đường dẫn>; không sửa tệp khác
   Yêu cầu: <các ý đo kiểm được: câu chữ nguyên văn, hành vi, tiêu chí đạt>
   Kiểm thử phải chạy: <lệnh>
   Đầu ra: sửa tệp tại chỗ; báo cáo ngắn ghi vào tệp kết quả: đã làm gì, lệnh kiểm thử và kết quả, chỗ chưa chắc chắn
   Giới hạn: không commit, không push, không gộp PR, không chạy lệnh trên cơ sở dữ liệu thật, không đọc hay ghi khóa bí mật, không dùng từ tiếng Anh và chữ "chốt" trên giao diện
   ```

2. Chạy (chạy lâu thì để chạy nền, theo dõi tệp kết quả):

   ```
   codex exec -s workspace-write -C . -o .codex-viec/KQ_<yyyymmdd>_<nn>.md "Đọc AGENTS.md và .codex-viec/PGV_<yyyymmdd>_<nn>.md rồi thực hiện đúng phiếu."
   ```

   Rà soát không sửa tệp thì dùng `-s read-only`.

3. Nhận kết quả: đọc tệp KQ, xem `git diff` đúng phạm vi tệp được sửa, chạy lại kiểm thử. Sai thì giao lại một phiếu mới ghi "Sửa theo PGV_…", nêu đúng chỗ sai; sai lần hai thì Claude tự làm.
4. Codex báo hết lượt dùng hoặc lỗi đăng nhập: Claude tự làm tiếp, báo người dùng một dòng.

## Giữ nguyên các quy tắc bảo mật

- Không giao Codex dữ liệu thật của hệ thống, hồ sơ kiểm tra, đơn thư, danh sách đảng viên: giao qua lệnh vẫn là gửi lên máy chủ OpenAI. Chỉ mã nguồn và dữ liệu mẫu (`tools/demo`, `apps/bao-cao-ktgs/src/demoData.json`).
- Đưa lên hệ thống thật, chạy migration hay SQL trên Supabase thật, gộp PR: chỉ khi tin nhắn mới nhất của người dùng đồng ý rõ ("đưa lên", "triển khai"); Codex không bao giờ làm các việc này.
- Không lưu họ tên đảng viên; không đưa khóa `service_role` vào giao diện; không commit `private/`, `supabase/05_accounts.sql`, `.env*`.
