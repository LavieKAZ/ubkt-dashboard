-- Biểu B: nhiệm vụ của ủy ban kiểm tra theo Điều 32 Điều lệ Đảng.
begin;

alter table public.tdk_reports
  add column if not exists ubkt_xem_xet_kl int,
  add column if not exists ubkt_kl_quyet_dinh int,
  add column if not exists ubkt_kl_de_nghi int,
  add column if not exists ubkt_to_cao int,
  add column if not exists ubkt_khieu_nai int;

update public.tdk_catalog
set dung_cho = array_remove(dung_cho, 'ubkt')
where ma ~ '^(CB|DH|CU)' and 'ubkt' = any(dung_cho);

insert into public.tdk_catalog(ma, ten, loai_hd, hinh_thuc, dung_cho, thuoc_ubkt, stt) values
  ('UBK11', 'Vi phạm tiêu chuẩn đảng viên', 'kiem_tra', 'dau_hieu', '{ubkt}', true, 43),
  ('UBK12', 'Vi phạm tiêu chuẩn cấp ủy viên', 'kiem_tra', 'dau_hieu', '{ubkt}', true, 44),
  ('UBK13', 'Vi phạm trong việc thực hiện nhiệm vụ đảng viên', 'kiem_tra', 'dau_hieu', '{ubkt}', true, 45),
  ('UBK21', 'Vi phạm trong việc chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng, các nguyên tắc tổ chức của Đảng', 'kiem_tra', 'dau_hieu_tc', '{ubkt}', true, 46),
  ('UBG31', 'Việc thực hiện chủ trương, đường lối, chính sách của Đảng, nghị quyết của cấp ủy', 'giam_sat', null, '{ubkt}', true, 47),
  ('UBG32', 'Đạo đức, lối sống theo quy định của Ban Chấp hành Trung ương', 'giam_sat', null, '{ubkt}', true, 48)
on conflict (ma) do update set ten = excluded.ten, loai_hd = excluded.loai_hd,
  hinh_thuc = excluded.hinh_thuc, dung_cho = excluded.dung_cho, thuoc_ubkt = excluded.thuoc_ubkt, stt = excluded.stt;

insert into public.tdk_rules(ma, mo_ta, muc, ap_dung, can_cu) values
  ('R18', 'Nội dung không thuộc nhiệm vụ của ủy ban kiểm tra tại Điều 32 Điều lệ Đảng.', 'loi', 'B (phần B6)', 'Điều 32 Điều lệ Đảng')
on conflict (ma) do update set mo_ta = excluded.mo_ta, muc = excluded.muc,
  ap_dung = excluded.ap_dung, can_cu = excluded.can_cu;

update public.tdk_rules set can_cu_nguyen_van = $can_cu$Điều 30.
1. Kiểm tra là một trong những chức năng lãnh đạo của Đảng. Tổ chức đảng phải tiến hành công tác kiểm tra. Tổ chức đảng và đảng viên chịu sự kiểm tra của Đảng.
2. Các cấp ủy đảng lãnh đạo công tác kiểm tra và tổ chức thực hiện nhiệm vụ kiểm tra các tổ chức đảng và đảng viên chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng.$can_cu$
where ma = 'R02';

update public.tdk_rules set can_cu_nguyen_van = $can_cu$Điều 32. Ủy ban kiểm tra các cấp có nhiệm vụ:
1. Kiểm tra đảng viên, kể cả cấp ủy viên cùng cấp khi có dấu hiệu vi phạm tiêu chuẩn đảng viên, tiêu chuẩn cấp ủy viên và trong việc thực hiện nhiệm vụ đảng viên.
2. Kiểm tra tổ chức đảng cấp dưới khi có dấu hiệu vi phạm trong việc chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng, các nguyên tắc tổ chức của Đảng; kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật trong Đảng.
3. Giám sát cấp ủy viên cùng cấp, cán bộ diện cấp ủy cùng cấp quản lý và tổ chức đảng cấp dưới về việc thực hiện chủ trương, đường lối, chính sách của Đảng, nghị quyết của cấp ủy và đạo đức, lối sống theo quy định của Ban Chấp hành Trung ương.
4. Xem xét, kết luận những trường hợp vi phạm kỷ luật, quyết định hoặc đề nghị cấp ủy thi hành kỷ luật.
5. Giải quyết tố cáo đối với tổ chức đảng và đảng viên; giải quyết khiếu nại về kỷ luật Đảng.
6. Kiểm tra tài chính của cấp ủy cấp dưới và của cơ quan tài chính cấp ủy cùng cấp.$can_cu$
where ma = 'R18';

