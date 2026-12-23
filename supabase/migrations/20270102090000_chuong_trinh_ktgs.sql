-- Chương trình kiểm tra, giám sát năm của Ban Thường vụ Đảng ủy và Ủy ban Kiểm tra Đảng ủy.
-- Văn phòng Đảng ủy (và quản trị) sửa phần của Ban Thường vụ; Ủy ban Kiểm tra (và quản trị) sửa phần của Ủy ban Kiểm tra.
create table if not exists private.ctkg_cuoc (
  id uuid primary key default gen_random_uuid(),
  nam int not null default 2027 check (nam between 2025 and 2100),
  chu_the text not null check (chu_the in ('ban_thuong_vu','uy_ban_kiem_tra')),
  loai text not null check (loai in ('kiem_tra','giam_sat','kiem_soat_tai_san','thuong_xuyen')),
  ten text not null check (char_length(btrim(ten)) between 3 and 300),
  noi_dung text check (char_length(noi_dung) <= 3000),
  tu_thang int check (tu_thang between 1 and 12),
  den_thang int check (den_thang between 1 and 12),
  den_du_kien boolean not null default false,
  chi_dao text check (char_length(chi_dao) <= 200),
  tham_muu text check (char_length(tham_muu) <= 200),
  doi_tuong text[] not null default '{}',
  so_chua_ro int not null default 0 check (so_chua_ro between 0 and 60),
  can_bo_sung text check (char_length(can_bo_sung) <= 1000),
  thu_tu int not null default 0,
  tao_luc timestamptz not null default now(),
  sua_luc timestamptz not null default now(),
  nguoi_sua uuid default auth.uid(),
  check ((loai = 'thuong_xuyen' and tu_thang is null and den_thang is null)
      or (loai <> 'thuong_xuyen' and tu_thang is not null and den_thang is not null and den_thang >= tu_thang))
);
create index if not exists ctkg_cuoc_nam on private.ctkg_cuoc(nam);
create table if not exists private.ctkg_lich_su (
  id bigint generated always as identity primary key,
  luc timestamptz not null default now(),
  tac_gia uuid default auth.uid(),
  cuoc uuid not null,
  hanh_dong text not null check (hanh_dong in ('them','sua','xoa')),
  truoc jsonb, sau jsonb
);
alter table private.ctkg_cuoc enable row level security;
alter table private.ctkg_lich_su enable row level security;
revoke all on private.ctkg_cuoc, private.ctkg_lich_su from public, anon, authenticated;

-- Vai trò của người đang đăng nhập (đã duyệt, đang hoạt động).
create or replace function private.ctkg_vai_tro() returns text
language sql stable security definer set search_path = '' as $$
  select p.role from public.user_profiles p
  where p.id = (select auth.uid()) and p.approval_status = 'approved' and p.is_active is true
    and p.role in ('admin','vpdu','ubkt')
$$;
create or replace function private.ctkg_duoc_sua(chu text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.ctkg_vai_tro() = 'admin'
    or (chu = 'ban_thuong_vu' and private.ctkg_vai_tro() = 'vpdu')
    or (chu = 'uy_ban_kiem_tra' and private.ctkg_vai_tro() = 'ubkt'), false)
$$;

