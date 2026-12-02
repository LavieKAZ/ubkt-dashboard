# Hệ thống thu thập, thẩm định báo cáo kiểm tra, giám sát – Đảng ủy phường Tân Mỹ

Tệp này là hướng dẫn chung cho mọi trợ lý lập trình (Codex, Claude Code). Đọc hết trước khi sửa mã.

## Hệ thống làm gì

Các đơn vị nộp báo cáo công tác kiểm tra, giám sát (KT-GS) theo kỳ ở **một trang chung, không cần tài khoản**: chọn loại hình, chọn đơn vị, nhập biểu, nhập thông tin người nộp, nộp (hàm `tdk_nop_cong_khai`). Hệ thống tự thẩm định ngầm theo bộ quy tắc R00–R17. Chỉ UBKT đăng nhập; kết quả thẩm định chỉ hiện trên bảng điều hành, tổng hợp thành bảng để UBKT ra văn bản nhắc nhở chung (không xuất phiếu từng đơn vị). Cán bộ Ủy ban Kiểm tra (UBKT) Đảng ủy phường xem, ghi nhận định, rồi xác nhận đạt hoặc trả lại.

| Biểu | Đơn vị | Chủ thể trong biểu |
| --- | --- | --- |
| A | Chi bộ (42 chi bộ trực thuộc Đảng ủy phường + 54 chi bộ thuộc đảng bộ) | `cap_uy` |
| B | 12 đảng ủy trực thuộc | `cap_uy`, và `ubkt` nếu có ủy ban kiểm tra (mục B6) |
| C | Cơ quan tham mưu, giúp việc Đảng ủy | `tham_muu` |
| D | Hội đồng nhân dân phường | `hdnd` (chỉ thống kê) |
| E | Mặt trận Tổ quốc và các đoàn thể | `mttq` (chỉ thống kê) |

Người dùng không rành công nghệ. Giao diện, thông báo lỗi, chú thích cho người dùng: **tiếng Việt, văn phong hành chính Đảng**.

## Cấu trúc

```
supabase/01_schema.sql        bảng tdk_*, RLS, hàm quyền, trigger chặn đổi trạng thái
supabase/02_tham_dinh.sql     hàm tdk_tham_dinh (bộ quy tắc) và tdk_nop (nộp báo cáo)
supabase/03_seed_danh_muc.sql quy tắc, danh mục nội dung chuẩn, kỳ báo cáo
supabase/04_seed_units.sql    115 đơn vị (sinh bằng scripts/gen_units.py)
supabase/05_accounts.sql      tài khoản UBKT (KHÔNG đưa lên git; sinh bằng scripts/gen_accounts.py)
supabase/06_nop_cong_khai.sql nộp không cần tài khoản, nhật ký nộp, view tổng hợp nhắc nhở
supabase/tests/               kịch bản kiểm thử quy tắc
web/                          giao diện Vite + React + TypeScript, gọi Supabase trực tiếp
docs/SPEC.md                  đặc tả nghiệp vụ (nguồn gốc mọi câu chữ nghiệp vụ)
private/                      danh sách tài khoản, mật khẩu (KHÔNG đưa lên git)
```

## Lệnh

```
cd web && npm install
npm run dev          # chạy thử; web/.env.local có VITE_DEMO=1 để chạy bằng dữ liệu mẫu, không cần Supabase
npm run typecheck    # kiểm tra kiểu
npm run build        # tạo web/dist để triển khai
```

Chạy SQL theo thứ tự 01 → 06 trong Supabase (SQL Editor hoặc công cụ MCP). Các tệp viết để chạy lại được (`create or replace`, `on conflict`).

## Quy tắc bắt buộc

1. **Câu chữ nghiệp vụ không tự đặt.** Tên trường, danh mục nội dung, thông điệp quy tắc, căn cứ lấy từ `docs/SPEC.md`. Cần câu chữ mới thì ghi `TODO(nghiệp vụ)` và hỏi người dùng.
2. **Thuật ngữ:** "kiểm tra chấp hành" chỉ dùng cho cấp ủy (chi bộ, phần cấp ủy của đảng ủy). Phần ủy ban kiểm tra dùng đúng tên loại theo Điều 32 Điều lệ Đảng: kiểm tra khi có dấu hiệu vi phạm; kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật đảng; kiểm tra tài chính đảng; giám sát. Ủy ban kiểm tra cấp dưới **không** có kiểm soát tài sản, thu nhập (R17).
3. **Kết quả thẩm định chỉ UBKT thấy.** Màn hình đơn vị không hiện lỗi, cảnh báo, căn cứ, chú thích nhắc nhở. Đơn vị nộp tự do; UBKT thẩm định, trả lại nếu cần.
4. **Một nguồn quy tắc:** mọi quy tắc thẩm định nằm trong hàm SQL `tdk_tham_dinh`. Giao diện chỉ hiển thị kết quả, không tự chấm.
5. **Không lưu họ tên đảng viên.** Đối tượng ghi bằng chức danh, số lượng.
6. **Bảo mật Supabase:** bật RLS trên mọi bảng; người chưa đăng nhập (anon) chỉ đọc danh mục và gọi `tdk_nop_cong_khai`; hàm trong `public` viết `security invoker`; hàm `security definer` chỉ nằm trong schema `tdk_private` (ngoài API) và tự kiểm quyền, kiểm dữ liệu; không dùng `service_role` key trong `web/`; không dùng `user_metadata` để phân quyền.
7. **Không xóa dữ liệu thật.** Không chạy `drop table`, `truncate`, `delete` không có điều kiện trên cơ sở dữ liệu đang dùng.
8. Không đưa `private/`, `supabase/05_accounts.sql`, `web/.env` lên git.
9. Mỗi thay đổi quy tắc phải có ca kiểm thử trong `supabase/tests/` (một ca đúng, một ca sai).

## Kỹ năng (skills)

Các skill trong `.agents/skills/` (Codex) và `.claude/skills/` (Claude Code), nội dung giống nhau:

- `nghiep-vu-ktgs` – kiến thức nghiệp vụ, thuật ngữ, căn cứ.
- `them-quy-tac` – thêm hoặc sửa một quy tắc thẩm định.
- `them-danh-muc` – thêm đơn vị, nội dung danh mục, kỳ báo cáo, tài khoản.
- `trien-khai` – build và đưa lên Vercel, cập nhật Supabase.
- `kiem-thu` – chạy kịch bản kiểm thử quy tắc.
- `giao-viec-codex` – soạn phiếu giao việc cho Codex, nghiệm thu kết quả.

## Phiếu giao việc

Việc giao cho Codex nằm trong `docs/codex/`. Làm đúng phạm vi phiếu, xong ghi `docs/codex/KET_QUA.md`.
