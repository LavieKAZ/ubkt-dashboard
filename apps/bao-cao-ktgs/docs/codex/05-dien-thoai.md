# Phiếu 05 – Dùng tốt trên điện thoại, tách gói tải

**Mục tiêu:** bí thư chi bộ khu phố nhập được trên điện thoại.

**Làm:**
1. Ở màn hình rộng dưới 600px: mỗi ô nhập chiếm cả dòng; nút "Lưu nháp", "Kiểm tra lỗi", "Nộp báo cáo" dính ở đáy màn hình; chữ ô nhập 16px để điện thoại không phóng to.
2. Bảng của UBKT trên điện thoại: hiện dạng thẻ, đủ các cột.
3. Tách thư viện `xlsx` ra tải riêng khi bấm "Xuất Excel" (`import()` động) để trang đầu nhẹ hơn.
4. Tự lưu nháp vào trình duyệt (localStorage, có try/catch) mỗi 30 giây khi đang nhập, khôi phục khi mở lại.

**Không được:** đổi tên trường, thứ tự mục, câu chữ nghiệp vụ.

**Nghiệm thu:** demo xem ở khổ 390px không tràn ngang; `npm run build` không còn cảnh báo gói trên 500 kB. Ghi `KET_QUA.md`.

**Lệnh dán vào Codex:**
`Đọc AGENTS.md rồi thực hiện đúng phiếu docs/codex/05-dien-thoai.md. Xong thì ghi kết quả vào docs/codex/KET_QUA.md.`
