-- Theo dõi kiểm tra, giám sát qua các năm.
-- Mỗi chủ thể nhập cuộc của mình theo tài khoản đơn vị (cùng danh mục đơn vị của trang đăng ký tài khoản):
--   Ban Thường vụ: tài khoản quản trị; Ủy ban Kiểm tra: tài khoản Ủy ban Kiểm tra;
--   Văn phòng Đảng ủy, Ban Xây dựng Đảng: chương trình riêng của cơ quan tham mưu, giúp việc;
--   Mặt trận: cuộc của Mặt trận và nhập thay các đoàn thể (Đoàn Thanh niên, Hội Liên hiệp Phụ nữ, Hội Cựu chiến binh), thẩm định kết quả giám sát của đoàn thể;
--   Hội đồng nhân dân: Thường trực và hai Ban.
-- Quản trị và Ủy ban Kiểm tra theo dõi tổng thể. Cơ quan, đơn vị chính quyền xem các cuộc giám sát mình là đối tượng.
-- Chương trình năm của Ban Thường vụ, Ủy ban Kiểm tra (private.ctkg_cuoc) được đọc chung, không nhập lại.
-- Không lưu họ tên đảng viên, chỉ số lượng.

create table if not exists private.tdn_co_quan (
  ma text primary key,
  ten text not null,
  don_vi text,
  stt int not null
);
insert into private.tdn_co_quan(ma, ten, don_vi, stt) values
  ('UBND', 'Ủy ban nhân dân phường', 'UBND Phường', 1),
  ('VP_UBND', 'Văn phòng Hội đồng nhân dân và Ủy ban nhân dân phường', 'Văn phòng UBND và HĐND', 2),
  ('P_KTHT', 'Phòng Kinh tế, Hạ tầng và Đô thị', 'Phòng Kinh tế - Hạ tầng', 3),
  ('P_VHKH', 'Phòng Văn hóa - Khoa học', 'Phòng Văn hóa - Khoa học', 4),
  ('P_NV', 'Phòng Nội vụ', 'Phòng Nội vụ', 5),
  ('TT_HCC', 'Trung tâm Phục vụ hành chính công phường', 'Trung tâm Phục vụ hành chính công', 6),
  ('TT_DVC', 'Trung tâm Cung ứng dịch vụ công phường', 'Trung tâm Cung ứng dịch vụ công', 7),
  ('BQLDA', 'Ban Quản lý dự án đầu tư xây dựng phường', null, 8),
  ('TYT', 'Trạm Y tế phường', 'Trạm Y tế', 9),
  ('CA', 'Công an phường', 'Đảng uỷ - BCH Công an phường', 10),
  ('QS', 'Ban Chỉ huy Quân sự phường', 'BCHQS', 11)
on conflict (ma) do update set ten = excluded.ten, don_vi = excluded.don_vi, stt = excluded.stt;

