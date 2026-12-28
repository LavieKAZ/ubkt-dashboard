-- Trả phần Ủy ban Kiểm tra năm 2027 về bản dự thảo trước, lấy từ lịch sử sửa do bản cập nhật ghi lại.
update private.ctkg_cuoc c set ten = l.truoc->>'ten', noi_dung = l.truoc->>'noi_dung',
  tu_thang = (l.truoc->>'tu_thang')::int, den_thang = (l.truoc->>'den_thang')::int,
  chi_dao = l.truoc->>'chi_dao', tham_muu = l.truoc->>'tham_muu',
  doi_tuong = array(select jsonb_array_elements_text(l.truoc->'doi_tuong')),
  so_chua_ro = (l.truoc->>'so_chua_ro')::int, can_bo_sung = l.truoc->>'can_bo_sung', thu_tu = (l.truoc->>'thu_tu')::int, sua_luc = now()
from (select distinct on (cuoc) cuoc, truoc from private.ctkg_lich_su
      where hanh_dong = 'sua' and truoc->>'sua_luc' like '2026-12-23%' order by cuoc, luc) l
where c.id = l.cuoc and c.chu_the = 'uy_ban_kiem_tra' and c.nam = 2027;