create or replace function private.ctkg_xem(p jsonb) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare n int := coalesce((p->>'nam')::int, 2027);
begin
  if private.ctkg_vai_tro() is null then raise insufficient_privilege; end if;
  return jsonb_build_object(
    'nam', n,
    'quyen', jsonb_build_object('ban_thuong_vu', private.ctkg_duoc_sua('ban_thuong_vu'), 'uy_ban_kiem_tra', private.ctkg_duoc_sua('uy_ban_kiem_tra')),
    'cuoc', coalesce((select jsonb_agg(to_jsonb(c) - 'nguoi_sua' order by c.thu_tu, c.tao_luc) from private.ctkg_cuoc c where c.nam = n), '[]'),
    'han', (select jsonb_object_agg(h.bieu, h.han) from tdk_private.kh_han h where h.nam = n),
    'don_vi', coalesce((select jsonb_agg(jsonb_build_object(
        'id', u.id, 'ten', u.ten, 'loai', u.bieu, 'stt', u.stt,
        'chi_bo', coalesce((select jsonb_agg(s.ten order by s.stt) from public.tdk_units s where s.cap_tren = u.id and s.hieu_luc), '[]'),
        'ke_hoach', (select k.trang_thai from tdk_private.kh_nam k where k.don_vi = u.id and k.nam = n),
        'dieu_kien', (select tdk_private.kh_danh_gia(k) from tdk_private.kh_nam k where k.don_vi = u.id and k.nam = n),
        'ho_so', (select count(*) from tdk_private.muc_dia_ban m where m.don_vi = u.id)
      ) order by u.stt) from public.tdk_units u where u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B')), '[]')
  );
end $$;

create or replace function private.ctkg_luu(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  cu private.ctkg_cuoc; moi private.ctkg_cuoc;
  chu text := p->>'chu_the'; loai text := p->>'loai';
  dt text[] := coalesce((select array_agg(distinct x) from jsonb_array_elements_text(coalesce(p->'doi_tuong','[]')) x), '{}');
  sai int;
begin
  if p ? 'id' and nullif(p->>'id','') is not null then
    select * into cu from private.ctkg_cuoc where id = (p->>'id')::uuid for update;
    if not found then return jsonb_build_object('loi','Không tìm thấy cuộc này, có thể đã bị xóa.'); end if;
    if not private.ctkg_duoc_sua(cu.chu_the) then raise insufficient_privilege; end if;
  end if;
  if not private.ctkg_duoc_sua(chu) then raise insufficient_privilege; end if;
  select count(*) into sai from unnest(dt) x
    where not exists (select 1 from public.tdk_units u where u.id = x and u.hieu_luc and u.cap_tren is null and u.bieu in ('A','B'));
  if sai > 0 then return jsonb_build_object('loi','Có đối tượng không thuộc danh sách tổ chức đảng trực thuộc.'); end if;
  if loai = 'thuong_xuyen' then dt := '{}'; end if;
  if cu.id is null then
    insert into private.ctkg_cuoc(nam, chu_the, loai, ten, noi_dung, tu_thang, den_thang, den_du_kien, chi_dao, tham_muu, doi_tuong, so_chua_ro, can_bo_sung, thu_tu)
    values (coalesce((p->>'nam')::int, 2027), chu, loai, btrim(p->>'ten'), nullif(btrim(p->>'noi_dung'),''),
      case when loai <> 'thuong_xuyen' then (p->>'tu_thang')::int end, case when loai <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      coalesce((p->>'den_du_kien')::boolean, false), nullif(btrim(p->>'chi_dao'),''), nullif(btrim(p->>'tham_muu'),''), dt,
      coalesce((p->>'so_chua_ro')::int, 0), nullif(btrim(p->>'can_bo_sung'),''),
      coalesce((select max(thu_tu) + 10 from private.ctkg_cuoc), 10))
    returning * into moi;
    insert into private.ctkg_lich_su(cuoc, hanh_dong, sau) values (moi.id, 'them', to_jsonb(moi));
  else
    update private.ctkg_cuoc set chu_the = chu, loai = p->>'loai', ten = btrim(p->>'ten'), noi_dung = nullif(btrim(p->>'noi_dung'),''),
      tu_thang = case when p->>'loai' <> 'thuong_xuyen' then (p->>'tu_thang')::int end,
      den_thang = case when p->>'loai' <> 'thuong_xuyen' then (p->>'den_thang')::int end,
      den_du_kien = coalesce((p->>'den_du_kien')::boolean, false), chi_dao = nullif(btrim(p->>'chi_dao'),''),
      tham_muu = nullif(btrim(p->>'tham_muu'),''), doi_tuong = dt, so_chua_ro = coalesce((p->>'so_chua_ro')::int, 0),
      can_bo_sung = nullif(btrim(p->>'can_bo_sung'),''), sua_luc = now(), nguoi_sua = auth.uid()
    where id = cu.id returning * into moi;
    insert into private.ctkg_lich_su(cuoc, hanh_dong, truoc, sau) values (moi.id, 'sua', to_jsonb(cu), to_jsonb(moi));
  end if;
  return jsonb_build_object('id', moi.id);
exception
  when insufficient_privilege then raise;
  when check_violation or invalid_text_representation or not_null_violation or numeric_value_out_of_range then
    return jsonb_build_object('loi','Thông tin chưa hợp lệ: kiểm tra tên cuộc và tháng thực hiện (tháng kết thúc không trước tháng bắt đầu).');
end $$;

create or replace function private.ctkg_xoa(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare cu private.ctkg_cuoc;
begin
  select * into cu from private.ctkg_cuoc where id = (p->>'id')::uuid for update;
  if not found then return jsonb_build_object('loi','Không tìm thấy cuộc này, có thể đã bị xóa.'); end if;
  if not private.ctkg_duoc_sua(cu.chu_the) then raise insufficient_privilege; end if;
  delete from private.ctkg_cuoc where id = cu.id;
  insert into private.ctkg_lich_su(cuoc, hanh_dong, truoc) values (cu.id, 'xoa', to_jsonb(cu));
  return jsonb_build_object('id', cu.id);
end $$;

create or replace function public.ctkg_xem(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.ctkg_xem(p) $$;
create or replace function public.ctkg_luu(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.ctkg_luu(p) $$;
create or replace function public.ctkg_xoa(p jsonb) returns jsonb language sql security invoker set search_path = '' as $$ select private.ctkg_xoa(p) $$;
revoke all on function private.ctkg_vai_tro(), private.ctkg_duoc_sua(text), private.ctkg_xem(jsonb), private.ctkg_luu(jsonb), private.ctkg_xoa(jsonb),
  public.ctkg_xem(jsonb), public.ctkg_luu(jsonb), public.ctkg_xoa(jsonb) from public, anon, authenticated;
grant execute on function private.ctkg_xem(jsonb), private.ctkg_luu(jsonb), private.ctkg_xoa(jsonb),
  public.ctkg_xem(jsonb), public.ctkg_luu(jsonb), public.ctkg_xoa(jsonb) to authenticated;

-- Nạp lịch theo 02 dự thảo chương trình năm 2027 (chỉ khi bảng còn trống).
do $seed$
begin
  if exists (select 1 from private.ctkg_cuoc) then return; end if;
insert into private.ctkg_cuoc(chu_the,loai,ten,noi_dung,tu_thang,den_thang,den_du_kien,chi_dao,tham_muu,doi_tuong,so_chua_ro,can_bo_sung,thu_tu) values
('ban_thuong_vu','kiem_tra','Chỉnh trang, phát triển đô thị giai đoạn 2025–2030','Kiểm tra việc lãnh đạo, chỉ đạo thực hiện Chương trình hành động số 08-CTrHD/ĐU ngày 16/9/2025 của Đảng ủy phường về chỉnh trang, phát triển đô thị trên địa bàn phường Tân Mỹ giai đoạn 2025–2030.',3,4,true,'Đoàn của Ban Thường vụ',null,array['CB009']::text[],0,'Chưa ghi thành viên đoàn và tháng hoàn thành',10),
('ban_thuong_vu','kiem_tra','Phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số','Kiểm tra việc lãnh đạo, chỉ đạo và tổ chức thực hiện Chỉ thị số 10-CT/TU ngày 10/4/2026 của Ban Thường vụ Thành ủy về phát triển khoa học, công nghệ, đổi mới sáng tạo và chuyển đổi số trên địa bàn Thành phố Hồ Chí Minh.',4,5,true,'Đoàn của Ban Thường vụ',null,array['CB008B']::text[],0,'Chưa ghi thành viên đoàn',20),
('ban_thuong_vu','kiem_tra','Vận động Nhân dân nâng cấp, mở rộng hẻm giai đoạn 2025–2030','Kiểm tra việc lãnh đạo, chỉ đạo và tổ chức thực hiện Nghị quyết số 10-NQ/ĐU ngày 24/12/2025 của Ban Thường vụ Đảng ủy phường về lãnh đạo vận động Nhân dân tham gia nâng cấp, mở rộng hẻm giai đoạn 2025–2030.',5,6,true,'Đoàn của Ban Thường vụ',null,array['CB005']::text[],1,'Ghi 07 thành viên nhưng liệt kê 05; chưa ghi tên khu phố',30),
('ban_thuong_vu','kiem_tra','Quán triệt Chỉ thị số 50-CT/TW và công tác tạo nguồn kết nạp đảng viên','Kiểm tra việc lãnh đạo, chỉ đạo quán triệt, triển khai thực hiện Chỉ thị số 50-CT/TW và công tác tạo nguồn kết nạp đảng viên.',6,7,true,'Đoàn của Ban Thường vụ',null,array[]::text[],3,'Ghi 05 thành viên nhưng liệt kê 07; chưa ghi tên 03 khu phố',40),
('ban_thuong_vu','giam_sat','Nghị quyết số 80-NQ/TW về phát triển văn hóa Việt Nam','Giám sát việc lãnh đạo, chỉ đạo thực hiện Nghị quyết số 80-NQ/TW ngày 22/01/2024 của Bộ Chính trị về phát triển văn hóa Việt Nam.',7,8,true,'Đoàn của Ban Thường vụ',null,array['CB008B','CB012']::text[],0,'Chưa ghi thành viên đoàn và tháng hoàn thành',50),
('ban_thuong_vu','giam_sat','Chỉ thị số 14-CT/TU về quản lý, sử dụng hiệu quả quỹ nhà, đất công','Giám sát việc lãnh đạo, chỉ đạo thực hiện Chỉ thị số 14-CT/TU ngày 28/05/2026 của Ban Thường vụ Thành ủy về tăng cường công tác lãnh đạo, chỉ đạo quản lý và sử dụng hiệu quả quỹ nhà, đất công trên địa bàn Thành phố Hồ Chí Minh.',8,9,true,'Đoàn của Ban Thường vụ',null,array['CB009']::text[],0,'Chưa ghi thành viên đoàn và tháng hoàn thành',60),
('ban_thuong_vu','giam_sat','Nghị quyết số 71-NQ/TW về đột phá phát triển giáo dục và đào tạo','Giám sát việc lãnh đạo, chỉ đạo thực hiện Nghị quyết số 71-NQ/TW về đột phá phát triển giáo dục và đào tạo.',8,9,true,'Đoàn của Ban Thường vụ',null,array['TT008','TT006','TT002']::text[],0,'Chưa ghi thành viên đoàn',70),
('ban_thuong_vu','giam_sat','Nghị quyết số 72-NQ/TW về bảo vệ, nâng cao sức khỏe nhân dân','Giám sát việc lãnh đạo, chỉ đạo thực hiện Nghị quyết số 72-NQ/TW về một số giải pháp đột phá, tăng cường bảo vệ và nâng cao sức khỏe nhân dân.',9,10,true,'Đoàn của Ban Thường vụ',null,array['CB011']::text[],1,'Chưa ghi tên khu phố và thành viên đoàn',80),
('ban_thuong_vu','giam_sat','Chỉ thị số 07-CT/TW về học tập, thực hành tư tưởng, đạo đức Hồ Chí Minh','Giám sát việc lãnh đạo, chỉ đạo thực hiện Chỉ thị số 07-CT/TW (dự thảo của Ban Thường vụ ghi ngày 19/10/2026) về đẩy mạnh học tập, thực hành tư tưởng, đạo đức, phương pháp, phong cách Hồ Chí Minh trong giai đoạn phát triển mới.',10,11,true,'Đoàn của Ban Thường vụ',null,array[]::text[],2,'Dòng đối tượng đầu chưa ghi tên chi bộ; ngày ban hành Chỉ thị số 07-CT/TW khác với dự thảo của Ủy ban Kiểm tra (13/07/2026)',90),
('uy_ban_kiem_tra','kiem_tra','Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát','Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát đối với tổ chức cơ sở đảng và các cơ quan tham mưu, giúp việc cấp ủy.',1,2,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Ủy viên Ủy ban Kiểm tra',array['TT010','CA','TT009','TT008','TT006','TT005','TT001','TT002','TT004','TT007','TT003','CB001','CB002']::text[],0,'Rà lại tên gọi hiện hành của Công ty Dịch vụ Công ích Quận 7',100),
('uy_ban_kiem_tra','kiem_tra','Kiểm tra tài chính cơ quan tài chính cấp ủy cùng cấp','Kiểm tra tài chính của cơ quan tài chính cấp ủy cùng cấp (Văn phòng Đảng ủy phường).',1,1,false,'Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['CB002']::text[],0,null,110),
('uy_ban_kiem_tra','kiem_tra','Kiểm tra tài chính cấp ủy cấp dưới','Kiểm tra tài chính cấp ủy cấp dưới tại 04 tổ chức đảng.',2,2,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['TT003','TT001','QS']::text[],1,'Chưa ghi tên chi bộ khu phố',120),
('uy_ban_kiem_tra','kiem_soat_tai_san','Kiểm soát tài sản, thu nhập năm 2026 (Kế hoạch số 123-KH/ĐU)','Kiểm soát tài sản, thu nhập của người có nghĩa vụ kê khai thuộc diện Ban Thường vụ Đảng ủy quản lý và trong các cơ quan Đảng của phường theo Kế hoạch số 123-KH/ĐU ngày 10/11/2026.',3,3,false,'Ủy ban Kiểm tra','Ủy ban Kiểm tra',array[]::text[],0,null,130),
('uy_ban_kiem_tra','kiem_tra','Kiểm tra việc thi hành kỷ luật trong Đảng','Kiểm tra việc thi hành kỷ luật trong Đảng đối với Đảng ủy và Ủy ban Kiểm tra Đảng ủy Công an phường.',4,4,false,'Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['CA']::text[],0,null,140),
('uy_ban_kiem_tra','giam_sat','Chỉ thị số 15-CT/TU về an ninh, an toàn thực phẩm','Giám sát việc lãnh đạo, chỉ đạo của cấp ủy trong quán triệt, triển khai thực hiện Chỉ thị số 15-CT/TU ngày 03/06/2026 của Ban Thường vụ Thành ủy về bảo đảm an ninh, an toàn thực phẩm.',4,4,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['CB008B','CB011']::text[],0,null,150),
('uy_ban_kiem_tra','giam_sat','Chỉ thị số 09-CT/TW về thực hiện dân chủ cơ sở','Giám sát việc lãnh đạo, chỉ đạo triển khai thực hiện Chỉ thị số 09-CT/TW ngày 20/07/2026 của Bộ Chính trị về tăng cường sự lãnh đạo của Đảng đối với thực hiện dân chủ cơ sở trong giai đoạn mới.',5,5,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['TT007','CB005','CB010']::text[],1,'Chưa ghi tên khu phố',160),
('uy_ban_kiem_tra','giam_sat','Kê khai, công khai tài sản, thu nhập năm 2026','Giám sát việc lãnh đạo, chỉ đạo và tổ chức thực hiện công tác kê khai, công khai tài sản, thu nhập năm 2026.',6,6,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['TT008','CB013','CB040']::text[],0,null,170),
('uy_ban_kiem_tra','giam_sat','Kế hoạch số 95-KH/ĐU về quản lý trật tự đô thị','Giám sát việc lãnh đạo, chỉ đạo tổ chức thực hiện Kế hoạch số 95-KH/ĐU ngày 28/07/2026 thực hiện Chỉ thị số 09-CT/TU ngày 04/03/2026 về tăng cường sự lãnh đạo của Đảng đối với công tác quản lý trật tự đô thị.',7,7,false,'Phó Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['CB009','CB016','CB032']::text[],0,null,180),
('uy_ban_kiem_tra','giam_sat','Tạo nguồn, kết nạp đảng viên (Chỉ thị số 50-CT/TW, Kế hoạch số 114-KH/ĐU)','Giám sát việc lãnh đạo, chỉ đạo quán triệt, triển khai thực hiện Chỉ thị số 50-CT/TW; Kế hoạch số 114-KH/ĐU ngày 24/09/2026 thực hiện Chỉ thị số 24-CT/ĐU ngày 14/09/2026 về nâng cao chất lượng công tác tạo nguồn, kết nạp đảng viên.',8,8,false,'Chủ nhiệm Ủy ban Kiểm tra','Chuyên viên Ủy ban Kiểm tra',array['TT002','CB014','CB015','CB017','CB019']::text[],0,null,190),
('uy_ban_kiem_tra','thuong_xuyen','Kiểm tra khi có dấu hiệu vi phạm',null,null,null,false,'Ủy ban Kiểm tra',null,'{}'::text[],0,null,1000),
('uy_ban_kiem_tra','thuong_xuyen','Giám sát thường xuyên',null,null,null,false,'Ủy ban Kiểm tra',null,'{}'::text[],0,null,1010),
('uy_ban_kiem_tra','thuong_xuyen','Xem xét, thi hành kỷ luật; giải quyết tố cáo, khiếu nại kỷ luật đảng',null,null,null,false,'Ủy ban Kiểm tra',null,'{}'::text[],0,null,1020),
('uy_ban_kiem_tra','thuong_xuyen','Giao ban công tác kiểm tra, giám sát hằng quý',null,null,null,false,'Ủy ban Kiểm tra',null,'{}'::text[],0,null,1030);
end $seed$;