update public.tdk_rules set can_cu_nguyen_van = $can_cu$Điều 32. Ủy ban kiểm tra các cấp có nhiệm vụ:
1. Kiểm tra đảng viên, kể cả cấp ủy viên cùng cấp khi có dấu hiệu vi phạm tiêu chuẩn đảng viên, tiêu chuẩn cấp ủy viên và trong việc thực hiện nhiệm vụ đảng viên.
2. Kiểm tra tổ chức đảng cấp dưới khi có dấu hiệu vi phạm trong việc chấp hành Cương lĩnh chính trị, Điều lệ Đảng, nghị quyết, chỉ thị của Đảng, các nguyên tắc tổ chức của Đảng; kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát và thi hành kỷ luật trong Đảng.
3. Giám sát cấp ủy viên cùng cấp, cán bộ diện cấp ủy cùng cấp quản lý và tổ chức đảng cấp dưới về việc thực hiện chủ trương, đường lối, chính sách của Đảng, nghị quyết của cấp ủy và đạo đức, lối sống theo quy định của Ban Chấp hành Trung ương.
6. Kiểm tra tài chính của cấp ủy cấp dưới và của cơ quan tài chính cấp ủy cùng cấp.$can_cu$
where ma = 'R17';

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

    -- R18: nội dung B6 phải khớp danh mục và hình thức của UBKT.
    if u.bieu = 'B' and a.chu_the = 'ubkt' and not exists (
      select 1 from public.tdk_catalog c where c.ma = a.noi_dung_ma
        and 'ubkt' = any(c.dung_cho) and c.loai_hd = a.loai_hd
        and (c.hinh_thuc = a.hinh_thuc or (a.loai_hd = 'giam_sat' and c.hinh_thuc is null))
    ) then
      insert into public.tdk_findings(report_id, activity_id, rule_ma, muc, noi_dung)
      values (p_report, a.id, 'R18', 'loi', 'Nội dung không thuộc nhiệm vụ của ủy ban kiểm tra tại Điều 32 Điều lệ Đảng.');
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
  v_co_ubkt boolean;
  cuoc jsonb;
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

  -- Bieu B: bat buoc tra loi da co / chua co uy ban kiem tra (dang bo moi thanh lap co the chua co).
  v_co_ubkt := case when u.bieu = 'B' then (h->>'co_ubkt')::boolean else false end;
  if u.bieu = 'B' and v_co_ubkt is null then raise exception 'Chưa nhập đủ số liệu.'; end if;
  -- Chua co uy ban kiem tra: bo qua cac cuoc cua uy ban kiem tra con trong nhap.
  if jsonb_typeof(coalesce(p->'cuoc', '[]'::jsonb)) <> 'array' then raise exception 'Danh sách cuộc không hợp lệ.'; end if;
  select coalesce(jsonb_agg(e.value order by e.ordinality), '[]'::jsonb) into cuoc
    from jsonb_array_elements(coalesce(p->'cuoc', '[]'::jsonb)) with ordinality as e
    where v_co_ubkt or e.value->>'chu_the' is distinct from 'ubkt';
  so := jsonb_array_length(cuoc);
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
    when 'B' then array['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien','so_to_cao','so_ky_luat'] ||
      case when v_co_ubkt then array['ubkt_xem_xet_kl', 'ubkt_kl_quyet_dinh', 'ubkt_kl_de_nghi', 'ubkt_to_cao', 'ubkt_khieu_nai'] else array[]::text[] end
    else array[]::text[]
  end;
  if exists (select 1 from unnest(report_numbers) as key(field) where h->>key.field is null) then
    raise exception 'Chưa nhập đủ số liệu.';
  end if;
  if exists (
    select 1 from unnest(array['tong_dv','dv_chinh_thuc','dv_du_bi','dv_mien_sh','so_cap_uy_vien','so_to_cao','so_ky_luat'] || report_numbers) as v(field)
    where (h->>v.field)::int < 0
  ) then raise exception 'Số liệu không được âm.'; end if;

  for activity in select * from jsonb_populate_recordset(null::public.tdk_activities, cuoc) loop
    if activity.chu_the is null or not (activity.chu_the = any(chu_the_hop_le))
       or coalesce(activity.loai_hd, '') not in ('kiem_tra','giam_sat')
       or (activity.chu_the in ('hdnd','mttq') and activity.loai_hd <> 'giam_sat') then
      raise exception 'Cuộc không đúng biểu của đơn vị.';
    end if;
    if activity.chu_the = 'hdnd' and coalesce(activity.chu_the_cu_the, '') not in ('Thường trực HĐND','Ban Kinh tế - Ngân sách','Ban Văn hóa - Xã hội') then
      raise exception 'Chủ thể giám sát của HĐND không hợp lệ.';
    end if;

    if activity.chu_the = 'ubkt' then
      if (activity.loai_hd = 'kiem_tra' and coalesce(activity.hinh_thuc, '') not in ('dau_hieu','dau_hieu_tc','nhiem_vu_ktgs','tai_chinh'))
         or (activity.loai_hd = 'giam_sat' and coalesce(activity.hinh_thuc, '') not in ('chuyen_de','thuong_xuyen')) then
        raise exception 'Hình thức của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng.';
      end if;
      if (activity.loai_hd = 'kiem_tra' and activity.doi_tuong_loai is distinct from
            case when activity.hinh_thuc = 'dau_hieu' then 'dang_vien' else 'to_chuc_dang' end)
         or (activity.loai_hd = 'giam_sat' and (activity.doi_tuong_loai is null or activity.doi_tuong_loai is distinct from
            case activity.doi_tuong_mo_ta
              when 'Cấp ủy viên cùng cấp' then 'dang_vien'
              when 'Cán bộ diện cấp ủy cùng cấp quản lý' then 'dang_vien'
              when 'Tổ chức đảng cấp dưới' then 'to_chuc_dang'
            end)) then
        raise exception 'Đối tượng của ủy ban kiểm tra không đúng Điều 32 Điều lệ Đảng.';
      end if;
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
      ubkt_xem_xet_kl, ubkt_kl_quyet_dinh, ubkt_kl_de_nghi, ubkt_to_cao, ubkt_khieu_nai,
      nguoi_lap, nguoi_nop, chuc_vu_nguoi_nop, dien_thoai_nguoi_nop, ngay_nop)
  values (v_unit, v_period, 'da_nop',
      (h->>'tong_dv')::int, (h->>'dv_chinh_thuc')::int, (h->>'dv_du_bi')::int, (h->>'dv_mien_sh')::int,
      (h->>'so_cap_uy_vien')::int, (h->>'co_chi_uy')::boolean,
      case when u.bieu in ('A','B','C') then clean_documents else '[]'::jsonb end,
      v_co_ubkt, coalesce((h->>'so_to_cao')::int, 0), coalesce((h->>'so_ky_luat')::int, 0),
      left(h->>'ky_luat_chi_tiet', 500),
      case when v_co_ubkt then (h->>'ubkt_xem_xet_kl')::int end,
      case when v_co_ubkt then (h->>'ubkt_kl_quyet_dinh')::int end,
      case when v_co_ubkt then (h->>'ubkt_kl_de_nghi')::int end,
      case when v_co_ubkt then (h->>'ubkt_to_cao')::int end,
      case when v_co_ubkt then (h->>'ubkt_khieu_nai')::int end,
      left(trim(n->>'chuc_vu'), 200), left(trim(n->>'ho_ten'), 200), left(trim(n->>'chuc_vu'), 200), left(n->>'dien_thoai', 30), now())
  on conflict (unit_id, period_id) do update set
      trang_thai = 'da_nop',
      tong_dv = excluded.tong_dv, dv_chinh_thuc = excluded.dv_chinh_thuc, dv_du_bi = excluded.dv_du_bi,
      dv_mien_sh = excluded.dv_mien_sh, so_cap_uy_vien = excluded.so_cap_uy_vien, co_chi_uy = excluded.co_chi_uy,
      van_ban_kh = excluded.van_ban_kh,
      co_ubkt = excluded.co_ubkt, so_to_cao = excluded.so_to_cao, so_ky_luat = excluded.so_ky_luat,
      ubkt_xem_xet_kl = excluded.ubkt_xem_xet_kl,
      ubkt_kl_quyet_dinh = excluded.ubkt_kl_quyet_dinh,
      ubkt_kl_de_nghi = excluded.ubkt_kl_de_nghi,
      ubkt_to_cao = excluded.ubkt_to_cao,
      ubkt_khieu_nai = excluded.ubkt_khieu_nai,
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
  from jsonb_populate_recordset(null::public.tdk_activities, cuoc) with ordinality as a
  cross join lateral (select u.bieu in ('A','B','C') and (a.loai_hd = 'kiem_tra' or a.hinh_thuc = 'chuyen_de')
    and (a.chu_the <> 'tham_muu' or a.vai_tro = 'chu_tri') as allowed) scope;

  insert into public.tdk_submissions(report_id, nguoi_nop, chuc_vu, dien_thoai, so_cuoc)
  values (rid, left(trim(n->>'ho_ten'), 200), left(trim(n->>'chuc_vu'), 200), left(n->>'dien_thoai', 30), so);

  perform tdk_private.tham_dinh(rid);
  return 'ok';
end $$;

commit;
