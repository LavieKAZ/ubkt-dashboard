# Module báo cáo, thẩm định KT-GS

Module chạy cùng nguồn với UBKT Dashboard. Trang nộp công khai ở `/bao-cao-ktgs/`. Từ thanh bên Dashboard, tài khoản được duyệt vai `admin` hoặc `ubkt` mở `/bao-cao-ktgs/#ubkt`. Module dùng phiên đăng nhập hiện có và kiểm tra quyền qua `tdk_is_ubkt`. Cấu hình được nạp từ `/config.js` ở gốc kho. Phông Inter được đóng gói cùng bản dựng.

## Dựng lại

Từ gốc kho Dashboard:

```sh
cd apps/bao-cao-ktgs
npm ci
npm run typecheck
npm run build
```

Lệnh build ghi vào `bao-cao-ktgs/` ở gốc kho Dashboard. Commit thư mục đã dựng cùng mã nguồn khi cập nhật. Vercel phục vụ tệp tĩnh từ gốc kho.

## Chạy demo

Trong `apps/bao-cao-ktgs/`, đặt `VITE_DEMO=1` rồi chạy `npm run dev`. Mở đường dẫn `/bao-cao-ktgs/` của máy chủ Vite. Tại `/bao-cao-ktgs/#ubkt`, nút vào bảng điều hành demo tạo phiên giả lập. Bản dựng để commit dùng `npm run build` với biến `VITE_DEMO` đã bỏ đặt.

Migration nằm trong `supabase/migrations/` ở gốc kho Dashboard. Bản dựng tĩnh và demo hoạt động độc lập với việc chạy migration. Dữ liệu QĐ 21 vẫn ở các bảng cũ.

