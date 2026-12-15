-- Cho Quản trị, Văn phòng Đảng ủy, Ủy ban Kiểm tra tải danh sách nhiệm vụ đã lưu trữ (chỉ đọc).
create or replace function private.xuat_nhiem_vu_luu_tru()
returns table(nguon text, van_ban text, noi_dung text, don_vi_chu_tri text, don_vi_phoi_hop text,
  thoi_han text, ket_qua text, tinh_trang text, tham_dinh text, ngay_tao timestamptz, thu_tu numeric, dot_luu_tru text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.user_profiles p
    where p.id = (select auth.uid()) and p.role in ('admin','vpdu','ubkt')
      and p.approval_status = 'approved' and p.is_active is true
  ) then
    raise exception 'Không có quyền xem dữ liệu lưu trữ.';
  end if;
  return query
    select t.data->>'group', t.data->>'doc', t.data->>'task', t.data->>'unit', t.data->>'coUnit',
           coalesce(nullif(t.data->>'deadlineText',''), t.data->>'deadline'), t.data->>'result',
           t.data->>'status', t.data->>'vpduAssessment', t.created_at,
           case when jsonb_typeof(t.data->'order') = 'number' then (t.data->>'order')::numeric end,
           t.dot_luu_tru
    from luu_tru.ubkt_tasks t
    order by t.data->>'group' desc, t.created_at, (case when jsonb_typeof(t.data->'order') = 'number' then (t.data->>'order')::numeric end);
end;
$$;
revoke all on function private.xuat_nhiem_vu_luu_tru() from public, anon;
grant execute on function private.xuat_nhiem_vu_luu_tru() to authenticated;
grant usage on schema private to authenticated;

create or replace function public.xuat_nhiem_vu_luu_tru()
returns table(nguon text, van_ban text, noi_dung text, don_vi_chu_tri text, don_vi_phoi_hop text,
  thoi_han text, ket_qua text, tinh_trang text, tham_dinh text, ngay_tao timestamptz, thu_tu numeric, dot_luu_tru text)
language sql
stable
security invoker
set search_path = ''
as $$ select * from private.xuat_nhiem_vu_luu_tru(); $$;
revoke all on function public.xuat_nhiem_vu_luu_tru() from public, anon;
grant execute on function public.xuat_nhiem_vu_luu_tru() to authenticated;
