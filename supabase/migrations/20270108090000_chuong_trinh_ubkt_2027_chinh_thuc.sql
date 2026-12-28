-- Cập nhật phần Ủy ban Kiểm tra trong Chương trình kiểm tra, giám sát năm 2027 theo văn bản Chương trình chính thức
-- (Chương trình kiểm tra, giám sát của Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ năm 2027).
-- Sửa tại chỗ theo mã cuộc để giữ liên kết với số liệu thống kê; mỗi lần sửa ghi vào lịch sử.
do $$
declare r record; cu private.ctkg_cuoc; moi private.ctkg_cuoc;
begin
for r in select * from (values
 ('67bfee65-014f-4560-b163-42f4d4553f68'::uuid, 100, 'Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát',
  'Kiểm tra việc thực hiện nhiệm vụ kiểm tra, giám sát đối với Đảng ủy và Ủy ban Kiểm tra Đảng ủy Công ty Cổ phần Sữa Việt Nam; Đảng ủy và Ủy ban Kiểm tra Đảng ủy Trường Tiểu học Đinh Bộ Lĩnh; Ban Xây dựng Đảng Đảng ủy phường.',
  1, 1, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Ủy viên Ủy ban Kiểm tra', array['TT010','TT003','CB001']),
 ('b2314a46-e841-441f-8cc2-b90102d4a148'::uuid, 110, 'Kiểm soát tài sản, thu nhập năm 2026 (Kế hoạch số 132-KH/ĐU)',
  'Kiểm soát tài sản, thu nhập của những người có nghĩa vụ kê khai tài sản, thu nhập thuộc diện Ban Thường vụ Đảng ủy quản lý và những người có nghĩa vụ kê khai tài sản, thu nhập công tác trong các cơ quan tham mưu, giúp việc của Đảng ủy phường; đối tượng là người có nghĩa vụ kê khai tài sản, thu nhập hằng năm (năm 2026) theo Kế hoạch số 132-KH/ĐU ngày 10/11/2026 của Đảng ủy phường Tân Mỹ về kê khai tài sản, thu nhập và công khai bản kê khai tài sản, thu nhập năm 2026.',
  1, 1, 'Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array[]::text[]),
 ('a58a480f-e14f-4161-bce8-b89f0caa01eb'::uuid, 120, 'Kiểm tra tài chính cơ quan tài chính cấp ủy cùng cấp',
  'Kiểm tra tài chính đảng của cơ quan tài chính cấp ủy cùng cấp (Văn phòng Đảng ủy phường).',
  2, 2, 'Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['CB002']),
 ('749faaf6-dc51-45eb-8165-2741135a9ef0'::uuid, 130, 'Kiểm tra tài chính cấp ủy cấp dưới',
  'Kiểm tra tài chính cấp ủy cấp dưới đối với Đảng ủy Trường Mầm non Phú Mỹ và Chi bộ Quân sự phường.',
  3, 3, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['TT001','QS']),
 ('79a339e4-3e14-4bab-a0ae-855a7b05f9b4'::uuid, 140, 'Kiểm tra việc thi hành kỷ luật trong Đảng',
  'Kiểm tra việc thi hành kỷ luật trong Đảng đối với Đảng ủy và Ủy ban Kiểm tra Đảng ủy Công an phường.',
  4, 4, 'Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['CA']),
 ('9a4b7f99-0437-49ec-9538-3a967c383c7a'::uuid, 150, 'Chỉ thị số 15-CT/TU về an ninh, an toàn thực phẩm',
  'Giám sát việc lãnh đạo, chỉ đạo của cấp ủy trong quán triệt, triển khai thực hiện Chỉ thị số 15-CT/TU ngày 03/06/2026 của Ban Thường vụ Thành ủy về tăng cường lãnh đạo, chỉ đạo bảo đảm an ninh, an toàn thực phẩm trên địa bàn Thành phố Hồ Chí Minh; đối tượng: chi bộ và đồng chí bí thư chi bộ.',
  5, 5, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['CB008B','CB011']),
 ('99f594dd-fd45-4c49-9965-e1ee94f5504d'::uuid, 160, 'Chỉ thị số 09-CT/TW về thực hiện dân chủ cơ sở',
  'Giám sát việc lãnh đạo, chỉ đạo triển khai thực hiện Chỉ thị số 09-CT/TW ngày 20/07/2026 của Bộ Chính trị về tăng cường sự lãnh đạo của Đảng đối với thực hiện dân chủ cơ sở trong giai đoạn mới; đối tượng: cấp ủy, chi bộ và đồng chí bí thư.',
  6, 6, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['TT007','CB005','CB023']),
 ('6b9eadec-5182-4161-9be3-f8f3175fac42'::uuid, 170, 'Kê khai, công khai tài sản, thu nhập năm 2026',
  'Giám sát việc lãnh đạo, chỉ đạo và tổ chức thực hiện công tác kê khai, công khai tài sản, thu nhập năm 2026; đối tượng: cấp ủy, chi bộ và đồng chí bí thư.',
  7, 7, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['TT005','CB013']),
 ('d5426974-ceaa-47c6-9f69-92a099fabf83'::uuid, 180, 'Kế hoạch số 95-KH/ĐU về quản lý trật tự đô thị',
  'Giám sát việc lãnh đạo, chỉ đạo tổ chức thực hiện Kế hoạch số 95-KH/ĐU ngày 28/07/2026 của Ban Thường vụ Đảng ủy phường Tân Mỹ về triển khai thực hiện Chỉ thị số 09-CT/TU ngày 04/03/2026 về tăng cường sự lãnh đạo của Đảng đối với công tác quản lý trật tự đô thị.',
  8, 8, 'Phó Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['CB009','CB016','CB032']),
 ('f82ed814-528b-4bce-8e2c-2ea575e1f2c0'::uuid, 190, 'Tạo nguồn, kết nạp đảng viên (Chỉ thị số 50-CT/TW, Kế hoạch số 114-KH/ĐU)',
  'Giám sát việc lãnh đạo, chỉ đạo quán triệt, triển khai thực hiện Chỉ thị số 50-CT/TW; Kế hoạch số 114-KH/ĐU ngày 24/09/2026 của Ban Thường vụ Đảng ủy phường Tân Mỹ về thực hiện Chỉ thị số 24-CT/ĐU ngày 14/09/2026 về tăng cường lãnh đạo, nâng cao chất lượng công tác tạo nguồn, kết nạp đảng viên; đối tượng: chi bộ và đồng chí bí thư chi bộ.',
  9, 9, 'Chủ nhiệm Ủy ban Kiểm tra', 'Chuyên viên Ủy ban Kiểm tra', array['CB014','CB015','CB017','CB019'])
) v(id, thu_tu, ten, noi_dung, tu, den, chi_dao, tham_muu, dt)
loop
  select * into cu from private.ctkg_cuoc where id = r.id and nam = 2027 and chu_the = 'uy_ban_kiem_tra' for update;
  if not found then continue; end if;
  update private.ctkg_cuoc set ten = r.ten, noi_dung = r.noi_dung, tu_thang = r.tu, den_thang = r.den, den_du_kien = false,
    chi_dao = r.chi_dao, tham_muu = r.tham_muu, doi_tuong = r.dt, so_chua_ro = 0, can_bo_sung = null, thu_tu = r.thu_tu, sua_luc = now()
  where id = r.id returning * into moi;
  if to_jsonb(cu) - 'sua_luc' is distinct from to_jsonb(moi) - 'sua_luc' then
    insert into private.ctkg_lich_su(cuoc, hanh_dong, truoc, sau) values (r.id, 'sua', to_jsonb(cu), to_jsonb(moi));
  end if;
end loop;
end $$;
