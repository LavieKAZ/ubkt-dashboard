# Hướng dẫn làm việc trong kho Dashboard

Module báo cáo, thẩm định KT-GS nằm tại `apps/bao-cao-ktgs/`. Đọc `apps/bao-cao-ktgs/AGENTS.md` trước khi sửa module.

## Kỹ năng nâng cấp hệ thống

Trước khi sửa giao diện, cơ sở dữ liệu hoặc rà soát trải nghiệm, đọc `docs/ky-nang/nang-cap-ubkt-dashboard.md` (vai trò, quy tắc câu chữ, cách rà soát, giới hạn khi viết mã).

## Khi Claude giao việc qua `codex exec`

Codex làm đúng phiếu trong `.codex-viec/`: chỉ sửa các tệp phiếu cho phép, chạy kiểm thử phiếu yêu cầu, ghi báo cáo ngắn vào tệp kết quả. Không commit, không push, không gộp PR, không chạy lệnh trên cơ sở dữ liệu thật, không đọc hay ghi khóa bí mật. Câu chữ giao diện: tiếng Việt, văn phong hành chính Đảng, không từ tiếng Anh, không dùng chữ "chốt".
