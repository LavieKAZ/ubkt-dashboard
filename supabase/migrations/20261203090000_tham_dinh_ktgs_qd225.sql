-- Module "Bao cao, tham dinh KT-GS theo Quy dinh 225-QD/TW" tich hop vao UBKT Dashboard.
-- Thay the module bao cao KT-GS cu (Quy dinh 21): du lieu cu (ubkt_ktgs_reports, ubkt_ktgs_report_periods) giu nguyen, khong xoa.
-- Tat ca doi tuong moi co tien to tdk_ (bang) hoac schema tdk_private (ham definer). Chay lai duoc.

-- He thong thu thap, tham dinh bao cao KT-GS - Dang uy phuong Tan My
-- Giai doan 1. Tat ca bang co tien to tdk_ ; RLS bat tren moi bang.
create extension if not exists pgcrypto;

-- ===== DANH MUC =====
create table if not exists public.tdk_units (
  id text primary key,
  ten text not null,
  nhom text not null check (nhom in ('chi_bo','dang_bo','co_quan_tham_muu','hdnd','mttq','ubkt')),
  bieu text not null check (bieu in ('A','B','C','D','E','X')),
  cap_tren text references public.tdk_units(id),
  ma_dang text,
  linh_vuc text[] not null default '{}',
  base_org_id text references public.ubkt_base_orgs(id) on delete set null,
  stt int
);

create table if not exists public.tdk_periods (
  id text primary key,                 -- vi du: 2026-N (nam), 2026-6T (6 thang)
  ten text not null,
  loai text not null check (loai in ('nam','6_thang')),
  tu_ngay date not null,
  den_ngay date not null,
  han_nop date,
  mo boolean not null default true
);
alter table public.tdk_periods add column if not exists han_nop_luc timestamptz;

create table if not exists public.tdk_catalog (
  ma text primary key,
  ten text not null,
  loai_hd text not null check (loai_hd in ('kiem_tra','giam_sat','ca_hai')),
  hinh_thuc text,                      -- 'dau_hieu' neu chi dung cho kiem tra khi co dau hieu vi pham
  dung_cho text[] not null,            -- cb = chi bo; cu = cap uy dang uy; ubkt; tm = co quan tham muu
  linh_vuc text,                       -- dung cho R10
  thuoc_ubkt boolean not null default false,       -- R09
  cap_tren_giao boolean not null default false,    -- R08
  chi_ubkt_cap_tren boolean not null default false, -- R17
  stt int
);

create table if not exists public.tdk_rules (
  ma text primary key,
  mo_ta text not null,
  muc text not null check (muc in ('loi','canh_bao','tam_hoan')),
  ap_dung text not null,
  can_cu text not null,
  can_cu_nguyen_van text,
  bat boolean not null default true
);

-- ===== BAO CAO =====
create table if not exists public.tdk_reports (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references public.tdk_units(id),
  period_id text not null references public.tdk_periods(id),
  trang_thai text not null default 'nhap' check (trang_thai in ('nhap','da_nop','tra_lai','dat')),
  tong_dv int, dv_chinh_thuc int, dv_du_bi int, dv_mien_sh int,
  so_cap_uy_vien int, co_chi_uy boolean,
  van_ban_kh jsonb not null default '[]'::jsonb,
  co_ubkt boolean not null default false,
  so_to_cao int not null default 0,
  so_ky_luat int not null default 0,
  ky_luat_chi_tiet text,
  nguoi_lap text,
  ngay_nop timestamptz,
  nhan_dinh text,
  nguoi_duyet text,
  ngay_duyet timestamptz,
  updated_at timestamptz not null default now(),
  unique (unit_id, period_id)
);
create index if not exists tdk_reports_period_idx on public.tdk_reports(period_id);

create table if not exists public.tdk_activities (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.tdk_reports(id) on delete cascade,
  chu_the text not null check (chu_the in ('cap_uy','ubkt','tham_muu','hdnd','mttq')),
  loai_hd text not null check (loai_hd in ('kiem_tra','giam_sat')),
  -- kiem_tra: chap_hanh | dau_hieu | nhiem_vu_ktgs | tai_chinh | kiem_soat_ts ; giam_sat: thuong_xuyen | chuyen_de
  -- HDND/MTTQ: hinh thuc giam sat tu do
  hinh_thuc text,
  vai_tro text,                -- Bieu C: chu_tri | tham_gia
  chu_the_cu_the text,         -- Bieu D, E: Thuong truc HDND, Ban..., UB MTTQ, Hoi...
  so_vb text, ngay_vb date,
  van_ban_giao text,           -- Bieu C: van ban Dang uy giao (R10)
  noi_dung_ma text references public.tdk_catalog(ma),
  noi_dung_mo_ta text,
  doi_tuong_loai text check (doi_tuong_loai in ('dang_vien','to_chuc_dang','ngoai_dang')),
  doi_tuong_mo_ta text,        -- chuc danh / ten to chuc, KHONG ghi ho ten dang vien
  so_dv int not null default 0,
  so_cap_uy_vien int not null default 0,
  so_to_chuc int not null default 0,
  tu_ngay date, den_ngay date,
  kq_tot int not null default 0,
  kq_han_che int not null default 0,
  kq_vi_pham int not null default 0,
  so_xem_xet_kl int not null default 0,
  qd_ten text, qd_so text, qd_ngay_ky date, tb_ten text,
  tb_so text, tb_ngay date,
  so_dau_hieu int not null default 0,
  so_chuyen_kt int not null default 0,
  so_kien_nghi int not null default 0,
  so_kn_da_th int not null default 0,
  so_tt_to_chuc_dang int not null default 0,
  stt int,
  created_at timestamptz not null default now()
);
create index if not exists tdk_activities_report_idx on public.tdk_activities(report_id);

create table if not exists public.tdk_findings (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.tdk_reports(id) on delete cascade,
  activity_id uuid references public.tdk_activities(id) on delete cascade,
  rule_ma text not null references public.tdk_rules(ma),
  muc text not null,
  noi_dung text not null,
  created_at timestamptz not null default now()
);
create index if not exists tdk_findings_report_idx on public.tdk_findings(report_id);
create index if not exists tdk_findings_activity_idx on public.tdk_findings(activity_id);

-- ===== QUYEN: dung tai khoan cua Dashboard (public.user_profiles) =====
-- Chi admin va ubkt da duyet, dang hoat dong moi xem, tham dinh. Don vi nop khong can tai khoan.
create schema if not exists tdk_private;
revoke all on schema tdk_private from public;
grant usage on schema tdk_private to anon, authenticated;

create or replace function tdk_private.is_ubkt() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'ubkt')
      and p.approval_status = 'approved'
      and p.is_active is true
  )
$$;
revoke execute on function tdk_private.is_ubkt() from public, anon;
grant execute on function tdk_private.is_ubkt() to authenticated;

create or replace function public.tdk_is_ubkt() returns boolean
language sql stable security invoker set search_path = '' as $$
  select coalesce((select tdk_private.is_ubkt()), false)
$$;
revoke execute on function public.tdk_is_ubkt() from public, anon;
grant execute on function public.tdk_is_ubkt() to authenticated;

-- ===== RLS =====
alter table public.tdk_units enable row level security;
alter table public.tdk_periods enable row level security;
alter table public.tdk_catalog enable row level security;
alter table public.tdk_rules enable row level security;
alter table public.tdk_reports enable row level security;
alter table public.tdk_activities enable row level security;
alter table public.tdk_findings enable row level security;

drop policy if exists tdk_units_read on public.tdk_units;
create policy tdk_units_read on public.tdk_units for select to authenticated using (true);
drop policy if exists tdk_units_ubkt on public.tdk_units;
create policy tdk_units_ubkt on public.tdk_units for update to authenticated
  using ((select public.tdk_is_ubkt())) with check ((select public.tdk_is_ubkt()));
drop policy if exists tdk_periods_read on public.tdk_periods;
create policy tdk_periods_read on public.tdk_periods for select to authenticated using (true);
drop policy if exists tdk_periods_ubkt on public.tdk_periods;
create policy tdk_periods_ubkt on public.tdk_periods for all to authenticated
  using ((select public.tdk_is_ubkt())) with check ((select public.tdk_is_ubkt()));
