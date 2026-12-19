-- Hoàn tác 20261231200000_ubnd_phan_cong (xóa dữ liệu phân công của UBND).
drop trigger if exists chan_ket_thuc_con_phan_viec on public.task_progress_logs;
delete from public.task_progress_logs where entry_type in ('phan_cong','de_nghi_xong_phan_viec','tham_dinh_cap_mot');
alter table public.task_progress_logs drop constraint if exists task_progress_logs_v21_check;
alter table public.task_progress_logs add constraint task_progress_logs_v21_check check (
  (entry_type = any (array['giao','cap_nhat','de_nghi_ket_thuc','tra_lai','tham_dinh','gia_han','tam_dung','chi_dao','phan_hoi','phoi_hop','dinh_chinh']))
  and (ky_bao_cao is null or ky_bao_cao ~ '^[0-9]{4}-(0[1-9]|1[0-2]|Q[1-4])$')
  and (entry_type <> 'de_nghi_ket_thuc' or (nullif(btrim(van_ban_so), '') is not null and van_ban_ngay is not null))
  and (entry_type <> 'dinh_chinh' or corrects_log_id is not null)
);
create or replace function private.is_task_partner(d jsonb)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select private.current_unit()) = any(private.task_co_units(d)), false);
$$;
drop function if exists public.ubnd_giao_don_vi(text,text[],text,date);
drop function if exists public.ubnd_thu_hoi_don_vi(text,text);
drop function if exists public.don_vi_de_nghi_xong(text,text,text,date);
drop function if exists public.ubnd_tham_dinh_don_vi(text,text,boolean,text);
drop function if exists private.ubnd_giao_don_vi(text,text[],text,date);
drop function if exists private.ubnd_thu_hoi_don_vi(text,text);
drop function if exists private.don_vi_de_nghi_xong(text,text,text,date);
drop function if exists private.ubnd_tham_dinh_don_vi(text,text,boolean,text);
drop function if exists private.ubnd_nhiem_vu(text);
drop function if exists private.ghi_nhat_ky_phan_cong(text,text,text);
drop function if exists private.bao_tin_don_vi(text,text,text,text,text);
drop function if exists private.chan_ket_thuc_con_phan_viec();
drop table if exists public.ubnd_phan_cong;
drop function if exists private.is_ubnd_account();
drop function if exists private.ubnd_don_vi_truc_thuoc();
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

    else null
  end;
$$;

