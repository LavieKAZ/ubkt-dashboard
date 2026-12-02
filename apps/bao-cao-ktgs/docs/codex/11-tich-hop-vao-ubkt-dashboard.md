# Phiếu 11 – Tích hợp vào Hệ thống kiểm tra, giám sát trên dữ liệu (UBKT Dashboard)

**Quyết định của người dùng (02/12/2026):**
- Bảng điều hành thẩm định đưa **vào trong Dashboard** đang chạy (https://ubkt-dashboard.vercel.app, kho `LavieKAZ/ubkt-dashboard`, nhánh đang chạy `production-2026-10-03-1506`).
- Trang nộp báo cáo là **module riêng ở ngoài** (không cần đăng nhập) nhưng **dùng chung cơ sở dữ liệu** với Dashboard (Supabase dự án "Dashboard ubkt").
- Module mới **thay thế** module báo cáo KT-GS cũ theo Quy định 21 (`bao-cao-ktgs.html`, `ktgs-tong-hop.html`). Dữ liệu cũ (`ubkt_ktgs_reports`, `ubkt_ktgs_report_periods`) **giữ nguyên, không xóa**.
- Không dùng tài khoản riêng nữa: UBKT dùng tài khoản Dashboard (vai `admin` hoặc `ubkt` đã duyệt).

**Phần cơ sở dữ liệu (Claude đã viết và kiểm thử, Codex KHÔNG sửa):**
`supabase/tich-hop-dashboard/20261203090000_tham_dinh_ktgs_qd225.sql` – tạo các bảng `tdk_*`, schema `tdk_private`, hàm `tdk_is_ubkt()` (đọc `user_profiles`), `tdk_tham_dinh`, `tdk_nop_cong_khai`, view `tdk_tong_hop_nhac_nho`, cột `tdk_units.base_org_id` nối với `ubkt_base_orgs`. Chép nguyên tệp vào kho Dashboard; **không chạy lên cơ sở dữ liệu thật** (Claude hoặc người dùng chạy sau khi nghiệm thu).

**Làm (trong kho Dashboard):**
1. Lấy mã: `git clone https://github.com/LavieKAZ/ubkt-dashboard.git "D:\Thẩm định hồ sơ\ubkt-dashboard"`, rồi tạo nhánh mới `feat/bao-cao-tham-dinh-qd225` từ `origin/production-2026-10-03-1506`. Không làm trên `main`.
2. **Mã nguồn module:** chép `web/` của dự án này vào `apps/bao-cao-ktgs/` trong kho Dashboard (kèm `AGENTS.md`, `docs/`, `.agents/skills/`, `.claude/skills/`, `scripts/` vào `apps/bao-cao-ktgs/`). Thêm `AGENTS.md` ở gốc kho Dashboard (nếu chưa có) với một mục ngắn: module nằm ở `apps/bao-cao-ktgs`, đọc `apps/bao-cao-ktgs/AGENTS.md` trước khi sửa.
3. **Bản dựng:** Dashboard là trang tĩnh, Vercel không chạy lệnh build. Đặt Vite `base: '/bao-cao-ktgs/'`, `outDir` ra thư mục `bao-cao-ktgs/` ở gốc kho; thêm lệnh `npm run build` trong `apps/bao-cao-ktgs/package.json` làm việc này; **commit cả thư mục `bao-cao-ktgs/` đã dựng**. Ghi cách dựng lại vào `apps/bao-cao-ktgs/README.md`.
4. **Cấu hình Supabase dùng chung:** trong `index.html` của module nạp `/config.js` của Dashboard (thẻ script cùng nguồn, trước bundle) và tạo client từ `window.UBKT_SUPABASE_URL`, `window.UBKT_SUPABASE_ANON_KEY`. Bỏ biến `VITE_SUPABASE_*`. Giữ chế độ demo `VITE_DEMO=1` cho chạy thử.
5. **Chính sách bảo mật nội dung (CSP) của Dashboard** chỉ cho phông, script, style từ chính trang: bỏ liên kết Google Fonts; đóng gói phông Inter vào bản dựng (gói `@fontsource-variable/inter` hoặc tệp woff2 trong `public/`). Không thêm nguồn ngoài vào `vercel.json`.
6. **Đăng nhập UBKT:** bỏ màn đăng nhập riêng của module. Phần UBKT ở `/bao-cao-ktgs/#ubkt` dùng phiên đăng nhập sẵn có của Dashboard (cùng tên miền, cùng khóa lưu phiên Supabase). Nếu chưa đăng nhập hoặc `rpc('tdk_is_ubkt')` trả `false`: hiện thông báo ngắn và nút "Đăng nhập tại Dashboard" về `/`. Thanh bên của module thêm mục đầu "← Về Dashboard".
7. **Trang nộp:** `/bao-cao-ktgs/` (không `#ubkt`) là trang nộp công khai, giữ giao diện phiếu 09. Bỏ liên kết "Ủy ban Kiểm tra đăng nhập" ở chân trang (UBKT vào từ Dashboard).
8. **Gắn vào Dashboard (`index.html`):** trong nhóm "NGHIỆP VỤ UBKT" của thanh bên, thêm mục "Báo cáo, thẩm định KT-GS" (biểu tượng tài liệu có dấu tích, cùng kiểu SVG các mục khác) mở `bao-cao-ktgs/#ubkt` theo cách mục "Bản đồ KTGS" đang làm; chỉ hiện với admin, ubkt (`data-admin-only` và quy tắc `canAccessPage`/phân quyền hiện có). Không đổi các mục khác.
9. **Thay module cũ:** đổi tên `bao-cao-ktgs.html` → `bao-cao-ktgs-qd21.html` (để `/bao-cao-ktgs/` trỏ tới module mới, tránh trùng đường dẫn khi `cleanUrls`), giữ `ktgs-tong-hop.html` nhưng bỏ mọi liên kết, nút, mục điều hướng trỏ tới hai trang cũ trong `index.html`, `config.js` và các tệp khác; trỏ về module mới nếu nút đó có nghĩa tương đương. Liệt kê từng chỗ đã đổi trong KET_QUA.
10. **Cơ sở dữ liệu:** chép tệp migration ở trên vào `supabase/migrations/` của kho Dashboard.
11. Đẩy nhánh lên GitHub và mở Pull Request vào `production-2026-10-03-1506`, tiêu đề "Module báo cáo, thẩm định KT-GS theo QĐ 225". **Không tự hợp nhất (merge).** Vercel sẽ tạo bản xem trước (preview) từ PR; ghi đường dẫn preview vào KET_QUA.

**Không được:** sửa tệp migration của Claude; chạy SQL lên Supabase; xóa bảng, dữ liệu cũ; đổi phân quyền, chức năng khác của Dashboard; thêm nguồn ngoài vào CSP; đưa khóa `service_role` vào mã.

**Nghiệm thu:**
- `apps/bao-cao-ktgs`: `npm run typecheck`, `npm run build` không lỗi; thư mục `bao-cao-ktgs/` có bản dựng.
- Chạy thử tĩnh gốc kho (`npx serve .` hoặc tương đương): `/` mở Dashboard như cũ; `/bao-cao-ktgs/` mở trang nộp; `/bao-cao-ktgs/#ubkt` khi chưa đăng nhập hiện nút về Dashboard; không có lỗi CSP trong bảng điều khiển trình duyệt (chạy với tiêu đề CSP như `vercel.json`, hoặc kiểm trên bản preview Vercel).
- Mục mới trong thanh bên Dashboard hiện đúng chỗ, đúng kiểu.
- PR đã mở, có đường dẫn preview. Ghi `docs/codex/KET_QUA.md` (trong dự án này) gồm: đường dẫn PR, preview, danh sách tệp đổi, chỗ đã gỡ liên kết module cũ, ảnh chụp thanh bên và hai trang module.

**Lệnh dán vào Codex** (mở thư mục `D:\Thẩm định hồ sơ\he-thong-ktgs`):
`Đọc AGENTS.md rồi thực hiện đúng phiếu docs/codex/11-tich-hop-vao-ubkt-dashboard.md. Làm trong kho ubkt-dashboard theo phiếu, không merge, không chạy SQL lên Supabase. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