drop policy if exists tdk_catalog_read on public.tdk_catalog;
create policy tdk_catalog_read on public.tdk_catalog for select to authenticated using (true);
drop policy if exists tdk_rules_read on public.tdk_rules;
create policy tdk_rules_read on public.tdk_rules for select to authenticated using (true);
drop policy if exists tdk_rules_ubkt on public.tdk_rules;
create policy tdk_rules_ubkt on public.tdk_rules for update to authenticated
  using ((select public.tdk_is_ubkt())) with check ((select public.tdk_is_ubkt()));

drop policy if exists tdk_reports_ubkt_read on public.tdk_reports;
create policy tdk_reports_ubkt_read on public.tdk_reports for select to authenticated
  using ((select public.tdk_is_ubkt()));
drop policy if exists tdk_reports_ubkt_update on public.tdk_reports;
create policy tdk_reports_ubkt_update on public.tdk_reports for update to authenticated
  using ((select public.tdk_is_ubkt())) with check ((select public.tdk_is_ubkt()));
drop policy if exists tdk_act_ubkt_read on public.tdk_activities;
create policy tdk_act_ubkt_read on public.tdk_activities for select to authenticated
  using ((select public.tdk_is_ubkt()));
drop policy if exists tdk_find_ubkt_read on public.tdk_findings;
create policy tdk_find_ubkt_read on public.tdk_findings for select to authenticated
  using ((select public.tdk_is_ubkt()));

grant select on public.tdk_units, public.tdk_periods, public.tdk_catalog, public.tdk_rules to authenticated;
grant update on public.tdk_units to authenticated;
grant insert, update, delete on public.tdk_periods to authenticated;
grant update on public.tdk_rules to authenticated;
grant select, update on public.tdk_reports to authenticated;
grant select on public.tdk_activities, public.tdk_findings to authenticated;
revoke all on public.tdk_units, public.tdk_periods, public.tdk_catalog, public.tdk_rules,
  public.tdk_reports, public.tdk_activities, public.tdk_findings from anon;

-- ===== CHAN DOI TRANG THAI TRAI PHEP =====
-- Don vi chi duoc chuyen sang 'da_nop' qua ham tdk_nop (sau khi tham dinh khong con Loi).
create or replace function public.tdk_guard_status() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.trang_thai is distinct from old.trang_thai then
    if public.tdk_is_ubkt() then
      return new;
    end if;
    if new.trang_thai = 'da_nop' and current_setting('tdk.cho_nop', true) = '1' then
      return new;
    end if;
    raise exception 'Không được tự đổi trạng thái báo cáo. Dùng nút "Nộp báo cáo".';
  end if;
  return new;
end $$;

drop trigger if exists tdk_guard_status on public.tdk_reports;
create trigger tdk_guard_status before update on public.tdk_reports
  for each row execute function public.tdk_guard_status();

-- Bo quy tac tham dinh R00-R17. Mot nguon duy nhat: ca giao dien va UBKT deu goi ham nay.
-- Them quy tac moi: them dong vao tdk_rules (03_seed.sql) va them khoi IF/FOR o duoi.

-- Loi tham dinh nam trong schema rieng (khong mo qua API), chay voi quyen chu so huu
-- de ghi ket qua ma don vi khong doc duoc. Tu kiem tra quyen o dau ham.

