-- Danh mục đơn vị đầy đủ: thêm tài khoản Đoàn Thanh niên, Hội Liên hiệp Phụ nữ, Hội Cựu chiến binh
-- (mỗi đoàn thể tự nhập cuộc giám sát của mình; Mặt trận vẫn thẩm định và nhập thay như trước)
-- và Ban Quản lý dự án đầu tư xây dựng (đơn vị thuộc khối Ủy ban nhân dân phường).
-- Không đổi giá trị đơn vị đang lưu; không xóa dữ liệu.

create or replace function private.normalize_unit_name(p_value text)
returns text language sql immutable strict set search_path = '' as $$
  select case regexp_replace(regexp_replace(lower(btrim(p_value)), '\s*[–—-]\s*', ' - ', 'g'), '\s+', ' ', 'g')
    when 'ban xây dựng đảng' then 'Ban Xây dựng Đảng'
    when 'ban xdd' then 'Ban Xây dựng Đảng'
    when 'ban xd đảng' then 'Ban Xây dựng Đảng'

    when 'bchqs' then 'BCHQS'
    when 'ban chỉ huy quân sự' then 'BCHQS'
    when 'bchqs - ban chỉ huy quân sự' then 'BCHQS'
    when 'ban chỉ huy quân sự phường' then 'BCHQS'
    when 'quân sự' then 'BCHQS'

    when 'đảng uỷ - bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'đảng ủy - bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'bch công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'bch công an' then 'Đảng uỷ - BCH Công an phường'
    when 'công an phường' then 'Đảng uỷ - BCH Công an phường'
    when 'công an' then 'Đảng uỷ - BCH Công an phường'

    when 'hđnd' then 'HĐND'
    when 'hội đồng nhân dân' then 'HĐND'

    when 'mttq' then 'MTTQ'
    when 'ủy ban mttq' then 'MTTQ'
    when 'ủy ban mttq việt nam' then 'MTTQ'
    when 'ủy ban mttq việt nam phường' then 'MTTQ'
    when 'ủy ban mặt trận tổ quốc việt nam phường' then 'MTTQ'

    when 'ttct' then 'TTCT'
    when 'trung tâm chính trị' then 'TTCT'
    when 'ttct - trung tâm chính trị' then 'TTCT'

    when 'ubkt' then 'UBKT'
    when 'ủy ban kiểm tra' then 'UBKT'
    when 'ủy ban kiểm tra đảng ủy' then 'UBKT'
    when 'ủy ban kiểm tra đảng uỷ' then 'UBKT'

    when 'ubnd' then 'UBND Phường'
    when 'ubnd phường' then 'UBND Phường'
    when 'ủy ban nhân dân' then 'UBND Phường'
    when 'ủy ban nhân dân phường' then 'UBND Phường'

    when 'vpđu' then 'VPĐU'
    when 'văn phòng đảng ủy' then 'VPĐU'
    when 'văn phòng đảng uỷ' then 'VPĐU'
    when 'văn phòng đảng ủy phường' then 'VPĐU'
    when 'văn phòng đảng uỷ phường' then 'VPĐU'

    when 'văn phòng ubnd và hđnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng hđnd và ubnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng ubnd - hđnd' then 'Văn phòng UBND và HĐND'
    when 'văn phòng hđnd - ubnd' then 'Văn phòng UBND và HĐND'
    when 'phòng nội vụ' then 'Phòng Nội vụ'
    when 'phòng kinh tế - hạ tầng' then 'Phòng Kinh tế - Hạ tầng'
    when 'phòng kinh tế hạ tầng' then 'Phòng Kinh tế - Hạ tầng'
    when 'phòng văn hóa - khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'phòng văn hoá - khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'phòng văn hóa khoa học' then 'Phòng Văn hóa - Khoa học'
    when 'trung tâm phục vụ hành chính công' then 'Trung tâm Phục vụ hành chính công'
    when 'trung tâm cung ứng dịch vụ công' then 'Trung tâm Cung ứng dịch vụ công'
    when 'trạm y tế' then 'Trạm Y tế'
    when 'trạm y tế phường' then 'Trạm Y tế'
    when 'đoàn thanh niên' then 'Đoàn Thanh niên'
    when 'đoàn thanh niên phường' then 'Đoàn Thanh niên'
    when 'đoàn phường' then 'Đoàn Thanh niên'
    when 'đoàn thanh niên cộng sản hồ chí minh phường' then 'Đoàn Thanh niên'
    when 'hội liên hiệp phụ nữ' then 'Hội Liên hiệp Phụ nữ'
    when 'hội liên hiệp phụ nữ phường' then 'Hội Liên hiệp Phụ nữ'
    when 'hội phụ nữ' then 'Hội Liên hiệp Phụ nữ'
    when 'hội phụ nữ phường' then 'Hội Liên hiệp Phụ nữ'
    when 'hội cựu chiến binh' then 'Hội Cựu chiến binh'
    when 'hội cựu chiến binh phường' then 'Hội Cựu chiến binh'
    when 'ban quản lý dự án' then 'Ban Quản lý dự án'
    when 'ban quản lý dự án đầu tư xây dựng' then 'Ban Quản lý dự án'
    when 'ban quản lý dự án đầu tư xây dựng phường' then 'Ban Quản lý dự án'
    else null
  end;
$$;

create or replace function private.ubnd_don_vi_truc_thuoc()
returns text[] language sql immutable set search_path = '' as $$
  select array['Văn phòng UBND và HĐND','Phòng Nội vụ','Phòng Kinh tế - Hạ tầng','Phòng Văn hóa - Khoa học',
    'Trung tâm Phục vụ hành chính công','Trung tâm Cung ứng dịch vụ công','Trạm Y tế','Ban Quản lý dự án',
    'Đảng uỷ - BCH Công an phường','BCHQS']::text[];
$$;

create or replace function private.tdn_chu_nhap() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when n.vai = 'admin' then array['ban_thuong_vu','uy_ban_kiem_tra','van_phong_dang_uy','ban_xay_dung_dang','mat_tran','doan_thanh_nien','hoi_phu_nu',
      'hoi_cuu_chien_binh','thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    when n.vai = 'ubkt' or n.don_vi = 'UBKT' then array['uy_ban_kiem_tra','mat_tran','doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh',
      'thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    when n.don_vi = 'VPĐU' then array['van_phong_dang_uy']
    when n.don_vi = 'Ban Xây dựng Đảng' then array['ban_xay_dung_dang']
    when n.don_vi = 'Đoàn Thanh niên' then array['doan_thanh_nien']
    when n.don_vi = 'Hội Liên hiệp Phụ nữ' then array['hoi_phu_nu']
    when n.don_vi = 'Hội Cựu chiến binh' then array['hoi_cuu_chien_binh']
    when n.don_vi = 'MTTQ' then array['mat_tran','doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh']
    when n.don_vi = 'HĐND' then array['thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    else array[]::text[] end from private.tdn_nguoi() n where n.vai is not null), array[]::text[])
$$;

update private.tdn_co_quan set don_vi = 'Ban Quản lý dự án' where ma = 'BQLDA' and don_vi is distinct from 'Ban Quản lý dự án';

revoke all on function private.tdn_chu_nhap() from public, anon, authenticated;