create table if not exists private.tdn_cuoc (
  id uuid primary key default gen_random_uuid(),
  nam int not null check (nam between 2000 and 2100),
  chu_the text not null check (chu_the in ('ban_thuong_vu','uy_ban_kiem_tra','van_phong_dang_uy','ban_xay_dung_dang','mat_tran',
    'doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh','thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi')),
  loai text not null check (loai in ('kiem_tra','giam_sat','kiem_soat_tai_san')),
  linh_vuc text not null check (linh_vuc in ('xay_dung_dang','tai_chinh_dang','tai_san_thu_nhap','dan_chu_co_so','hanh_chinh_cong','do_thi_dat_dai','van_hoa_xa_hoi')),
  noi_dung text not null check (char_length(btrim(noi_dung)) between 6 and 1000),
  loai_vb text check (char_length(loai_vb) <= 60),
  so_vb text check (char_length(so_vb) <= 60),
  ngay_vb date,
  co_quan_vb text check (char_length(co_quan_vb) <= 120),
  trich_yeu text check (char_length(trich_yeu) <= 600),
  tu_thang int not null check (tu_thang between 1 and 12),
  den_thang int not null check (den_thang between 1 and 12),
  doi_tuong_dang text[] not null default '{}',
  doi_tuong_cq text[] not null default '{}',
  so_dang_vien int check (so_dang_vien between 0 and 10000),
  uu_diem text check (char_length(uu_diem) <= 3000),
  han_che text check (char_length(han_che) <= 3000),
  kien_nghi text check (char_length(kien_nghi) <= 3000),
  tham_dinh text check (tham_dinh in ('cho','dat','tra')),
  y_kien_tham_dinh text check (char_length(y_kien_tham_dinh) <= 1000),
  tham_dinh_luc timestamptz,
  nguoi_tham_dinh uuid,
  tao_luc timestamptz not null default now(),
  sua_luc timestamptz not null default now(),
  nguoi_tao uuid default auth.uid(),
  nguoi_sua uuid default auth.uid(),
  check (den_thang >= tu_thang),
  check (cardinality(doi_tuong_dang) + cardinality(doi_tuong_cq) between 1 and 80)
);
create index if not exists tdn_cuoc_nam on private.tdn_cuoc(nam);
create table if not exists private.tdn_lich_su (
  id bigint generated always as identity primary key,
  cuoc_id uuid not null,
  hanh_dong text not null check (hanh_dong in ('them','sua','xoa','tham_dinh')),
  du_lieu jsonb,
  nguoi uuid default auth.uid(),
  luc timestamptz not null default now()
);
alter table private.tdn_co_quan enable row level security;
alter table private.tdn_cuoc enable row level security;
alter table private.tdn_lich_su enable row level security;
revoke all on private.tdn_co_quan, private.tdn_cuoc, private.tdn_lich_su from public, anon, authenticated;

-- Người đang đăng nhập: vai trò và đơn vị chuẩn hóa theo danh mục tài khoản.
create or replace function private.tdn_nguoi(out vai text, out don_vi text)
language sql stable security definer set search_path = '' as $$
  select p.role, case when p.role = 'vpdu' then 'VPĐU' else private.normalize_unit_name(coalesce(p.unit_name, p.requested_unit)) end
  from public.user_profiles p
  where p.id = (select auth.uid()) and p.approval_status = 'approved' and p.is_active is true
$$;
create or replace function private.tdn_nam_nay() returns int
language sql stable set search_path = '' as $$ select extract(year from (now() at time zone 'Asia/Ho_Chi_Minh'))::int $$;
create or replace function private.tdn_chu_dang(chu text) returns boolean
language sql immutable set search_path = '' as $$ select chu in ('ban_thuong_vu','uy_ban_kiem_tra','van_phong_dang_uy','ban_xay_dung_dang') $$;
create or replace function private.tdn_chu_nhap() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce((select case
    when n.vai = 'admin' then array['ban_thuong_vu','uy_ban_kiem_tra','van_phong_dang_uy','ban_xay_dung_dang','mat_tran','doan_thanh_nien','hoi_phu_nu',
      'hoi_cuu_chien_binh','thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    when n.vai = 'ubkt' or n.don_vi = 'UBKT' then array['uy_ban_kiem_tra']
    when n.don_vi = 'VPĐU' then array['van_phong_dang_uy']
    when n.don_vi = 'Ban Xây dựng Đảng' then array['ban_xay_dung_dang']
    when n.don_vi = 'MTTQ' then array['mat_tran','doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh']
    when n.don_vi = 'HĐND' then array['thuong_truc_hdnd','ban_kinh_te_ngan_sach','ban_van_hoa_xa_hoi']
    else array[]::text[] end from private.tdn_nguoi() n where n.vai is not null), array[]::text[])
$$;
create or replace function private.tdn_xem_tat_ca() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select n.vai in ('admin','ubkt') or n.don_vi = 'UBKT' from private.tdn_nguoi() n), false)
$$;
create or replace function private.tdn_co_quan_toi() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(c.ma), '{}') from private.tdn_co_quan c, private.tdn_nguoi() n where n.don_vi is not null and c.don_vi = n.don_vi
$$;
create or replace function private.tdn_duoc_tham_dinh() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select n.vai = 'admin' or n.don_vi = 'MTTQ' from private.tdn_nguoi() n), false)
$$;