create or replace function tdk_private.tham_dinh(p_report uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  a record;
  per record;
  u record;
  n int;
  la_nam boolean;
  v_han timestamptz;
begin
  select * into r from public.tdk_reports where id = p_report;
  if not found then raise exception 'Không tìm thấy báo cáo'; end if;
  if auth.uid() is not null and not tdk_private.is_ubkt() then
    raise exception 'Không có quyền thẩm định báo cáo này.';
  end if;
  select * into u from public.tdk_units where id = r.unit_id;
  select * into per from public.tdk_periods where id = r.period_id;
  la_nam := per.loai = 'nam';

  delete from public.tdk_findings where report_id = p_report;

  -- R01: chua co ke hoach KT-GS
  if u.bieu in ('A','B','C') and not exists (
    select 1 from jsonb_array_elements(r.van_ban_kh) as doc where nullif(btrim(doc->>'so'), '') is not null
  ) then
    insert into public.tdk_findings(report_id, rule_ma, muc, noi_dung)
    values (p_report, 'R01', 'loi', 'Chưa ghi số văn bản chương trình, kế hoạch kiểm tra, giám sát năm.');
  end if;

  -- R02, R03, R11: chi xet o ky bao cao nam, phan cap uy
  if la_nam and u.bieu in ('A','B') then
    select count(*) into n from public.tdk_activities
      where report_id = p_report and chu_the = 'cap_uy' and loai_hd = 'kiem_tra' and hinh_thuc = 'chap_hanh';
    if n = 0 then
      insert into public.tdk_findings(report_id, rule_ma, muc, noi_dung)
      values (p_report, 'R02', 'canh_bao', 'Trong năm không có cuộc kiểm tra chấp hành, chuyên đề nào. Cần bổ sung vào kế hoạch.');
    end if;
    select count(*) into n from public.tdk_activities
      where report_id = p_report and chu_the = 'cap_uy' and loai_hd = 'giam_sat' and hinh_thuc = 'chuyen_de';
    if n = 0 then
      insert into public.tdk_findings(report_id, rule_ma, muc, noi_dung)
      values (p_report, 'R03', 'canh_bao', 'Trong năm không có cuộc giám sát chuyên đề nào; giám sát thường xuyên không được tính thay. Cần bổ sung vào kế hoạch.');
    end if;
  end if;
  if la_nam and u.bieu = 'B' then
    if not exists (select 1 from public.tdk_activities where report_id=p_report and chu_the='cap_uy' and doi_tuong_loai='to_chuc_dang' and loai_hd='kiem_tra')
       or not exists (select 1 from public.tdk_activities where report_id=p_report and chu_the='cap_uy' and doi_tuong_loai='to_chuc_dang' and loai_hd='giam_sat') then
      insert into public.tdk_findings(report_id, rule_ma, muc, noi_dung)
      values (p_report, 'R11', 'canh_bao', 'Đảng ủy chưa kiểm tra hoặc chưa giám sát tổ chức đảng cấp dưới nào trong năm.');
    end if;
  end if;

  -- R16: nop sau han (han_nop_luc co gio; neu chi co ngay thi han la het ngay, gio Viet Nam)
  v_han := coalesce(per.han_nop_luc, ((per.han_nop + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'));
  if v_han is not null and r.ngay_nop is not null and r.ngay_nop > v_han then
    insert into public.tdk_findings(report_id, rule_ma, muc, noi_dung)
    values (p_report, 'R16', 'canh_bao', 'Báo cáo nộp sau hạn ' ||
      to_char(v_han at time zone 'Asia/Ho_Chi_Minh', 'HH24 "giờ" MI "ngày" DD/MM/YYYY') || '.');
  end if;

  -- Quy tac theo tung cuoc
  for a in
    select t.*, c.thuoc_ubkt, c.cap_tren_giao, c.chi_ubkt_cap_tren, c.linh_vuc as c_linh_vuc, c.ten as c_ten
    from public.tdk_activities t left join public.tdk_catalog c on c.ma = t.noi_dung_ma
    where t.report_id = p_report order by t.stt nulls last, t.created_at
  loop
    -- R15: ngay khong hop le
    if (a.den_ngay is not null and a.tu_ngay is not null and a.den_ngay < a.tu_ngay)
       or (a.tu_ngay is not null and a.tu_ngay > per.den_ngay)
       or (a.den_ngay is not null and a.den_ngay < per.tu_ngay) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R15', 'loi', 'Thời gian của cuộc không hợp lệ hoặc nằm ngoài kỳ báo cáo.');
    end if;

    if u.bieu in ('D','E') or a.chu_the in ('hdnd','mttq') then continue; end if;

    -- R00: thieu thong tin bat buoc
    if a.chu_the in ('cap_uy','ubkt','tham_muu') and (a.noi_dung_ma is null or a.doi_tuong_loai is null or a.hinh_thuc is null
        or (a.chu_the = 'tham_muu' and coalesce(a.vai_tro, '') not in ('chu_tri','tham_gia'))) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R00', 'loi', 'Cuộc chưa chọn đủ hình thức, nội dung, đối tượng hoặc vai trò (nếu áp dụng).');
    end if;

    -- R04: ghi la giam sat nhung co ket luan vi pham / xem xet ky luat
    if a.loai_hd = 'giam_sat' and a.chu_the in ('cap_uy','ubkt','tham_muu') and (a.kq_vi_pham > 0 or a.so_xem_xet_kl > 0) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R04', 'loi', 'Cuộc ghi là giám sát nhưng có kết luận vi phạm hoặc xem xét kỷ luật. Giám sát phát hiện dấu hiệu vi phạm thì phải chuyển kiểm tra.');
    end if;

    -- R05: chi bo chon doi tuong la to chuc dang
    if u.bieu = 'A' and a.chu_the = 'cap_uy' and a.doi_tuong_loai = 'to_chuc_dang' then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R05', 'loi', 'Chi bộ chọn đối tượng là tổ chức đảng. Chi bộ chỉ kiểm tra, giám sát đảng viên trong chi bộ.');
    end if;

    -- R06: doi tuong ngoai Dang
    if a.chu_the in ('cap_uy','ubkt','tham_muu') and a.doi_tuong_loai = 'ngoai_dang' then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R06', 'loi', 'Đối tượng không phải tổ chức đảng, đảng viên.');
    end if;

    -- R07: so lieu vuot tong so
    if u.bieu in ('A','B') and r.tong_dv is not null and a.so_dv > r.tong_dv then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R07', 'loi', 'Số đảng viên được kiểm tra, giám sát (' || a.so_dv || ') lớn hơn tổng số đảng viên (' || r.tong_dv || ').');
    end if;
    if a.chu_the in ('cap_uy','ubkt','tham_muu') and (a.kq_tot + a.kq_han_che + a.kq_vi_pham) > (a.so_dv + a.so_to_chuc) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R07', 'loi', 'Tổng kết quả (tốt, hạn chế, vi phạm) lớn hơn số đối tượng.');
    end if;

    -- R08: chi bo kiem tra dau hieu ve nhiem vu cap tren giao
    if u.bieu = 'A' and a.chu_the = 'cap_uy' and a.hinh_thuc = 'dau_hieu' and coalesce(a.cap_tren_giao,false) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R08', 'loi', 'Chi bộ kiểm tra khi có dấu hiệu vi phạm về nhiệm vụ cấp trên giao: không thuộc thẩm quyền chi bộ.');
    end if;

    -- R09: chi bo, co quan tham muu lam viec cua UBKT
    if ((u.bieu = 'A' and a.chu_the = 'cap_uy') or a.chu_the = 'tham_muu')
       and (coalesce(a.thuoc_ubkt,false) or a.hinh_thuc in ('nhiem_vu_ktgs','tai_chinh','kiem_soat_ts')) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R09', 'loi', 'Nội dung thuộc thẩm quyền của ủy ban kiểm tra' || coalesce(' (' || a.c_ten || ')', '') || '.');
    end if;

    -- R10: co quan tham muu ngoai linh vuc, khong co van ban giao
    if a.chu_the = 'tham_muu' and a.noi_dung_ma is not null
       and (a.c_linh_vuc is null or not (a.c_linh_vuc = any(u.linh_vuc)))
       and coalesce(trim(a.van_ban_giao),'') = '' then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R10', 'loi', 'Nội dung ngoài lĩnh vực phụ trách của cơ quan, không ghi văn bản Đảng ủy giao.');
    end if;

    -- R12: giam sat phat hien dau hieu chua chuyen kiem tra
    if a.loai_hd = 'giam_sat' and a.so_dau_hieu > a.so_chuyen_kt then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R12', 'canh_bao', 'Phát hiện ' || a.so_dau_hieu || ' trường hợp có dấu hiệu vi phạm, mới chuyển kiểm tra ' || a.so_chuyen_kt || '.');
    end if;

    -- R13: co vi pham nhung chua co thong bao ket luan / xem xet ky luat
    if a.loai_hd = 'kiem_tra' and a.kq_vi_pham > 0 and (coalesce(trim(a.tb_so),'') = '' or a.so_xem_xet_kl = 0) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R13', 'canh_bao', 'Kết luận có vi phạm nhưng chưa ghi thông báo kết luận hoặc chưa xem xét kỷ luật.');
    end if;

    -- R17: UBKT dang uy truc thuoc lam kiem soat tai san, thu nhap
    if a.chu_the = 'ubkt' and (a.hinh_thuc = 'kiem_soat_ts' or coalesce(a.chi_ubkt_cap_tren,false)) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R17', 'loi', 'Kiểm soát tài sản, thu nhập không thuộc thẩm quyền ủy ban kiểm tra cấp dưới.');
    end if;
  end loop;

  -- bo cac quy tac dang tat
  delete from public.tdk_findings f using public.tdk_rules x
    where f.report_id = p_report and x.ma = f.rule_ma and not x.bat;
end $$;

revoke execute on function tdk_private.tham_dinh(uuid) from public, anon;
grant execute on function tdk_private.tham_dinh(uuid) to authenticated;

-- Ham goi tu giao dien: chay tham dinh, tra ve ket qua (don vi nhan tap rong vi RLS).
create or replace function public.tdk_tham_dinh(p_report uuid)
returns setof public.tdk_findings
language plpgsql security invoker set search_path = '' as $$
begin
  perform tdk_private.tham_dinh(p_report);
  return query select * from public.tdk_findings where report_id = p_report order by id;
end $$;

revoke execute on function public.tdk_tham_dinh(uuid) from public, anon;
grant execute on function public.tdk_tham_dinh(uuid) to authenticated;

-- Danh muc quy tac (can cu tom tat; nguyen van se do ChatGPT trich va UBKT dan vao cot can_cu_nguyen_van)
insert into public.tdk_rules(ma, mo_ta, muc, ap_dung, can_cu) values
('R00','Thiếu thông tin bắt buộc của cuộc','loi','A, B, C','Yêu cầu nhập liệu của hệ thống'),
('R01','Chưa có kế hoạch kiểm tra, giám sát năm','loi','A, B, C','Điều 6 khoản 1 Quy định 225-QĐ/TW (chi bộ); Điều 4, Điều 5 (cấp ủy, cơ quan tham mưu)'),
('R02','Trong năm không có cuộc kiểm tra chấp hành, chuyên đề nào','canh_bao','A, B (phần cấp ủy)','Điều 6 khoản 1 Quy định 225-QĐ/TW; nguyên tắc kiểm soát của UBKT, không phải chỉ tiêu'),
('R03','Trong năm không có cuộc giám sát chuyên đề nào; giám sát thường xuyên không tính thay','canh_bao','A, B (phần cấp ủy)','Điều 6 khoản 1 Quy định 225-QĐ/TW; nguyên tắc kiểm soát của UBKT, không phải chỉ tiêu'),
('R04','Ghi là giám sát nhưng có kết luận vi phạm, xem xét kỷ luật','loi','A, B, C','Phân biệt kiểm tra và giám sát tại Quy định 225-QĐ/TW'),
('R05','Chi bộ chọn đối tượng là tổ chức đảng','loi','A','Điều 6 Quy định 225-QĐ/TW'),
('R06','Đối tượng không phải tổ chức đảng, đảng viên','loi','A, B, C','Điều 30 Điều lệ Đảng'),
('R07','Số liệu vượt tổng số','loi','A, B, C','Tự kiểm tra số liệu'),
('R08','Chi bộ kiểm tra khi có dấu hiệu vi phạm về nhiệm vụ cấp trên giao','loi','A','Điều 6 khoản 2 Quy định 225-QĐ/TW'),
('R09','Chi bộ, cơ quan tham mưu chọn nội dung thuộc thẩm quyền ủy ban kiểm tra','loi','A, C','Điều 32 Điều lệ Đảng; Điều 7 Quy định 225-QĐ/TW'),
('R10','Cơ quan tham mưu làm ngoài lĩnh vực phụ trách, không có văn bản giao','loi','C','Điều 5 khoản 1 điểm 1.2 Quy định 225-QĐ/TW'),
('R11','Đảng ủy chưa kiểm tra hoặc chưa giám sát tổ chức đảng cấp dưới','canh_bao','B','Điều 4 Quy định 225-QĐ/TW'),
('R12','Giám sát phát hiện dấu hiệu vi phạm nhưng chưa chuyển kiểm tra','canh_bao','A, B, C','Quy định 225-QĐ/TW'),
('R13','Có vi phạm nhưng chưa có thông báo kết luận hoặc chưa xem xét kỷ luật','canh_bao','A, B','Quy định 225-QĐ/TW, chương thi hành kỷ luật'),
('R14','Một đảng viên bị kiểm tra trùng nội dung trong năm','tam_hoan','A, B','Tạm hoãn: giai đoạn 1 không lưu họ tên đảng viên'),
('R15','Thời gian của cuộc không hợp lệ hoặc ngoài kỳ báo cáo','loi','Tất cả','Tự kiểm tra số liệu'),
('R16','Nộp báo cáo sau hạn','canh_bao','Tất cả','Văn bản hướng dẫn chế độ báo cáo của UBKT'),
('R17','Ủy ban kiểm tra cấp dưới báo cáo có kiểm soát tài sản, thu nhập','loi','B (phần B6)','Quy định 225-QĐ/TW, điều khoản về thẩm quyền kiểm soát tài sản, thu nhập')
on conflict (ma) do update set mo_ta=excluded.mo_ta, muc=excluded.muc, ap_dung=excluded.ap_dung, can_cu=excluded.can_cu;
update public.tdk_rules set bat = false where ma = 'R14';

-- Danh muc noi dung chuan. dung_cho: cb = chi bo; cu = dang uy (cap uy); ubkt; tm = co quan tham muu
insert into public.tdk_catalog(ma, ten, loai_hd, hinh_thuc, dung_cho, linh_vuc, thuoc_ubkt, cap_tren_giao, chi_ubkt_cap_tren, stt) values
('CB01','Việc thực hiện nhiệm vụ đảng viên','ca_hai',null,'{cb,cu,ubkt}',null,false,false,false,10),
('CB02','Việc chấp hành nghị quyết của chi bộ','ca_hai',null,'{cb}',null,false,false,false,11),
('CB03','Việc thực hiện nhiệm vụ do chi bộ phân công','ca_hai',null,'{cb}',null,false,false,false,12),
('CB04','Việc thực hiện quy định về trách nhiệm nêu gương','ca_hai',null,'{cb,cu,ubkt}',null,false,false,false,13),
('CB05','Việc giữ gìn phẩm chất chính trị, đạo đức, lối sống','ca_hai',null,'{cb,cu,ubkt}',null,false,false,false,14),
('CB06','Việc chấp hành chế độ sinh hoạt đảng, đóng đảng phí','ca_hai',null,'{cb,cu,ubkt}',null,false,false,false,15),
('CB07','Việc thực hiện trách nhiệm của đảng viên đối với tổ chức đảng và nhân dân nơi cư trú','ca_hai',null,'{cb,cu,ubkt}',null,false,false,false,16),
('DH01','Dấu hiệu vi phạm về phẩm chất chính trị, tư tưởng','kiem_tra','dau_hieu','{cb,cu,ubkt}',null,false,false,false,20),
('DH02','Dấu hiệu vi phạm về đạo đức, lối sống','kiem_tra','dau_hieu','{cb,cu,ubkt}',null,false,false,false,21),
('DH03','Dấu hiệu vi phạm trong sinh hoạt đảng','kiem_tra','dau_hieu','{cb,cu,ubkt}',null,false,false,false,22),
('DH04','Dấu hiệu vi phạm trong thực hiện nhiệm vụ chi bộ giao','kiem_tra','dau_hieu','{cb}',null,false,false,false,23),
('DH05','Dấu hiệu vi phạm trong thực hiện nhiệm vụ đảng viên','kiem_tra','dau_hieu','{cb,cu,ubkt}',null,false,false,false,24),
('DH06','Dấu hiệu vi phạm trong thực hiện nhiệm vụ cấp trên giao','kiem_tra','dau_hieu','{cb,cu,ubkt}',null,false,true,false,25),
('CU01','Chấp hành chủ trương, quy định của Đảng, pháp luật của Nhà nước','ca_hai',null,'{cu,ubkt,tm}',null,false,false,false,30),
('CU02','Thực hiện nguyên tắc tổ chức và hoạt động của Đảng, quy chế làm việc','ca_hai',null,'{cu,ubkt,tm}',null,false,false,false,31),
('CU03','Công tác cán bộ','ca_hai',null,'{cu,ubkt,tm}','to_chuc',false,false,false,32),
('CU04','Thực hành tiết kiệm, phòng, chống tham nhũng, lãng phí, tiêu cực','ca_hai',null,'{cu,ubkt,tm}',null,false,false,false,33),
('CU05','Giải quyết khiếu nại, tố cáo','ca_hai',null,'{cu,ubkt,tm}',null,false,false,false,34),
('CU06','Kê khai, công khai tài sản, thu nhập','ca_hai',null,'{cu,ubkt}',null,false,false,false,35),
('CU07','Lãnh đạo chuyển đổi số, cải cách hành chính','ca_hai',null,'{cu,ubkt,tm}',null,false,false,false,36),
('CU08','Thực hiện nghị quyết, chương trình công tác năm','ca_hai',null,'{cu,ubkt}',null,false,false,false,37),
('UB01','Thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật đảng','kiem_tra','nhiem_vu_ktgs','{ubkt,cb,tm}',null,true,false,false,40),
('UB02','Tài chính đảng','kiem_tra','tai_chinh','{ubkt,cb,tm}',null,true,false,false,41),
('UB03','Kiểm soát tài sản, thu nhập','kiem_tra','kiem_soat_ts','{ubkt,cb,tm}',null,true,false,true,42),
('TM01','Công tác tổ chức, cán bộ, đảng viên','ca_hai',null,'{tm}','to_chuc',false,false,false,50),
('TM02','Công tác tuyên giáo, học tập, quán triệt nghị quyết','ca_hai',null,'{tm}','tuyen_giao',false,false,false,51),
('TM03','Công tác dân vận, thực hiện quy chế dân chủ ở cơ sở','ca_hai',null,'{tm}','dan_van',false,false,false,52),
('TM04','Công tác văn phòng, chế độ thông tin, báo cáo, văn thư, lưu trữ','ca_hai',null,'{tm}','van_phong',false,false,false,53),
('TM05','Công tác bồi dưỡng lý luận chính trị','ca_hai',null,'{tm}','ly_luan',false,false,false,54),
('TM06','Công tác kiểm tra, giám sát, kỷ luật đảng (tham mưu)','ca_hai',null,'{tm}','kiem_tra',false,false,false,55)
on conflict (ma) do update set ten=excluded.ten, loai_hd=excluded.loai_hd, hinh_thuc=excluded.hinh_thuc, dung_cho=excluded.dung_cho,
  linh_vuc=excluded.linh_vuc, thuoc_ubkt=excluded.thuoc_ubkt, cap_tren_giao=excluded.cap_tren_giao,
  chi_ubkt_cap_tren=excluded.chi_ubkt_cap_tren, stt=excluded.stt;

-- Ky bao cao
insert into public.tdk_periods(id, ten, loai, tu_ngay, den_ngay, han_nop, mo) values
('2026-N','Năm 2026','nam','2026-01-01','2026-12-31','2026-12-08',true)
on conflict (id) do nothing;
update public.tdk_periods set han_nop = '2026-12-08', han_nop_luc = '2026-12-08 17:00:00+07' where id = '2026-N' and han_nop_luc is null;

insert into public.tdk_units(id, ten, nhom, bieu, cap_tren, ma_dang, linh_vuc, stt) values
('CB001','Chi bộ Ban Xây dựng Đảng Đảng ủy phường','chi_bo','A',null,'79.CS030.CB001','{}',1),
('CB002','Chi bộ Văn phòng Đảng ủy phường','chi_bo','A',null,'79.CS030.CB002','{}',2),
('QS','Chi bộ Quân sự phường','chi_bo','A',null,null,'{}',3),
('CB003','Chi bộ Cơ quan Ủy ban kiểm tra Đảng ủy phường','chi_bo','A',null,'79.CS030.CB003','{}',4),
('CB004','Chi bộ Cơ quan Hội đồng nhân dân phường','chi_bo','A',null,'79.CS030.CB004','{}',5),
('CB005','Chi bộ Cơ quan Ủy ban Mặt trận Tổ quốc Việt Nam phường','chi_bo','A',null,'79.CS030.CB005','{}',6),
('CB006','Chi bộ Trung tâm Chính trị phường','chi_bo','A',null,'79.CS030.CB006','{}',7),
('CB008','Chi bộ phòng Văn hóa - Xã hội phường','chi_bo','A',null,'79.CS030.CB008','{}',8),
('CB009','Chi bộ phòng Kinh tế, Hạ tầng và Đô thị phường','chi_bo','A',null,'79.CS030.CB009','{}',9),
('CB010','Chi bộ Trung tâm phục vụ hành chính công phường','chi_bo','A',null,'79.CS030.CB010','{}',10),
('CB011','Chi bộ Cơ sở Trạm Y Tế phường Tân Mỹ','chi_bo','A',null,'79.CS030.CB011','{}',11),
('CB012','Chi bộ cơ sở Trung tâm Cung ứng Dịch vụ công phường Tân Mỹ','chi_bo','A',null,'79.CS030.CB012','{}',12),
('CB040','Chi bộ Phòng Nội vụ','chi_bo','A',null,'79.CS030.CB040','{}',13),
('CB008B','Chi bộ phòng Văn hóa - Khoa học','chi_bo','A',null,'79.CS030.CB008','{}',14),
('CB013','Chi bộ cơ sở Ban Quản lý dự án đầu tư xây dựng phường Tân Mỹ','chi_bo','A',null,'79.CS030.CB013','{}',15),
('CB014','Chi bộ khu phố 1','chi_bo','A',null,'79.CS030.CB014','{}',16),
('CB015','Chi bộ Khu phố 2','chi_bo','A',null,'79.CS030.CB015','{}',17),
('CB016','Chi bộ khu phố 3','chi_bo','A',null,'79.CS030.CB016','{}',18),
('CB017','Chi bộ khu phố 4','chi_bo','A',null,'79.CS030.CB017','{}',19),
('CB007','Chi bộ Văn phòng Hội đồng nhân dân và Ủy ban nhân dân phường','chi_bo','A',null,'79.CS030.CB007','{}',20),
('CB018','Chi bộ khu phố 5','chi_bo','A',null,'79.CS030.CB018','{}',21),
('CB019','Chi bộ khu phố 6','chi_bo','A',null,'79.CS030.CB019','{}',22),
('CB020','Chi bộ khu phố 7','chi_bo','A',null,'79.CS030.CB020','{}',23),
('CB021','Chi bộ khu phố 8','chi_bo','A',null,'79.CS030.CB021','{}',24),
('CB022','Chi bộ khu phố 9','chi_bo','A',null,'79.CS030.CB022','{}',25),
('CB023','Chi bộ khu phố 10','chi_bo','A',null,'79.CS030.CB023','{}',26),
('CB024','Chi bộ khu phố 11','chi_bo','A',null,'79.CS030.CB024','{}',27),
('CB025','Chi bộ khu phố 12','chi_bo','A',null,'79.CS030.CB025','{}',28),
('CB026','Chi bộ khu phố 13','chi_bo','A',null,'79.CS030.CB026','{}',29),
('CB027','Chi bộ khu phố 14','chi_bo','A',null,'79.CS030.CB027','{}',30),
('CB028','Chi bộ khu phố 15','chi_bo','A',null,'79.CS030.CB028','{}',31),
('CB029','Chi bộ khu phố 16','chi_bo','A',null,'79.CS030.CB029','{}',32),
('CB030','Chi bộ khu phố 17','chi_bo','A',null,'79.CS030.CB030','{}',33),
('CB031','Chi bộ khu phố 18','chi_bo','A',null,'79.CS030.CB031','{}',34),
('CB032','Chi bộ khu phố 19','chi_bo','A',null,'79.CS030.CB032','{}',35),
('CB033','Chi bộ khu phố 20','chi_bo','A',null,'79.CS030.CB033','{}',36),
('CB034','Chi bộ khu phố 21','chi_bo','A',null,'79.CS030.CB034','{}',37),
('CB035','Chi bộ khu phố 22','chi_bo','A',null,'79.CS030.CB035','{}',38),
('CB036','Chi bộ CTY CP trường TH,THCS & THPT quốc tế CANADA','chi_bo','A',null,'79.CS030.CB036','{}',39),
('CB037','Chi bộ CTY TNHH TMSX TIẾN HÙNG','chi_bo','A',null,'79.CS030.CB037','{}',40),
('CB038','Chi bộ CTY CP ĐỨC KHẢI','chi_bo','A',null,'79.CS030.CB038','{}',41),
('CB039','Chi bộ Cty CP SohaFarm','chi_bo','A',null,'79.CS030.CB039','{}',42),
('TT001','Đảng bộ Trường Mầm non Phú Mỹ','dang_bo','B',null,'79.CS030.TT001','{}',43),
('TT002','Đảng bộ Trường Tiểu học Lê Văn Tám','dang_bo','B',null,'79.CS030.TT002','{}',46),
('TT003','Đảng bộ Trường Tiểu học Đinh Bộ Lĩnh','dang_bo','B',null,'79.CS030.TT003','{}',49),
('TT004','Đảng bộ trường Tiểu học Phạm Hữu Lầu','dang_bo','B',null,'79.CS030.TT004','{}',52),
('TT005','Đảng bộ Trường Tiểu học Phú Mỹ','dang_bo','B',null,'79.CS030.TT005','{}',55),
('TT006','Đảng bộ Trường THCS Hoàng Quốc Việt','dang_bo','B',null,'79.CS030.TT006','{}',58),
('TT007','Đảng bộ Trường THCS Phạm Hữu Lầu','dang_bo','B',null,'79.CS030.TT007','{}',61),
('TT008','Đảng bộ Trường THPT Ngô Quyền','dang_bo','B',null,'79.CS030.TT008','{}',64),
('TT009','Đảng bộ Công ty TNHH một thành viên Dịch vụ Công ích Quận 7','dang_bo','B',null,'79.CS030.TT009','{}',68),
('TT010','Đảng bộ Công ty Cổ phần Sữa Việt Nam','dang_bo','B',null,'79.CS030.TT010','{}',73),
('TT011','Đảng bộ Bệnh viện đa khoa Nguyễn Thị Thập','dang_bo','B',null,'79.CS030.TT011','{}',100),
('CA','Đảng bộ Công an phường Tân Mỹ','dang_bo','B',null,null,'{}',105),
('TM-VP','Văn phòng Đảng ủy phường','co_quan_tham_muu','C',null,null,'{van_phong}',901),
('TM-BXD','Ban Xây dựng Đảng Đảng ủy phường','co_quan_tham_muu','C',null,null,'{to_chuc,tuyen_giao,dan_van}',902),
('TM-UBKT','Cơ quan Ủy ban Kiểm tra Đảng ủy phường','co_quan_tham_muu','C',null,null,'{kiem_tra}',903),
('TM-TTCT','Trung tâm Chính trị phường','co_quan_tham_muu','C',null,null,'{ly_luan}',904),
('HDND','Thường trực Hội đồng nhân dân phường','hdnd','D',null,null,'{}',905),
('MTTQ','Ủy ban Mặt trận Tổ quốc Việt Nam phường','mttq','E',null,null,'{}',906),
('UBKT','Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ','ubkt','X',null,null,'{}',907),
('TT001.CB001','Chi bộ 1','chi_bo','A','TT001','79.CS030.TT001.CB001','{}',44),
('TT001.CB002','Chi bộ 2','chi_bo','A','TT001','79.CS030.TT001.CB002','{}',45),
('TT002.CB002','Chi bộ 2','chi_bo','A','TT002','79.CS030.TT002.CB002','{}',47),
('TT002.CB001','Chi bộ 1','chi_bo','A','TT002','79.CS030.TT002.CB001','{}',48),
('TT003.CB001','Chi bộ 1','chi_bo','A','TT003','79.CS030.TT003.CB001','{}',50),
('TT003.CB002','Chi bộ 2','chi_bo','A','TT003','79.CS030.TT003.CB002','{}',51),
('TT004.CB001','Chi bộ 1','chi_bo','A','TT004','79.CS030.TT004.CB001','{}',53),
('TT004.CB002','Chi bộ 2','chi_bo','A','TT004','79.CS030.TT004.CB002','{}',54),
('TT005.CB001','Chi bộ 1','chi_bo','A','TT005','79.CS030.TT005.CB001','{}',56),
('TT005.CB002','Chi bộ 2','chi_bo','A','TT005','79.CS030.TT005.CB002','{}',57),
('TT006.CB001','Chi bộ 1','chi_bo','A','TT006','79.CS030.TT006.CB001','{}',59),
('TT006.CB002','Chi bộ 2','chi_bo','A','TT006','79.CS030.TT006.CB002','{}',60),
('TT007.CB001','Chi bộ 1','chi_bo','A','TT007','79.CS030.TT007.CB001','{}',62),
('TT007.CB002','Chi bộ 2','chi_bo','A','TT007','79.CS030.TT007.CB002','{}',63),
('TT008.CB001','Chi bộ 1','chi_bo','A','TT008','79.CS030.TT008.CB001','{}',65),
('TT008.CB002','Chi bộ 2','chi_bo','A','TT008','79.CS030.TT008.CB002','{}',66),
('TT008.CB003','Chi bộ 3','chi_bo','A','TT008','79.CS030.TT008.CB003','{}',67),
('TT009.CB001','Chi bộ Văn phòng','chi_bo','A','TT009','79.CS030.TT009.CB001','{}',69),
('TT009.CB002','Chi bộ Vận chuyển Vận hành trạm','chi_bo','A','TT009','79.CS030.TT009.CB002','{}',70),
('TT009.CB003','Chi bộ Dịch vụ Vệ sinh Môi trường','chi_bo','A','TT009','79.CS030.TT009.CB003','{}',71),
('TT009.CB004','Chi bộ Dịch vụ Đô thị','chi_bo','A','TT009','79.CS030.TT009.CB004','{}',72),
('TT010.CB001','Chi bộ Chi nhánh Hà Nội','chi_bo','A','TT010','79.CS030.TT010.CB001','{}',74),
('TT010.CB002','Chi bộ Chi nhánh - Nhà máy Sữa Đà Nẵng','chi_bo','A','TT010','79.CS030.TT010.CB002','{}',75),
('TT010.CB003','Chi bộ Nhà máy Nước giải khát Việt Nam','chi_bo','A','TT010','79.CS030.TT010.CB003','{}',76),
('TT010.CB004','Chi bộ Nhà máy Sữa Bình Định','chi_bo','A','TT010','79.CS030.TT010.CB004','{}',77),
('TT010.CB005','Chi bộ Nhà máy Sữa bột Việt Nam','chi_bo','A','TT010','79.CS030.TT010.CB005','{}',78),
('TT010.CB006','Chi bộ Nhà máy Sữa Cần Thơ','chi_bo','A','TT010','79.CS030.TT010.CB006','{}',79),
('TT010.CB007','Chi bộ Nhà máy sữa Dielac','chi_bo','A','TT010','79.CS030.TT010.CB007','{}',80),
('TT010.CB008','Chi bộ Nhà máy Sữa Lam Sơn','chi_bo','A','TT010','79.CS030.TT010.CB008','{}',81),
('TT010.CB009','Chi bộ Nhà máy Sữa Nghệ An','chi_bo','A','TT010','79.CS030.TT010.CB009','{}',82),
('TT010.CB010','Chi bộ Nhà máy Sữa Sài Gòn','chi_bo','A','TT010','79.CS030.TT010.CB010','{}',83),
('TT010.CB011','Chi bộ Nhà máy sữa Thống Nhất','chi_bo','A','TT010','79.CS030.TT010.CB011','{}',84),
('TT010.CB012','Chi bộ Nhà máy sữa Tiên Sơn (Bắc Ninh)','chi_bo','A','TT010','79.CS030.TT010.CB012','{}',85),
('TT010.CB013','Chi bộ Nhà máy sữa Trường Thọ','chi_bo','A','TT010','79.CS030.TT010.CB013','{}',86),
('TT010.CB014','Chi bộ Nhà máy Sữa Việt Nam','chi_bo','A','TT010','79.CS030.TT010.CB014','{}',87),
('TT010.CB015','Chi bộ Trang trại bò sữa Bình Định','chi_bo','A','TT010','79.CS030.TT010.CB015','{}',88),
('TT010.CB016','Chi bộ Trang trại Bò sữa Hà Tĩnh','chi_bo','A','TT010','79.CS030.TT010.CB016','{}',89),
('TT010.CB017','Chi bộ Trang trại bò sữa Nghệ An','chi_bo','A','TT010','79.CS030.TT010.CB017','{}',90),
('TT010.CB018','Chi bộ Trang trại Bò sữa Như Thanh - Thanh Hóa','chi_bo','A','TT010','79.CS030.TT010.CB018','{}',91),
('TT010.CB019','Chi bộ Trang trại bò sữa Thanh Hóa','chi_bo','A','TT010','79.CS030.TT010.CB019','{}',92),
('TT010.CB020','Chi bộ Trang trại bò sữa Tuyên Quang','chi_bo','A','TT010','79.CS030.TT010.CB020','{}',93),
('TT010.CB021','Chi bộ Trang trại bò sữa Vinamilk Đà Lạt','chi_bo','A','TT010','79.CS030.TT010.CB021','{}',94),
('TT010.CB022','Chi bộ Trang trại Bò sữa Tây Ninh','chi_bo','A','TT010','79.CS030.TT010.CB022','{}',95),
('TT010.CB023','Chi bộ Trung tâm Kho vận- Sản xuất và Phân phối phía Bắc Kho vận Hà Nội','chi_bo','A','TT010','79.CS030.TT010.CB023','{}',96),
('TT010.CB024','Chi bộ Trung tâm Kho vận và Phân phối phía Nam','chi_bo','A','TT010','79.CS030.TT010.CB024','{}',97),
('TT010.CB025','Chi bộ Văn phòng Công ty','chi_bo','A','TT010','79.CS030.TT010.CB025','{}',98),
('TT010.CB026','Chi bộ Văn phòng CTy TNHH MTV Bò sữa Việt Nam','chi_bo','A','TT010','79.CS030.TT010.CB026','{}',99),
('TT011.CB001','Chi bộ Hành chính','chi_bo','A','TT011','79.CS030.TT011.CB001','{}',101),
('TT011.CB002','Chi bộ Hậu cần','chi_bo','A','TT011','79.CS030.TT011.CB002','{}',102),
('TT011.CB003','Chi bộ Ngoại trú','chi_bo','A','TT011','79.CS030.TT011.CB003','{}',103),
('TT011.CB004','Chi bộ Nội trú','chi_bo','A','TT011','79.CS030.TT011.CB004','{}',104),
('CA.CB1','Chi bộ Cảnh sát khu vực','chi_bo','A','CA',null,'{}',106),
('CA.CB2','Chi bộ Tổng hợp - An Ninh','chi_bo','A','CA',null,'{}',107),
('CA.CB3','Chi bộ Cảnh sát Phòng chống tội phạm - Cảnh sát Trật tự','chi_bo','A','CA',null,'{}',108)
on conflict (id) do update set ten=excluded.ten, nhom=excluded.nhom, bieu=excluded.bieu, cap_tren=excluded.cap_tren, ma_dang=excluded.ma_dang, linh_vuc=excluded.linh_vuc, stt=excluded.stt;

-- Nop bao cao cong khai: don vi KHONG can tai khoan.
-- Vao trang chung -> chon loai hinh -> chon don vi -> nhap bieu -> nhap thong tin nguoi nop -> nop.
-- Chi UBKT dang nhap (xem, tham dinh, tong hop).

alter table public.tdk_reports add column if not exists nguoi_nop text;
alter table public.tdk_reports add column if not exists chuc_vu_nguoi_nop text;
alter table public.tdk_reports add column if not exists dien_thoai_nguoi_nop text;

-- Cai dat chung (ma nop chung neu UBKT muon dung; de trong = khong can ma)
create table if not exists public.tdk_settings (
  key text primary key,
  value text
);
alter table public.tdk_settings enable row level security;
drop policy if exists tdk_settings_ubkt on public.tdk_settings;
create policy tdk_settings_ubkt on public.tdk_settings for all to authenticated
  using ((select public.tdk_is_ubkt())) with check ((select public.tdk_is_ubkt()));
grant select, insert, update on public.tdk_settings to authenticated;
revoke all on public.tdk_settings from anon;
insert into public.tdk_settings(key, value) values ('ma_nop', null) on conflict (key) do nothing;

-- Nhat ky moi lan nop (de UBKT biet ai nop, nop lai may lan)
create table if not exists public.tdk_submissions (
  id bigint generated always as identity primary key,
  report_id uuid not null references public.tdk_reports(id) on delete cascade,
  nguoi_nop text not null,
  chuc_vu text,
  dien_thoai text,
  so_cuoc int not null default 0,
  ngay_nop timestamptz not null default now()
);
create index if not exists tdk_submissions_report_idx on public.tdk_submissions(report_id);
alter table public.tdk_submissions enable row level security;
drop policy if exists tdk_submissions_ubkt on public.tdk_submissions;
create policy tdk_submissions_ubkt on public.tdk_submissions for select to authenticated
  using ((select public.tdk_is_ubkt()));
grant select on public.tdk_submissions to authenticated;
revoke all on public.tdk_submissions from anon;

-- Du lieu danh muc cho trang nop cong khai (khong co du lieu bao cao)
drop policy if exists tdk_units_anon on public.tdk_units;
create policy tdk_units_anon on public.tdk_units for select to anon using (bieu <> 'X');
drop policy if exists tdk_catalog_anon on public.tdk_catalog;
create policy tdk_catalog_anon on public.tdk_catalog for select to anon using (true);
drop policy if exists tdk_periods_anon on public.tdk_periods;
create policy tdk_periods_anon on public.tdk_periods for select to anon using (mo);
grant select on public.tdk_units, public.tdk_catalog, public.tdk_periods to anon;

create or replace function tdk_private.nop_cong_khai(p jsonb)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_period text := p->>'period_id';
  v_unit text := p->>'unit_id';
  h jsonb := coalesce(p->'bao_cao', '{}'::jsonb);
  n jsonb := coalesce(p->'nguoi_nop', '{}'::jsonb);
  u record;
  per record;
  rid uuid;
  activity record;
  documents jsonb := coalesce(nullif(h->'van_ban_kh', 'null'::jsonb), '[]'::jsonb);
  clean_documents jsonb := '[]'::jsonb;
  doc jsonb;
  doc_type text;
  doc_number text;
  doc_summary text;
  doc_date text;
  report_numbers text[];
  activity_numbers text[];
  ma text;
  so int;
  chu_the_hop_le text[];
begin
  select * into per from public.tdk_periods where id = v_period;
  if not found or not per.mo then raise exception 'Kỳ báo cáo không mở.'; end if;
  select * into u from public.tdk_units where id = v_unit;
  if not found or u.bieu = 'X' then raise exception 'Không tìm thấy đơn vị.'; end if;

  select value into ma from public.tdk_settings where key = 'ma_nop';
  if coalesce(trim(ma), '') <> '' and coalesce(trim(p->>'ma_nop'), '') <> trim(ma) then
    raise exception 'Mã nộp không đúng.';
  end if;

  if length(coalesce(trim(n->>'ho_ten'), '')) < 2 then raise exception 'Chưa nhập họ tên người nộp.'; end if;
  if length(coalesce(trim(n->>'chuc_vu'), '')) < 2 then raise exception 'Chưa nhập chức vụ người nộp.'; end if;

  so := coalesce(jsonb_array_length(p->'cuoc'), 0);
  if so > 100 then raise exception 'Quá nhiều cuộc trong một báo cáo.'; end if;

  chu_the_hop_le := case u.bieu
    when 'A' then array['cap_uy'] when 'B' then array['cap_uy','ubkt'] when 'C' then array['tham_muu']
    when 'D' then array['hdnd'] when 'E' then array['mttq'] end;
  if jsonb_typeof(documents) <> 'array' or jsonb_array_length(documents) > 20 then
    raise exception 'Danh sách văn bản không hợp lệ hoặc vượt quá 20 dòng.';
  end if;
  for doc in select value from jsonb_array_elements(documents) loop
    if jsonb_typeof(doc) <> 'object' then raise exception 'Dòng văn bản không hợp lệ.'; end if;
    doc_type := nullif(btrim(doc->>'loai'), '');
    doc_number := left(nullif(btrim(doc->>'so'), ''), 100);
    doc_summary := left(nullif(btrim(doc->>'trich_yeu'), ''), 500);
    doc_date := doc->>'ngay';
    if doc_type is null and doc_number is null and doc_summary is null and doc_date is null then continue; end if;
    if doc_type is not null and doc_type not in ('chuong_trinh','ke_hoach') then
      raise exception 'Loại văn bản không hợp lệ.';
    end if;
    if doc_date is not null and (doc_date !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or not pg_input_is_valid(doc_date, 'date')) then
      raise exception 'Ngày ban hành văn bản không hợp lệ.';
    end if;
    clean_documents := clean_documents || jsonb_build_array(jsonb_build_object(
      'loai', coalesce(doc_type, 'ke_hoach'), 'so', doc_number, 'ngay', doc_date, 'trich_yeu', doc_summary));
  end loop;

  report_numbers := case u.bieu
    when 'A' then array['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien','so_to_cao','so_ky_luat']
    when 'B' then array['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien','so_to_cao','so_ky_luat']
    else array[]::text[]
  end;
  if exists (select 1 from unnest(report_numbers) as key(field) where h->>key.field is null) then
    raise exception 'Chưa nhập đủ số liệu.';
  end if;
  if exists (
    select 1 from unnest(array['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien','so_to_cao','so_ky_luat']) as v(field)
    where (h->>v.field)::int < 0
  ) then raise exception 'Số liệu không được âm.'; end if;

  for activity in select * from jsonb_populate_recordset(null::public.tdk_activities, coalesce(p->'cuoc','[]'::jsonb)) loop
    if activity.chu_the is null or not (activity.chu_the = any(chu_the_hop_le))
       or coalesce(activity.loai_hd, '') not in ('kiem_tra','giam_sat')
       or (activity.chu_the = 'ubkt' and not coalesce((h->>'co_ubkt')::boolean, false))
       or (activity.chu_the in ('hdnd','mttq') and activity.loai_hd <> 'giam_sat') then
      raise exception 'Cuộc không đúng biểu của đơn vị.';
    end if;
    if activity.chu_the = 'hdnd' and coalesce(activity.chu_the_cu_the, '') not in ('Thường trực HĐND','Ban Kinh tế - Ngân sách','Ban Văn hóa - Xã hội') then
      raise exception 'Chủ thể giám sát của HĐND không hợp lệ.';
    end if;

    activity_numbers := case when activity.chu_the in ('hdnd','mttq')
      then array['so_kien_nghi','so_kn_da_th','so_tt_to_chuc_dang']
      else array['so_dv','so_cap_uy_vien','so_to_chuc','kq_tot','kq_han_che'] ||
        case when activity.loai_hd = 'giam_sat' then array['so_dau_hieu','so_chuyen_kt']
             when coalesce(activity.kq_vi_pham, 0) > 0 then array['kq_vi_pham','so_xem_xet_kl']
             else array['kq_vi_pham'] end
    end;
    if exists (select 1 from unnest(activity_numbers) as key(field) where to_jsonb(activity)->>key.field is null) then
      raise exception 'Chưa nhập đủ số liệu.';
    end if;
    if least(activity.so_dv,activity.so_cap_uy_vien,activity.so_to_chuc,activity.kq_tot,activity.kq_han_che,activity.kq_vi_pham,activity.so_xem_xet_kl,
        activity.so_dau_hieu,activity.so_chuyen_kt,activity.so_kien_nghi,activity.so_kn_da_th,activity.so_tt_to_chuc_dang) < 0 then
      raise exception 'Số liệu không được âm.';
    end if;
  end loop;

  -- Hai người cùng nộp cho một đơn vị, một kỳ: xếp hàng lần lượt, không chạy chồng.
  perform pg_advisory_xact_lock(hashtextextended(v_unit || '|' || v_period, 0));
  select id into rid from public.tdk_reports where unit_id = v_unit and period_id = v_period;
  if rid is not null then
    if exists (select 1 from public.tdk_reports where id = rid and trang_thai = 'dat') then
      raise exception 'Báo cáo đã được Ủy ban Kiểm tra xác nhận. Muốn sửa, liên hệ Ủy ban Kiểm tra.';
    end if;
    if exists (select 1 from public.tdk_submissions s where s.report_id = rid and s.ngay_nop > now() - interval '30 seconds') then
      raise exception 'Vừa nộp xong. Đợi một lát rồi nộp lại.';
    end if;
  end if;

  perform set_config('tdk.cho_nop', '1', true);
  insert into public.tdk_reports as r (unit_id, period_id, trang_thai,
      tong_dv, dv_chinh_thuc, dv_du_bi, dv_mien_sh, so_cap_uy_vien, co_chi_uy,
      van_ban_kh, co_ubkt, so_to_cao, so_ky_luat, ky_luat_chi_tiet,
      nguoi_lap, nguoi_nop, chuc_vu_nguoi_nop, dien_thoai_nguoi_nop, ngay_nop)
  values (v_unit, v_period, 'da_nop',
      (h->>'tong_dv')::int, (h->>'dv_chinh_thuc')::int, (h->>'dv_du_bi')::int, (h->>'dv_mien_sh')::int,
      (h->>'so_cap_uy_vien')::int, (h->>'co_chi_uy')::boolean,
      case when u.bieu in ('A','B','C') then clean_documents else '[]'::jsonb end,
      coalesce((h->>'co_ubkt')::boolean, false), coalesce((h->>'so_to_cao')::int, 0), coalesce((h->>'so_ky_luat')::int, 0),
      left(h->>'ky_luat_chi_tiet', 500),
      left(trim(n->>'chuc_vu'), 200), left(trim(n->>'ho_ten'), 200), left(trim(n->>'chuc_vu'), 200), left(n->>'dien_thoai', 30), now())
  on conflict (unit_id, period_id) do update set
      trang_thai = 'da_nop',
      tong_dv = excluded.tong_dv, dv_chinh_thuc = excluded.dv_chinh_thuc, dv_du_bi = excluded.dv_du_bi,
      dv_mien_sh = excluded.dv_mien_sh, so_cap_uy_vien = excluded.so_cap_uy_vien, co_chi_uy = excluded.co_chi_uy,
      van_ban_kh = excluded.van_ban_kh,
      co_ubkt = excluded.co_ubkt, so_to_cao = excluded.so_to_cao, so_ky_luat = excluded.so_ky_luat,
      ky_luat_chi_tiet = excluded.ky_luat_chi_tiet, nguoi_lap = excluded.nguoi_lap, nguoi_nop = excluded.nguoi_nop,
      chuc_vu_nguoi_nop = excluded.chuc_vu_nguoi_nop, dien_thoai_nguoi_nop = excluded.dien_thoai_nguoi_nop,
      ngay_nop = now(), nhan_dinh = null, nguoi_duyet = null, ngay_duyet = null
  returning r.id into rid;
  perform set_config('tdk.cho_nop', '0', true);

  delete from public.tdk_activities where report_id = rid;
  insert into public.tdk_activities (report_id, chu_the, loai_hd, hinh_thuc, vai_tro, chu_the_cu_the, so_vb, ngay_vb,
      van_ban_giao, noi_dung_ma, noi_dung_mo_ta, doi_tuong_loai, doi_tuong_mo_ta, so_dv, so_cap_uy_vien, so_to_chuc,
      tu_ngay, den_ngay, kq_tot, kq_han_che, kq_vi_pham, so_xem_xet_kl, qd_ten, qd_so, qd_ngay_ky, tb_ten, tb_so, tb_ngay, so_dau_hieu, so_chuyen_kt,
      so_kien_nghi, so_kn_da_th, so_tt_to_chuc_dang, stt)
  select rid, a.chu_the, a.loai_hd, a.hinh_thuc, a.vai_tro, left(a.chu_the_cu_the, 200), left(a.so_vb, 100), a.ngay_vb,
      left(a.van_ban_giao, 200), (select c.ma from public.tdk_catalog c where c.ma = a.noi_dung_ma), left(a.noi_dung_mo_ta, 1000),
      a.doi_tuong_loai, left(a.doi_tuong_mo_ta, 300), coalesce(a.so_dv, 0), coalesce(a.so_cap_uy_vien, 0), coalesce(a.so_to_chuc, 0),
      a.tu_ngay, a.den_ngay, coalesce(a.kq_tot, 0), coalesce(a.kq_han_che, 0), coalesce(a.kq_vi_pham, 0), coalesce(a.so_xem_xet_kl, 0),
      case when scope.allowed then left(a.qd_ten, 500) end,
      case when scope.allowed then left(a.qd_so, 100) end,
      case when scope.allowed then a.qd_ngay_ky end,
      case when scope.allowed then left(a.tb_ten, 500) end,
      left(a.tb_so, 100), a.tb_ngay, coalesce(a.so_dau_hieu, 0), coalesce(a.so_chuyen_kt, 0),
      coalesce(a.so_kien_nghi, 0), coalesce(a.so_kn_da_th, 0), coalesce(a.so_tt_to_chuc_dang, 0), a.ordinality::int
  from jsonb_populate_recordset(null::public.tdk_activities, coalesce(p->'cuoc', '[]'::jsonb)) with ordinality as a
  cross join lateral (select u.bieu in ('A','B','C') and (a.loai_hd = 'kiem_tra' or a.hinh_thuc = 'chuyen_de')
    and (a.chu_the <> 'tham_muu' or a.vai_tro = 'chu_tri') as allowed) scope;

  insert into public.tdk_submissions(report_id, nguoi_nop, chuc_vu, dien_thoai, so_cuoc)
  values (rid, left(trim(n->>'ho_ten'), 200), left(trim(n->>'chuc_vu'), 200), left(n->>'dien_thoai', 30), so);

  perform tdk_private.tham_dinh(rid);
  return 'ok';
end $$;

revoke execute on function tdk_private.nop_cong_khai(jsonb) from public;
grant execute on function tdk_private.nop_cong_khai(jsonb) to anon, authenticated;

create or replace function public.tdk_nop_cong_khai(p jsonb)
returns text
language plpgsql security invoker set search_path = '' as $$
begin
  return tdk_private.nop_cong_khai(p);
end $$;
revoke execute on function public.tdk_nop_cong_khai(jsonb) from public;
grant execute on function public.tdk_nop_cong_khai(jsonb) to anon, authenticated;

-- tdk_private.tham_dinh chi can cho UBKT va ham nop cong khai; khong cho anon goi truc tiep
revoke execute on function tdk_private.tham_dinh(uuid) from anon;

-- Bang tong hop de UBKT ra van ban nhac nho chung: moi quy tac, bao nhieu don vi, la nhung don vi nao
create or replace view public.tdk_tong_hop_nhac_nho with (security_invoker = true) as
select p.period_id, f.rule_ma, x.mo_ta, x.muc, x.can_cu,
       count(distinct p.unit_id) as so_don_vi,
       string_agg(distinct u.ten || coalesce(' – ' || pu.ten, ''), '; ') as don_vi
from public.tdk_findings f
join public.tdk_reports p on p.id = f.report_id
join public.tdk_units u on u.id = p.unit_id
left join public.tdk_units pu on pu.id = u.cap_tren
join public.tdk_rules x on x.ma = f.rule_ma
group by p.period_id, f.rule_ma, x.mo_ta, x.muc, x.can_cu;
grant select on public.tdk_tong_hop_nhac_nho to authenticated;
revoke all on public.tdk_tong_hop_nhac_nho from anon;
