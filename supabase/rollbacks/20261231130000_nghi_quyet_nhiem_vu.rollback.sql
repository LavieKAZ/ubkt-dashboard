-- Hoàn tác 20261231130000_nghi_quyet_nhiem_vu: bỏ hàm, trigger mới; mở lại luồng cũ.
-- Nhiệm vụ đã tạo trong ubkt_tasks và văn bản Thành ủy đã tách được giữ nguyên (không xóa dữ liệu).
drop trigger if exists ld_van_ban_dong_bo on public.ld_van_ban;
drop function if exists private.ld_dong_bo_van_ban();
drop function if exists public.ld_luu_nhiem_vu(jsonb);
drop function if exists private.ld_luu_nhiem_vu(jsonb);
drop policy if exists ld_tham_dinh_read on public.ld_tham_dinh;
alter table public.ld_tham_dinh drop constraint if exists ld_tham_dinh_nhiem_vu_id_fkey;
create policy ld_tham_dinh_read on public.ld_tham_dinh for select to authenticated
using ((select private.is_admin())
       or (private.ld_unit_role(nhiem_vu_id) is not null
           and exists (select 1 from public.ld_ky_danh_gia k where k.id = ky_id and k.trang_thai = 'da_chot')));
drop function if exists private.ld_task_role(text);
drop function if exists private.ld_doc_label(public.ld_van_ban);
drop index if exists public.ubkt_tasks_ld_van_ban_idx;
drop index if exists public.ld_ky_mot_ky_mo_moi_loai;
create unique index if not exists ld_ky_mot_ky_mo on public.ld_ky_danh_gia((true)) where trang_thai = 'mo';
grant select on public.ld_nhiem_vu, public.ld_bao_cao to authenticated;
grant insert, update on public.ld_nhiem_vu to authenticated;
grant execute on function public.ld_cap_nhat(jsonb), private.ld_cap_nhat(jsonb),
  public.ld_danh_gia_bao_cao(uuid, text, text), private.ld_danh_gia_bao_cao(uuid, text, text) to authenticated;