create or replace function private.tdn_xem(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare nhap text[] := private.tdn_chu_nhap(); tat_ca boolean := private.tdn_xem_tat_ca(); cq text[] := private.tdn_co_quan_toi();
begin
  if (select vai from private.tdn_nguoi()) is null or (not tat_ca and cardinality(nhap) = 0 and cardinality(cq) = 0) then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'nam_hien_tai', private.tdn_nam_nay(),
    'quyen', jsonb_build_object('nhap', to_jsonb(nhap), 'xem_tat_ca', tat_ca, 'tham_dinh', private.tdn_duoc_tham_dinh()),
    'to_chuc', coalesce((select jsonb_agg(jsonb_build_object('ma', u.id, 'ten', u.ten) order by u.stt)
      from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')), '[]'),
    'co_quan', coalesce((select jsonb_agg(jsonb_build_object('ma', c.ma, 'ten', c.ten) order by c.stt) from private.tdn_co_quan c), '[]'),
    'cuoc', coalesce((select jsonb_agg(x order by x->>'nam', x->>'tu_thang') from (
      select jsonb_build_object('id', c.id, 'nguon', 'phieu', 'nam', c.nam, 'chu_the', c.chu_the, 'loai', c.loai, 'linh_vuc', c.linh_vuc,
        'noi_dung', c.noi_dung, 'loai_vb', c.loai_vb, 'so_vb', c.so_vb, 'ngay_vb', c.ngay_vb, 'co_quan_vb', c.co_quan_vb, 'trich_yeu', c.trich_yeu,
        'tu_thang', c.tu_thang, 'den_thang', c.den_thang, 'doi_tuong_dang', to_jsonb(c.doi_tuong_dang), 'doi_tuong_cq', to_jsonb(c.doi_tuong_cq),
        'so_dang_vien', c.so_dang_vien, 'uu_diem', c.uu_diem, 'han_che', c.han_che, 'kien_nghi', c.kien_nghi,
        'tham_dinh', c.tham_dinh, 'y_kien_tham_dinh', c.y_kien_tham_dinh, 'sua', c.chu_the = any(nhap)) x
      from private.tdn_cuoc c
      where tat_ca or c.chu_the = any(nhap) or c.doi_tuong_cq && cq
      union all
      select jsonb_build_object('id', k.id, 'nguon', 'chuong_trinh', 'nam', k.nam, 'chu_the', k.chu_the, 'loai', k.loai, 'linh_vuc', null,
        'noi_dung', coalesce(nullif(btrim(k.noi_dung), ''), k.ten), 'tu_thang', k.tu_thang, 'den_thang', k.den_thang,
        'doi_tuong_dang', to_jsonb(k.doi_tuong), 'doi_tuong_cq', '[]'::jsonb, 'so_dang_vien', k.dv_so, 'sua', false)
      from private.ctkg_cuoc k where tat_ca and k.loai <> 'thuong_xuyen'
    ) s), '[]')
  );
end $$;

create or replace function private.tdn_luu(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  nhap text[] := private.tdn_chu_nhap();
  v_id uuid := nullif(p->>'id', '')::uuid;
  cu private.tdn_cuoc;
  chu text := p->>'chu_the';
  dang boolean := private.tdn_chu_dang(p->>'chu_the');
  v_nam int := (p->>'nam')::int;
  nay int := private.tdn_nam_nay();
  dt text[] := coalesce((select array_agg(distinct v) from jsonb_array_elements_text(coalesce(p->'doi_tuong', '[]')) v where btrim(v) <> ''), '{}');
  da_lam boolean;
  moi private.tdn_cuoc;
begin
  if cardinality(nhap) = 0 then raise insufficient_privilege; end if;
  if v_id is not null then
    select * into cu from private.tdn_cuoc where id = v_id for update;
    if cu.id is null then raise exception 'Không tìm thấy cuộc cần sửa.'; end if;
    if not cu.chu_the = any(nhap) then raise insufficient_privilege; end if;
  end if;
  if chu is null or not chu = any(nhap) then raise exception 'Tài khoản không được nhập cuộc của chủ thể này.'; end if;
  if v_nam is null or v_nam not between 2000 and nay + 5 then raise exception 'Năm không hợp lệ.'; end if;
  if chu in ('ban_thuong_vu','uy_ban_kiem_tra') and v_nam > nay then
    raise exception 'Chương trình năm sau của Ban Thường vụ, Ủy ban Kiểm tra nhập tại trang Chương trình kiểm tra, giám sát.';
  end if;
  if (dang and p->>'loai' not in ('kiem_tra','giam_sat','kiem_soat_tai_san')) or (p->>'loai' = 'kiem_soat_tai_san' and chu <> 'uy_ban_kiem_tra')
     or (not dang and p->>'loai' is distinct from 'giam_sat') then
    raise exception 'Loại cuộc không phù hợp với chủ thể.';
  end if;
  if cardinality(dt) = 0 then raise exception 'Chọn ít nhất một đối tượng.'; end if;
  if dang and exists (select 1 from unnest(dt) v where not exists (select 1 from public.tdk_units u where u.id = v and u.hieu_luc)) then
    raise exception 'Đối tượng phải là tổ chức đảng trực thuộc.';
  end if;
  if not dang and exists (select 1 from unnest(dt) v where not exists (select 1 from private.tdn_co_quan c where c.ma = v)) then
    raise exception 'Đối tượng phải là cơ quan, đơn vị chính quyền.';
  end if;
  if coalesce((p->>'tu_thang')::int, 0) not between 1 and 12 or coalesce((p->>'den_thang')::int, 0) not between 1 and 12
     or (p->>'den_thang')::int < (p->>'tu_thang')::int then
    raise exception 'Thời gian không hợp lệ.';
  end if;
  if nullif(p->>'so_dang_vien', '') is not null and (p->>'so_dang_vien') !~ '^\d+$' then raise exception 'Số đảng viên là số không âm.'; end if;
  da_lam := v_nam <= nay;
  if v_id is null then
    insert into private.tdn_cuoc(nam, chu_the, loai, linh_vuc, noi_dung, loai_vb, so_vb, ngay_vb, co_quan_vb, trich_yeu, tu_thang, den_thang,
      doi_tuong_dang, doi_tuong_cq, so_dang_vien, uu_diem, han_che, kien_nghi, tham_dinh)
    values (v_nam, chu, p->>'loai', p->>'linh_vuc', btrim(p->>'noi_dung'), nullif(btrim(p->>'loai_vb'), ''), nullif(btrim(p->>'so_vb'), ''),
      nullif(p->>'ngay_vb', '')::date, nullif(btrim(p->>'co_quan_vb'), ''), nullif(btrim(p->>'trich_yeu'), ''),
      (p->>'tu_thang')::int, (p->>'den_thang')::int, case when dang then dt else '{}' end, case when dang then '{}' else dt end,
      nullif(p->>'so_dang_vien', '')::int,
      case when da_lam then nullif(btrim(p->>'uu_diem'), '') end, case when da_lam then nullif(btrim(p->>'han_che'), '') end,
      case when da_lam then nullif(btrim(p->>'kien_nghi'), '') end,
      case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then 'cho' end)
    returning * into moi;
    insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (moi.id, 'them', to_jsonb(moi));
  else
    update private.tdn_cuoc set nam = v_nam, chu_the = chu, loai = p->>'loai', linh_vuc = p->>'linh_vuc', noi_dung = btrim(p->>'noi_dung'),
      loai_vb = nullif(btrim(p->>'loai_vb'), ''), so_vb = nullif(btrim(p->>'so_vb'), ''), ngay_vb = nullif(p->>'ngay_vb', '')::date,
      co_quan_vb = nullif(btrim(p->>'co_quan_vb'), ''), trich_yeu = nullif(btrim(p->>'trich_yeu'), ''),
      tu_thang = (p->>'tu_thang')::int, den_thang = (p->>'den_thang')::int,
      doi_tuong_dang = case when dang then dt else '{}' end, doi_tuong_cq = case when dang then '{}' else dt end,
      so_dang_vien = nullif(p->>'so_dang_vien', '')::int,
      uu_diem = case when da_lam then nullif(btrim(p->>'uu_diem'), '') end, han_che = case when da_lam then nullif(btrim(p->>'han_che'), '') end,
      kien_nghi = case when da_lam then nullif(btrim(p->>'kien_nghi'), '') end,
      tham_dinh = case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then 'cho' end,
      y_kien_tham_dinh = case when chu in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then y_kien_tham_dinh end,
      sua_luc = now(), nguoi_sua = auth.uid()
    where id = v_id returning * into moi;
    insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (moi.id, 'sua', to_jsonb(moi));
  end if;
  return jsonb_build_object('id', moi.id);
end $$;

create or replace function private.tdn_xoa(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cu private.tdn_cuoc;
begin
  select * into cu from private.tdn_cuoc where id = nullif(p->>'id', '')::uuid for update;
  if cu.id is null then raise exception 'Không tìm thấy cuộc cần xóa.'; end if;
  if not cu.chu_the = any(private.tdn_chu_nhap()) then raise insufficient_privilege; end if;
  insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (cu.id, 'xoa', to_jsonb(cu));
  delete from private.tdn_cuoc where id = cu.id;
  return jsonb_build_object('id', cu.id);
end $$;

create or replace function private.tdn_tham_dinh(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cu private.tdn_cuoc; kq text := p->>'ket_qua'; yk text := nullif(btrim(p->>'y_kien'), '');
begin
  if not private.tdn_duoc_tham_dinh() then raise insufficient_privilege; end if;
  select * into cu from private.tdn_cuoc where id = nullif(p->>'id', '')::uuid for update;
  if cu.id is null or cu.chu_the not in ('doan_thanh_nien','hoi_phu_nu','hoi_cuu_chien_binh') then raise exception 'Không tìm thấy cuộc giám sát của đoàn thể.'; end if;
  if kq not in ('dat','tra') then raise exception 'Kết quả thẩm định không hợp lệ.'; end if;
  if kq = 'tra' and yk is null then raise exception 'Ghi lý do trả lại.'; end if;
  update private.tdn_cuoc set tham_dinh = kq, y_kien_tham_dinh = yk, tham_dinh_luc = now(), nguoi_tham_dinh = auth.uid() where id = cu.id returning * into cu;
  insert into private.tdn_lich_su(cuoc_id, hanh_dong, du_lieu) values (cu.id, 'tham_dinh', jsonb_build_object('ket_qua', kq, 'y_kien', yk));
  return jsonb_build_object('id', cu.id, 'tham_dinh', kq);
end $$;

revoke all on function private.tdn_nguoi(), private.tdn_nam_nay(), private.tdn_chu_dang(text), private.tdn_chu_nhap(), private.tdn_xem_tat_ca(),
  private.tdn_co_quan_toi(), private.tdn_duoc_tham_dinh(), private.tdn_xem(jsonb), private.tdn_luu(jsonb), private.tdn_xoa(jsonb), private.tdn_tham_dinh(jsonb)
  from public, anon;
grant execute on function private.tdn_xem(jsonb), private.tdn_luu(jsonb), private.tdn_xoa(jsonb), private.tdn_tham_dinh(jsonb) to authenticated;

create or replace function public.tdn_xem(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.tdn_xem(p) $$;
create or replace function public.tdn_luu(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.tdn_luu(p) $$;
create or replace function public.tdn_xoa(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.tdn_xoa(p) $$;
create or replace function public.tdn_tham_dinh(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.tdn_tham_dinh(p) $$;
revoke all on function public.tdn_xem(jsonb), public.tdn_luu(jsonb), public.tdn_xoa(jsonb), public.tdn_tham_dinh(jsonb) from public, anon;
grant execute on function public.tdn_xem(jsonb), public.tdn_luu(jsonb), public.tdn_xoa(jsonb), public.tdn_tham_dinh(jsonb) to authenticated;
