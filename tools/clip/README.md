# Bộ dựng clip hướng dẫn (motion từ ảnh chụp giao diện)

Dựng clip từ ảnh chụp bộ demo (`tools/demo/`), không dùng dữ liệu thật. Mỗi đoạn lời đọc là một cảnh; cảnh dài bằng tiếng đọc cộng 0,8 giây.

## Cài đặt
```
pip install playwright pillow imageio-ffmpeg
python -m playwright install chromium
python -m http.server 8777          # chạy ở gốc kho mã, để mở http://localhost:8777/
```

## Quy trình
1. **Quay** (`director_*.py`): Playwright mở bộ demo ở 1920×1080, `locale=vi-VN`, `--lang=vi-VN`, thao tác và chụp từng trạng thái vào `work/shots/<tên>.jpg`. Tọa độ phần tử (x, y, w, h) ghi vào `work/shots/meta.json`. `type_frames()` chụp từng ký tự để dựng hiệu ứng gõ.
2. **Khai báo cảnh** (`scenes_*.py`): mỗi cảnh `S("3-04")` gồm:
   - `base`: ảnh nền theo thời gian (`shot`) hoặc chuỗi gõ (`seq`, `t`..`t1`);
   - `cam`: các mốc `(t, tỉ lệ phóng, tâm x, tâm y)`, chuyển mượt;
   - `cursor`, `clicks`: con trỏ và hiệu ứng bấm;
   - `hl`: khoanh vùng (`dim=False` để không làm tối nền);
   - `callouts`: chú thích ngắn (`side` = below/above/right/left);
   - `dropdowns`: vẽ danh sách chọn (ô `<select>` gốc không chụp được);
   - `notices`: khung lưu ý giữa màn hình; `deflist`: bảng giải thích sáng lần lượt;
   - `step`: nhãn bước ở trên cùng. Màn tiêu đề dùng `title(...)`.
   - `s.T("cụm từ", lệch)` trả về thời điểm (ước lượng) đọc tới cụm từ, để canh thao tác khớp lời.
3. **Xem trước**: `python tools/clip/preview.py scenes_x clipN 3-04@6 3-04@-1` → `work/preview.jpg`. Xem các thời điểm nhiều chi tiết nhất trước khi dựng.
4. **Dựng**: `python tools/clip/build.py scenes_x clipN Ten-tep.mp4 [mã cảnh dựng lại]`. Mỗi cảnh ra một tệp, ghép bằng concat, rồi ghép tiếng.

Biến môi trường: `CLIP_AUDIO` (thư mục mp3, tên theo mã đoạn), `CLIP_SCRIPT` (tệp lời đọc có các dòng `[3-01]`), `CLIP_WORK` (mặc định `tools/clip/work`, không commit).

Mẫu đầy đủ: `director_vpdu.py` + `scenes_vpdu.py` (clip 1, 2 hướng dẫn VPĐU).

## Clip 5, 6 (đơn vị; Văn phòng Đảng ủy) – tháng 12/2026
- Lời đọc: `tools/clip/Loi-doc-clip-5-6.txt` (đoạn [5-01]…[6-14]); tiếng thu theo mã đoạn vào `CLIP_AUDIO`.
- Quay: `python tools/clip/director_5_6.py 5 6` (dữ liệu minh họa ở `fixture_5_6.py`).
- Xem trước khi chưa có tiếng: `python tools/clip/storyboard.py scenes_5_6 clip5 <thư mục>` (độ dài ước theo số chữ).
- Dựng: `python tools/clip/build.py scenes_5_6 clip5 Clip-5-Huong-dan-don-vi.mp4`, `... clip6 Clip-6-Huong-dan-VPDU.mp4`.
- Hiệu ứng: khung cam "bật" vào và sáng nhịp nhàng, nền tối quanh vùng chú ý, phóng to vào ô đang gõ, chú thích trượt lên.
