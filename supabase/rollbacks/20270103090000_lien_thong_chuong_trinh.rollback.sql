-- Hoàn tác liên thông: chạy lại hai tệp trước để trả các hàm về bản cũ; giữ các cột đã thêm và dữ liệu.
-- 1) supabase/migrations/20270101090000_ke_hoach_nam.sql (phần hàm kh_nop, kh_danh_gia)
-- 2) supabase/migrations/20270102090000_chuong_trinh_ktgs.sql (phần hàm ctkg_xem, ctkg_luu)
drop function if exists private.ctkg_ma_hop_le(text,text);
drop function if exists tdk_private.kh_ma_hop_le(text,text);
drop function if exists tdk_private.kh_thang_chu(text);
