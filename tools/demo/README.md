# Bộ trình diễn VPĐU

Tại thư mục gốc của kho, chạy `python -m http.server 8777 --bind 127.0.0.1`. Cài Playwright và Chromium bằng `python -m pip install playwright` và `python -m playwright install chromium`. Chạy ví dụ sau từ thư mục gốc.

```python
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(headless=False)
    page = browser.new_page(viewport={"width": 1920, "height": 1080},
                            device_scale_factor=1, locale="vi-VN",
                            timezone_id="Asia/Ho_Chi_Minh")
    page.add_init_script(path=Path("tools/demo/mock-supabase.js"))
    page.goto("http://localhost:8777/?demo=vpdu#tasks")
    page.pause()
```

- `?demo=vpdu#tasks` mở phiên VPĐU. Có thể dùng `?demo=ubkt#tasks` hoặc `?demo=unit:Ban%20X%C3%A2y%20d%E1%BB%B1ng%20%C4%90%E1%BA%A3ng#tasks`.
- `?demo=login` mở màn hình đăng nhập. Nhập email đúng định dạng và mật khẩu bất kỳ để vào phiên VPĐU.
- Clip thêm nhiệm vụ dùng số **905-TB/ĐU**, đã có hai nhiệm vụ. Chọn “Lưu và thêm nhiệm vụ cùng văn bản” để quay bước cảnh báo và bước tiếp tục nhập.
- Clip thẩm định dùng **901-TB/ĐU**, có ba đề nghị kết thúc kèm minh chứng. Để quay thẩm định theo tháng, lọc loại “Thường xuyên” và mở nhiệm vụ của **908-TB/ĐU**.

Dữ liệu chỉ tồn tại trong bộ nhớ của trang. Tải lại trang để đặt lại. Đồng hồ hiển thị cố định tại 15/12/2026 09:00 (giờ Việt Nam). Mốc tính thời gian chờ và mã ghi mới bắt đầu từ giờ đó và tiến theo thời gian thực. Các lệnh ghi có độ trễ giả 250 ms. Tệp minh chứng là PDF mẫu một trang. Chỉ nạp tập lệnh bằng `add_init_script` trên localhost.
