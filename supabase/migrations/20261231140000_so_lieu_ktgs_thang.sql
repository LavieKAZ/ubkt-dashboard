-- Số liệu kiểm tra, giám sát hằng tháng theo mẫu thống kê của UBKT Thành ủy (đợt 1).
-- Đơn vị khai từng cuộc, vụ việc phát sinh trong tháng; hệ thống cộng dồn lũy kế, xếp cột theo cấp,
-- UBKT thẩm định và xuất tệp nộp UBKT Thành ủy. Chạy lại được.

-- ===== CỘT THEO CẤP TRONG MẪU THỐNG KÊ =====
alter table public.tdk_units add column if not exists cap_tk text;
alter table public.tdk_units drop constraint if exists tdk_units_cap_tk_check;
alter table public.tdk_units add constraint tdk_units_cap_tk_check check (cap_tk is null or cap_tk in ('F','G','H','I','J'));
update public.tdk_units set cap_tk = case
    when bieu = 'X' then 'F'
    when bieu = 'B' then 'G'
    when bieu = 'A' and cap_tren is null then 'I'
    when bieu = 'A' then 'J'
  end
where cap_tk is null and bieu in ('A','B','X');

-- ===== KỲ THÁNG =====
alter table public.tdk_periods drop constraint if exists tdk_periods_loai_check;
alter table public.tdk_periods add constraint tdk_periods_loai_check check (loai in ('nam','6_thang','thang'));
insert into public.tdk_periods (id, ten, loai, tu_ngay, den_ngay, han_nop, mo)
values ('2026-T12', 'Tháng 12 năm 2026', 'thang', '2026-12-01', '2026-12-31', null, true)
on conflict (id) do nothing;

-- ===== DANH MỤC MẪU THỐNG KÊ =====
create table if not exists public.tdk_tk_dong (
  dong int primary key,              -- số dòng trong sheet "Tong hop"
  tt text not null default '',
  noi_dung text not null,
  du_lieu boolean not null default false,  -- dòng có số liệu
  ton boolean not null default false       -- số liệu thời điểm, không cộng dồn
);
create table if not exists public.tdk_tk_loai (
  ma text primary key,
  phan text not null check (phan in ('I','II')),
  ten text not null,
  kieu text not null check (kieu in ('cuoc','vu_viec')),
  stt int not null,
  le jsonb not null default '[]'::jsonb,    -- [[con, cha]]: con không lớn hơn cha
  bang jsonb not null default '[]'::jsonb   -- [[cha, [con...]]]: tổng các con bằng cha
);
create table if not exists public.tdk_tk_anh_xa (
  loai text not null references public.tdk_tk_loai(ma) on delete cascade,
  khoa text not null,
  dong int not null references public.tdk_tk_dong(dong),
  primary key (loai, khoa),
  unique (dong)
);

-- ===== BÁO CÁO THÁNG =====
create table if not exists public.tdk_tk_bao_cao (
  id uuid primary key default gen_random_uuid(),
  unit_id text not null references public.tdk_units(id),
  period_id text not null references public.tdk_periods(id),
  trang_thai text not null default 'da_nop' check (trang_thai in ('da_nop','tra_lai','dat')),
  khong_phat_sinh boolean not null default false,
  ton jsonb not null default '{}'::jsonb,          -- số liệu thời điểm (số đảng viên phải kê khai)
  nguoi_nop text, chuc_vu_nguoi_nop text, dien_thoai_nguoi_nop text,
  ngay_nop timestamptz not null default now(),
  so_lan_nop int not null default 1,
  ly_do_tra_lai text,
  nguoi_duyet text, ngay_duyet timestamptz,
  unique (unit_id, period_id)
);
create index if not exists tdk_tk_bao_cao_period_idx on public.tdk_tk_bao_cao(period_id);

create table if not exists public.tdk_tk_muc (
  id uuid primary key default gen_random_uuid(),
  bao_cao_id uuid not null references public.tdk_tk_bao_cao(id) on delete cascade,
  loai text not null references public.tdk_tk_loai(ma),
  mo_ta text,                 -- nội dung, đối tượng: ghi chức danh, tên tổ chức; không ghi họ tên đảng viên
  so_vb text, ngay_vb date,   -- quyết định, thông báo kết luận (không bắt buộc)
  so_lieu jsonb not null default '{}'::jsonb,
  thong_tin jsonb not null default '{}'::jsonb,   -- lựa chọn khi khai vụ việc
  stt int
);
create index if not exists tdk_tk_muc_bc_idx on public.tdk_tk_muc(bao_cao_id);

create table if not exists public.tdk_tk_nhan_xet (
  id bigint generated always as identity primary key,
  bao_cao_id uuid not null references public.tdk_tk_bao_cao(id) on delete cascade,
  muc_id uuid references public.tdk_tk_muc(id) on delete cascade,
  noi_dung text not null
);
create index if not exists tdk_tk_nhan_xet_bc_idx on public.tdk_tk_nhan_xet(bao_cao_id);
create index if not exists tdk_tk_nhan_xet_muc_idx on public.tdk_tk_nhan_xet(muc_id);

-- Số liệu đầu kỳ: lũy kế đã nộp UBKT Thành ủy trước khi dùng hệ thống (nhập từ tệp đã nộp).
create table if not exists public.tdk_tk_dau_ky (
  nam int not null,
  den_thang int not null check (den_thang between 0 and 12),
  dong int not null references public.tdk_tk_dong(dong),
  cot text not null check (cot in ('D','E','F','G','H','I','J')),
  gia_tri numeric not null default 0 check (gia_tri >= 0),
  nguoi_nhap text, ngay_nhap timestamptz not null default now(),
  primary key (nam, dong, cot)
);

-- ===== QUYỀN =====
alter table public.tdk_tk_dong enable row level security;
alter table public.tdk_tk_loai enable row level security;
alter table public.tdk_tk_anh_xa enable row level security;
alter table public.tdk_tk_bao_cao enable row level security;
alter table public.tdk_tk_muc enable row level security;
alter table public.tdk_tk_nhan_xet enable row level security;
alter table public.tdk_tk_dau_ky enable row level security;

revoke all on public.tdk_tk_dong, public.tdk_tk_loai, public.tdk_tk_anh_xa, public.tdk_tk_bao_cao,
  public.tdk_tk_muc, public.tdk_tk_nhan_xet, public.tdk_tk_dau_ky from anon, authenticated;
grant select on public.tdk_tk_dong, public.tdk_tk_loai, public.tdk_tk_anh_xa to anon, authenticated;
grant select on public.tdk_tk_bao_cao, public.tdk_tk_muc, public.tdk_tk_nhan_xet, public.tdk_tk_dau_ky to authenticated;

drop policy if exists tdk_tk_dong_read on public.tdk_tk_dong;
create policy tdk_tk_dong_read on public.tdk_tk_dong for select to anon, authenticated using (true);
drop policy if exists tdk_tk_loai_read on public.tdk_tk_loai;
create policy tdk_tk_loai_read on public.tdk_tk_loai for select to anon, authenticated using (true);
drop policy if exists tdk_tk_anh_xa_read on public.tdk_tk_anh_xa;
create policy tdk_tk_anh_xa_read on public.tdk_tk_anh_xa for select to anon, authenticated using (true);
drop policy if exists tdk_tk_bao_cao_ubkt on public.tdk_tk_bao_cao;
create policy tdk_tk_bao_cao_ubkt on public.tdk_tk_bao_cao for select to authenticated using ((select public.tdk_is_ubkt()));
drop policy if exists tdk_tk_muc_ubkt on public.tdk_tk_muc;
create policy tdk_tk_muc_ubkt on public.tdk_tk_muc for select to authenticated using ((select public.tdk_is_ubkt()));
drop policy if exists tdk_tk_nhan_xet_ubkt on public.tdk_tk_nhan_xet;
create policy tdk_tk_nhan_xet_ubkt on public.tdk_tk_nhan_xet for select to authenticated using ((select public.tdk_is_ubkt()));
drop policy if exists tdk_tk_dau_ky_ubkt on public.tdk_tk_dau_ky;
create policy tdk_tk_dau_ky_ubkt on public.tdk_tk_dau_ky for select to authenticated using ((select public.tdk_is_ubkt()));

-- ===== NẠP DANH MỤC =====
-- Sinh bằng scripts/gen_thong_ke.py, không sửa tay.
insert into public.tdk_tk_dong (dong, tt, noi_dung, du_lieu, ton) values
(7, 'I', 'KIỂM TRA, GIÁM SÁT CỦA CẤP ỦY CÁC CẤP VÀ CHI BỘ', false, false),
(8, '1', 'Kiểm tra theo Điều 30 Điều lệ Đảng', false, false),
(9, '1.1', 'Số tổ chức đảng cấp dưới được kiểm tra', true, false),
(10, '', 'Kết luận: Thực hiện tốt', true, false),
(11, '', 'Thực hiện chưa tốt', true, false),
(12, '', 'Trong đó: Có vi phạm, khuyết điểm', true, false),
(13, '', 'Phải thi hành kỷ luật', true, false),
(14, '', 'Đã thi hành kỷ luật', true, false),
(15, '1.2', 'Số đảng viên được kiểm tra', true, false),
(16, '', 'Là cấp ủy viên các cấp', true, false),
(17, '', 'Kết luận: Thực hiện tốt', true, false),
(18, '', 'Thực hiện chưa tốt', true, false),
(19, '', 'Trong đó: Có vi phạm, khuyết điểm', true, false),
(20, '', 'Phải thi hành kỷ luật', true, false),
(21, '', 'Đã thi hành kỷ luật', true, false),
(22, '2', 'Kiểm tra khi có dấu hiệu vi phạm', false, false),
(23, '2.1', 'Số tổ chức đảng được kiểm tra', true, false),
(24, '', 'Kết luận: Tổ chức đảng có vi phạm', true, false),
(25, '', 'Phải thi hành kỷ luật', true, false),
(26, '', 'Đã thi hành kỷ luật', true, false),
(27, '', 'Đề nghị cấp có thẩm quyền thi hành kỷ luật', true, false),
(28, '2.2', 'Số đảng viên được kiểm tra', true, false),
(29, '', 'Là cấp ủy viên các cấp', true, false),
(30, '', 'Kết luận: Đảng viên có vi phạm', true, false),
(31, '', 'Phải thi hành kỷ luật', true, false),
(32, '', 'Đã thi hành kỷ luật', true, false),
(33, '', 'Đề nghị cấp có thẩm quyền thi hành kỷ luật', true, false),
(34, '3', 'Giám sát chuyên đề', false, false),
(35, '3.1', 'Số tổ chức đảng được giám sát', true, false),
(36, '', 'Kết luận: Số thực hiện tốt', true, false),
(37, '', 'Số có hạn chế, khuyết điểm', true, false),
(38, '', 'Số chuyển kiểm tra khi có dấu hiệu vi phạm', true, false),
(39, '3.2', 'Số đảng viên được giám sát', true, false),
(40, '', 'Là cấp ủy viên các cấp', true, false),
(41, '', 'Kết luận: Số thực hiện tốt', true, false),
(42, '', 'Số có hạn chế, khuyết điểm', true, false),
(43, '', 'Số chuyển kiểm tra khi có dấu hiệu vi phạm', true, false),
(44, '4', 'Thi hành kỷ luật', false, false),
(45, '4.1', 'Số tổ chức đảng bị thi hành kỷ luật', true, false),
(46, '', 'Hình thức kỷ luật: Khiển trách', true, false),
(47, '', 'Cảnh cáo', true, false),
(48, '', 'Giải tán', true, false),
(49, '4.2', 'Số đảng viên bị thi hành kỷ luật', true, false),
(50, '', 'Là cấp ủy viên các cấp', true, false),
(51, '', 'Hình thức kỷ luật: Khiển trách', true, false),
(52, '', 'Cảnh cáo', true, false),
(53, '', 'Cách chức', true, false),
(54, '', 'Khai trừ', true, false),
(55, '4.3', 'Xử lý khác đối với đảng viên', true, false),
(56, '', 'Đình chỉ sinh hoạt đảng', true, false),
(57, '', 'Đình chỉ sinh hoạt cấp ủy', true, false),
(58, '', 'Xóa tên, cho rút', true, false),
(59, '5', 'Giải quyết tố cáo', false, false),
(60, '5.1', 'Số giải quyết tố cáo tổ chức đảng', true, false),
(61, '', 'Kết luận: Cho rút đơn, không xem xét giải quyết', true, false),
(62, '', 'Chưa có cơ sở kết luận', true, false),
(63, '', 'Tố sai', true, false),
(64, '', 'Tố đúng và đúng một phần', true, false),
(65, '', 'Trong đó: Đúng, có vi phạm', true, false),
(66, '', 'Phải thi hành kỷ luật', true, false),
(67, '', 'Đã thi hành kỷ luật', true, false),
(68, '5.2', 'Số giải quyết tố cáo đảng viên', true, false),
(69, '', 'Kết luận: Cho rút đơn, không xem xét giải quyết', true, false),
(70, '', 'Chưa có cơ sở kết luận', true, false),
(71, '', 'Tố sai', true, false),
(72, '', 'Tố đúng và đúng một phần', true, false),
(73, '', 'Trong đó: Đúng, có vi phạm', true, false),
(74, '', 'Phải thi hành kỷ luật', true, false),
(75, '', 'Đã thi hành kỷ luật', true, false),
(76, '6', 'Giải quyết khiếu nại kỷ luật đảng', false, false),
(77, '6.1', 'Số giải quyết khiếu nại kỷ luật tổ chức đảng', true, false),
(78, '', 'Kết quả: Cho rút đơn, không xem xét giải quyết', true, false),
(79, '', 'Giữ nguyên mức kỷ luật', true, false),
(80, '', 'Thay đổi mức kỷ luật', true, false),
(81, '', 'Trong đó: Tăng mức kỷ luật', true, false),
(82, '', 'Giảm mức kỷ luật', true, false),
(83, '', 'Xóa kỷ luật', true, false),
(84, '6.2', 'Số giải quyết khiếu nại kỷ luật đảng viên', true, false),
(85, '', 'Kết quả: Cho rút đơn, không xem xét giải quyết', true, false),
(86, '', 'Giữ nguyên mức kỷ luật', true, false),
(87, '', 'Thay đổi mức kỷ luật', true, false),
(88, '', 'Trong đó: Tăng mức kỷ luật', true, false),
(89, '', 'Giảm mức kỷ luật', true, false),
(90, '', 'Xóa kỷ luật', true, false),
(91, 'II', 'KIỂM TRA, GIÁM SÁT CỦA UBKT CÁC CẤP', false, false),
(92, '1', 'Kiểm tra khi có dấu hiệu vi phạm', false, false),
(93, '1.1', 'Số tổ chức đảng được kiểm tra', true, false),
(94, '', 'Kết luận: Số có vi phạm', true, false),
(95, '', 'Phải thi hành kỷ luật', true, false),
(96, '', 'Đã thi hành kỷ luật', true, false),
(97, '', 'Đề nghị cấp có thẩm quyền thi hành kỷ luật', true, false),
(98, '1.2', 'Số đảng viên được kiểm tra', true, false),
(99, '', 'Là cấp ủy viên các cấp', true, false),
(100, '', 'Kết luận: Số có vi phạm', true, false),
(101, '', 'Đến mức phải kỷ luật', true, false),
(102, '', 'Đã thi hành kỷ luật', true, false),
(103, '', 'Đề nghị cấp có thẩm quyền thi hành kỷ luật', true, false),
(104, '2', 'Kiểm tra thực hiện nhiệm vụ kiểm tra, giám sát của TCĐ và UBKT cấp dưới', false, false),
(105, '', 'Số tổ chức đảng được kiểm tra', true, false),
(106, '', 'Kết luận: Số tổ chức đảng thực hiện tốt nhiệm vụ kiểm tra, giám sát', true, false),
(107, '', 'Số tổ chức đảng thực hiện chưa tốt nhiệm vụ kiểm tra, giám sát', true, false),
(108, '', 'Trong đó: Số không có chương trình, kế hoạch kiểm tra, giám sát', true, false),
(109, '', 'Số chưa làm tốt công tác lãnh đạo, chỉ đạo thực hiện nhiệm vụ kiểm tra, giám sát', true, false),
(110, '', 'Số chưa thực hiện tốt nhiệm vụ kiểm tra, giám sát', true, false),
(111, '', 'Số chưa làm tốt việc lãnh đạo, chỉ đạo, tổ chức hoạt động của UBKT', true, false),
(112, '', 'Số chưa làm tốt việc lãnh đạo, chỉ đạo, xây dựng tổ chức bộ máy, đội ngũ cán bộ của cơ quan UBKT cấp dưới', true, false),
(113, '', 'Số vụ việc bị cấp kiểm tra rút hồ sơ để kiểm tra trực tiếp', true, false),
(114, '', 'Số vụ việc bị cấp kiểm tra yêu cầu: kiểm điểm; kiểm tra; giám sát', true, false),
(115, '', 'Số vụ việc bị cấp kiểm tra yêu cầu xem xét thi hành kỷ luật', true, false),
(116, '', 'Số vụ việc bị cấp kiểm tra yêu cầu hoàn thành kiểm tra, giám sát', true, false),
(117, '3', 'Tổng số tổ chức đảng cấp dưới được kiểm tra việc thi hành kỷ luật', true, false),
(118, '', 'Số đảng viên bị kỷ luật trong mốc thời gian kiểm tra', true, false),
(119, '', 'Số tổ chức đảng bị kỷ luật trong mốc thời gian kiểm tra', true, false),
(120, '', 'Kết luận: Số làm tốt công tác thi hành kỷ luật', true, false),
(121, '', 'Số chưa làm tốt công tác thi hành kỷ luật', true, false),
(122, '', 'Số đảng viên bị kiến nghị tăng hình thức kỷ luật', true, false),
(123, '', 'Số tổ chức đảng bị kiến nghị tăng hình thức kỷ luật', true, false),
(124, '', 'Số đảng viên được kiến nghị giảm hình thức kỷ luật', true, false),
(125, '', 'Số tổ chức đảng được kiến nghị giảm hình thức kỷ luật', true, false),
(126, '', 'Số đảng viên được kiến nghị xóa kỷ luật', true, false),
(127, '', 'Số tổ chức đảng được kiến nghị xóa kỷ luật', true, false),
(128, '4', 'Giám sát chuyên đề', false, false),
(129, '4.1', 'Số tổ chức đảng được giám sát', true, false),
(130, '', 'Kết luận: Số tổ chức đảng thực hiện tốt', true, false),
(131, '', 'Số có hạn chế, khuyết điểm', true, false),
(132, '', 'Số chuyển kiểm tra khi có dấu hiệu vi phạm', true, false),
(133, '4.2', 'Số đảng viên được giám sát', true, false),
(134, '', 'Là cấp ủy viên các cấp', true, false),
(135, '', 'Kết luận: Số đảng viên thực hiện tốt', true, false),
(136, '', 'Số có hạn chế, khuyết điểm', true, false),
(137, '', 'Số chuyển kiểm tra khi có dấu hiệu vi phạm', true, false),
(138, '5', 'Thi hành kỷ luật', false, false),
(139, '5.1', 'Số tổ chức đảng bị thi hành kỷ luật', true, false),
(140, '', 'Hình thức kỷ luật: Khiển trách', true, false),
(141, '', 'Cảnh cáo', true, false),
(142, '5.2', 'Số đảng viên bị thi hành kỷ luật', true, false),
(143, '', 'Là cấp ủy viên các cấp', true, false),
(144, '', 'Hình thức kỷ luật: Khiển trách', true, false),
(145, '', 'Cảnh cáo', true, false),
(146, '', 'Cách chức', true, false),
(147, '', 'Khai trừ', true, false),
(148, '5.3', 'Xử lý khác đối với đảng viên', true, false),
(149, '', 'Đình chỉ sinh hoạt đảng', true, false),
(150, '', 'Đình chỉ sinh hoạt cấp ủy', true, false),
(151, '6', 'Giải quyết tố cáo', false, false),
(152, '6.1', 'Số giải quyết tố cáo tổ chức đảng', true, false),
(153, '', 'Kết luận: Cho rút đơn, không xem xét giải quyết', true, false),
(154, '', 'Chưa có cơ sở kết luận', true, false),
(155, '', 'Tố sai', true, false),
(156, '', 'Tố đúng và đúng một phần', true, false),
(157, '', 'Trong đó: Đúng, có vi phạm', true, false),
(158, '', 'Phải thi hành kỷ luật', true, false),
(159, '', 'Đã thi hành kỷ luật', true, false),
(160, '6.2', 'Số giải quyết tố cáo đảng viên', true, false),
(161, '', 'Kết luận: Cho rút đơn, không xem xét giải quyết', true, false),
(162, '', 'Chưa có cơ sở kết luận', true, false),
(163, '', 'Tố sai', true, false),
(164, '', 'Tố đúng và đúng một phần', true, false),
(165, '', 'Trong đó: Đúng, có vi phạm', true, false),
(166, '', 'Phải thi hành kỷ luật', true, false),
(167, '', 'Đã thi hành kỷ luật', true, false),
(168, '7', 'Giải quyết khiếu nại kỷ luật đảng', false, false),
(169, '7.1', 'Khiếu nại kỷ luật tổ chức đảng', true, false),
(170, '', 'Kết quả: Cho rút đơn, không xem xét giải quyết', true, false),
(171, '', 'Giữ nguyên mức kỷ luật', true, false),
(172, '', 'Thay đổi mức kỷ luật', true, false),
(173, '', 'Trong đó: Tăng mức kỷ luật', true, false),
(174, '', 'Giảm mức kỷ luật', true, false),
(175, '', 'Xóa kỷ luật', true, false),
(176, '7.2', 'Khiếu nại kỷ luật đảng viên', true, false),
(177, '', 'Kết quả: Cho rút đơn, không xem xét giải quyết', true, false),
(178, '', 'Giữ nguyên mức kỷ luật', true, false),
(179, '', 'Thay đổi mức kỷ luật', true, false),
(180, '', 'Trong đó: Tăng mức kỷ luật', true, false),
(181, '', 'Giảm mức kỷ luật', true, false),
(182, '', 'Xóa kỷ luật', true, false),
(183, '8', 'Kiểm tra tài chính đảng về thu chi ngân sách và sản xuất kinh doanh', false, false),
(184, '', 'Số tổ chức đảng được kiểm tra', true, false),
(185, '', 'Trong đó: Số tổ chức đảng có vi phạm nhưng chưa đến mức phải kỷ luật', true, false),
(186, '', 'Số tổ chức đảng có vi phạm đến mức phải kỷ luật', true, false),
(187, '', 'Số tổ chức đảng có vi phạm đã thi hành kỷ luật', true, false),
(188, '', 'Số đảng viên có vi phạm, khuyết điểm chưa đến mức phải kỷ luật', true, false),
(189, '', 'Số đảng viên có vi phạm, khuyết điểm đến mức phải kỷ luật', true, false),
(190, '', 'Số đảng viên có vi phạm, khuyết điểm đã thi hành kỷ luật', true, false),
(191, '', 'Số chuyển cơ quan pháp luật xử lý', true, false),
(192, '9', 'Kiểm tra tài chính đảng về việc thu, nộp, quản lý và sử dụng đảng phí', false, false),
(193, '', 'Số tổ chức đảng được kiểm tra', true, false),
(194, '', 'Số tổ chức đảng có vi phạm đến mức phải kỷ luật', true, false),
(195, '', 'Tổng số tiền vi phạm (Đơn vị tính: triệu đồng)', true, false),
(196, '', 'Số lượng đảng viên tại tổ chức đảng được kiểm tra theo cấp kiểm tra', true, false),
(197, '', 'Số đảng viên có vi phạm đến mức phải kỷ luật', true, false),
(198, '10', 'Xác minh tài sản, thu nhập', false, false),
(199, '', 'Số đảng viên có nghĩa vụ kê khai tài sản, thu nhập thuộc thẩm quyền quản lý', true, true),
(200, '', 'Số đảng viên được xác minh tài sản, thu nhập', true, false),
(201, '', 'Trong đó: Thực hiện tốt', true, false),
(202, '', 'Thực hiện chưa tốt', true, false),
(203, '', 'Có vi phạm, khuyết điểm chưa đến mức kỷ luật', true, false),
(204, '', 'Phải thi hành kỷ luật', true, false),
(205, '', 'Đã thi hành kỷ luật', true, false),
(206, '', 'Chuyển kiểm tra khi có dấu hiệu vi phạm', true, false),
(207, '', 'Chuyển cơ quan có thẩm quyền xem xét', true, false),
(208, '11', 'Tiếp nhận, xử lý đơn thư phản ánh, tố cáo', false, false),
(209, '', 'Tổng số đơn thư', true, false),
(210, '', 'Trong đó:', false, false),
(211, '', 'Đơn tố cáo', true, false),
(212, '', 'Khiếu nại kỷ luật đảng', true, false),
(213, '', 'Phản ánh, kiến nghị', true, false),
(214, '', 'Khác', true, false),
(215, '', 'Thành lập đoàn giải quyết tố cáo', true, false),
(216, '', 'Thành lập đoàn giải quyết khiếu nại kỷ luật đảng', true, false)
on conflict (dong) do update set tt = excluded.tt, noi_dung = excluded.noi_dung, du_lieu = excluded.du_lieu, ton = excluded.ton;
insert into public.tdk_tk_loai (ma, phan, ten, kieu, stt, le, bang) values
('I_K30', 'I', 'Kiểm tra theo Điều 30 Điều lệ Đảng', 'cuoc', 1, '[["tc_vi_pham", "tc_chua_tot"], ["tc_phai_kl", "tc_vi_pham"], ["tc_da_kl", "tc_phai_kl"], ["dv_cuv", "so_dv"], ["dv_vi_pham", "dv_chua_tot"], ["dv_phai_kl", "dv_vi_pham"], ["dv_da_kl", "dv_phai_kl"]]'::jsonb, '[["so_tc", ["tc_tot", "tc_chua_tot"]], ["so_dv", ["dv_tot", "dv_chua_tot"]]]'::jsonb),
('I_KDH', 'I', 'Kiểm tra khi có dấu hiệu vi phạm', 'cuoc', 2, '[["tc_vi_pham", "so_tc"], ["tc_phai_kl", "tc_vi_pham"], ["tc_da_kl", "tc_phai_kl"], ["tc_de_nghi", "tc_phai_kl"], ["dv_cuv", "so_dv"], ["dv_vi_pham", "so_dv"], ["dv_phai_kl", "dv_vi_pham"], ["dv_da_kl", "dv_phai_kl"], ["dv_de_nghi", "dv_phai_kl"]]'::jsonb, '[]'::jsonb),
('I_GSCD', 'I', 'Giám sát chuyên đề', 'cuoc', 3, '[["tc_chuyen_kt", "tc_han_che"], ["dv_cuv", "so_dv"], ["dv_chuyen_kt", "dv_han_che"]]'::jsonb, '[["so_tc", ["tc_tot", "tc_han_che"]], ["so_dv", ["dv_tot", "dv_han_che"]]]'::jsonb),
('I_KL', 'I', 'Thi hành kỷ luật', 'vu_viec', 4, '[["dv_cuv", "dv_kl"]]'::jsonb, '[["tc_kl", ["tc_khien_trach", "tc_canh_cao", "tc_giai_tan"]], ["dv_kl", ["dv_khien_trach", "dv_canh_cao", "dv_cach_chuc", "dv_khai_tru"]]]'::jsonb),
('I_XLK', 'I', 'Xử lý khác đối với đảng viên', 'vu_viec', 5, '[]'::jsonb, '[["xlk", ["dinh_chi_dang", "dinh_chi_cap_uy", "xoa_ten"]]]'::jsonb),
('I_TC', 'I', 'Giải quyết tố cáo', 'vu_viec', 6, '[["tc_dung_vp", "tc_to_dung"], ["tc_phai_kl", "tc_dung_vp"], ["tc_da_kl", "tc_phai_kl"], ["dv_dung_vp", "dv_to_dung"], ["dv_phai_kl", "dv_dung_vp"], ["dv_da_kl", "dv_phai_kl"]]'::jsonb, '[["tc_so", ["tc_rut_don", "tc_chua_co_so", "tc_to_sai", "tc_to_dung"]], ["dv_so", ["dv_rut_don", "dv_chua_co_so", "dv_to_sai", "dv_to_dung"]]]'::jsonb),
('I_KN', 'I', 'Giải quyết khiếu nại kỷ luật đảng', 'vu_viec', 7, '[]'::jsonb, '[["tc_so", ["tc_rut_don", "tc_giu_nguyen", "tc_thay_doi"]], ["tc_thay_doi", ["tc_tang", "tc_giam", "tc_xoa"]], ["dv_so", ["dv_rut_don", "dv_giu_nguyen", "dv_thay_doi"]], ["dv_thay_doi", ["dv_tang", "dv_giam", "dv_xoa"]]]'::jsonb),
('II_KDH', 'II', 'Kiểm tra khi có dấu hiệu vi phạm', 'cuoc', 8, '[["tc_vi_pham", "so_tc"], ["tc_phai_kl", "tc_vi_pham"], ["tc_da_kl", "tc_phai_kl"], ["tc_de_nghi", "tc_phai_kl"], ["dv_cuv", "so_dv"], ["dv_vi_pham", "so_dv"], ["dv_phai_kl", "dv_vi_pham"], ["dv_da_kl", "dv_phai_kl"], ["dv_de_nghi", "dv_phai_kl"]]'::jsonb, '[]'::jsonb),
('II_KNV', 'II', 'Kiểm tra thực hiện nhiệm vụ kiểm tra, giám sát của tổ chức đảng và UBKT cấp dưới', 'cuoc', 9, '[["khong_ct", "chua_tot"], ["ld_cd", "chua_tot"], ["chua_tot_nv", "chua_tot"], ["ubkt_hd", "chua_tot"], ["bo_may", "chua_tot"]]'::jsonb, '[["so_tc", ["tot", "chua_tot"]]]'::jsonb),
('II_KTHKL', 'II', 'Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới', 'cuoc', 10, '[]'::jsonb, '[["so_tc", ["tot", "chua_tot"]]]'::jsonb),
('II_GSCD', 'II', 'Giám sát chuyên đề', 'cuoc', 11, '[["tc_chuyen_kt", "tc_han_che"], ["dv_cuv", "so_dv"], ["dv_chuyen_kt", "dv_han_che"]]'::jsonb, '[["so_tc", ["tc_tot", "tc_han_che"]], ["so_dv", ["dv_tot", "dv_han_che"]]]'::jsonb),
('II_KL', 'II', 'Thi hành kỷ luật', 'vu_viec', 12, '[["dv_cuv", "dv_kl"]]'::jsonb, '[["tc_kl", ["tc_khien_trach", "tc_canh_cao"]], ["dv_kl", ["dv_khien_trach", "dv_canh_cao", "dv_cach_chuc", "dv_khai_tru"]]]'::jsonb),
('II_XLK', 'II', 'Xử lý khác đối với đảng viên', 'vu_viec', 13, '[]'::jsonb, '[["xlk", ["dinh_chi_dang", "dinh_chi_cap_uy"]]]'::jsonb),
('II_TC', 'II', 'Giải quyết tố cáo', 'vu_viec', 14, '[["tc_dung_vp", "tc_to_dung"], ["tc_phai_kl", "tc_dung_vp"], ["tc_da_kl", "tc_phai_kl"], ["dv_dung_vp", "dv_to_dung"], ["dv_phai_kl", "dv_dung_vp"], ["dv_da_kl", "dv_phai_kl"]]'::jsonb, '[["tc_so", ["tc_rut_don", "tc_chua_co_so", "tc_to_sai", "tc_to_dung"]], ["dv_so", ["dv_rut_don", "dv_chua_co_so", "dv_to_sai", "dv_to_dung"]]]'::jsonb),
('II_KN', 'II', 'Giải quyết khiếu nại kỷ luật đảng', 'vu_viec', 15, '[]'::jsonb, '[["tc_so", ["tc_rut_don", "tc_giu_nguyen", "tc_thay_doi"]], ["tc_thay_doi", ["tc_tang", "tc_giam", "tc_xoa"]], ["dv_so", ["dv_rut_don", "dv_giu_nguyen", "dv_thay_doi"]], ["dv_thay_doi", ["dv_tang", "dv_giam", "dv_xoa"]]]'::jsonb),
('II_TCD', 'II', 'Kiểm tra tài chính đảng về thu chi ngân sách và sản xuất kinh doanh', 'cuoc', 16, '[["tc_vp_chua_kl", "so_tc"], ["tc_vp_phai_kl", "so_tc"], ["tc_vp_da_kl", "tc_vp_phai_kl"], ["dv_vp_da_kl", "dv_vp_phai_kl"]]'::jsonb, '[]'::jsonb),
('II_DP', 'II', 'Kiểm tra tài chính đảng về việc thu, nộp, quản lý và sử dụng đảng phí', 'cuoc', 17, '[["tc_vp_phai_kl", "so_tc"], ["dv_vp_phai_kl", "so_dv_tai_tc"]]'::jsonb, '[]'::jsonb),
('II_XMTS', 'II', 'Xác minh tài sản, thu nhập', 'cuoc', 18, '[["tot", "so_dv"], ["chua_tot", "so_dv"], ["da_kl", "phai_kl"]]'::jsonb, '[]'::jsonb),
('II_DT', 'II', 'Tiếp nhận, xử lý đơn thư phản ánh, tố cáo', 'vu_viec', 19, '[["to_cao", "tong"], ["khieu_nai", "tong"], ["phan_anh", "tong"], ["khac", "tong"]]'::jsonb, '[["tong", ["to_cao", "khieu_nai", "phan_anh", "khac"]]]'::jsonb)
on conflict (ma) do update set phan = excluded.phan, ten = excluded.ten, kieu = excluded.kieu, stt = excluded.stt, le = excluded.le, bang = excluded.bang;
insert into public.tdk_tk_anh_xa (loai, khoa, dong) values
('I_K30', 'so_tc', 9),
('I_K30', 'tc_tot', 10),
('I_K30', 'tc_chua_tot', 11),
('I_K30', 'tc_vi_pham', 12),
('I_K30', 'tc_phai_kl', 13),
('I_K30', 'tc_da_kl', 14),
('I_K30', 'so_dv', 15),
('I_K30', 'dv_cuv', 16),
('I_K30', 'dv_tot', 17),
('I_K30', 'dv_chua_tot', 18),
('I_K30', 'dv_vi_pham', 19),
('I_K30', 'dv_phai_kl', 20),
('I_K30', 'dv_da_kl', 21),
('I_KDH', 'so_tc', 23),
('I_KDH', 'tc_vi_pham', 24),
('I_KDH', 'tc_phai_kl', 25),
('I_KDH', 'tc_da_kl', 26),
('I_KDH', 'tc_de_nghi', 27),
('I_KDH', 'so_dv', 28),
('I_KDH', 'dv_cuv', 29),
('I_KDH', 'dv_vi_pham', 30),
('I_KDH', 'dv_phai_kl', 31),
('I_KDH', 'dv_da_kl', 32),
('I_KDH', 'dv_de_nghi', 33),
('I_GSCD', 'so_tc', 35),
('I_GSCD', 'tc_tot', 36),
('I_GSCD', 'tc_han_che', 37),
('I_GSCD', 'tc_chuyen_kt', 38),
('I_GSCD', 'so_dv', 39),
('I_GSCD', 'dv_cuv', 40),
('I_GSCD', 'dv_tot', 41),
('I_GSCD', 'dv_han_che', 42),
('I_GSCD', 'dv_chuyen_kt', 43),
('I_KL', 'tc_kl', 45),
('I_KL', 'tc_khien_trach', 46),
('I_KL', 'tc_canh_cao', 47),
('I_KL', 'tc_giai_tan', 48),
('I_KL', 'dv_kl', 49),
('I_KL', 'dv_cuv', 50),
('I_KL', 'dv_khien_trach', 51),
('I_KL', 'dv_canh_cao', 52),
('I_KL', 'dv_cach_chuc', 53),
('I_KL', 'dv_khai_tru', 54),
('I_XLK', 'xlk', 55),
('I_XLK', 'dinh_chi_dang', 56),
('I_XLK', 'dinh_chi_cap_uy', 57),
('I_XLK', 'xoa_ten', 58),
('I_TC', 'tc_so', 60),
('I_TC', 'tc_rut_don', 61),
('I_TC', 'tc_chua_co_so', 62),
('I_TC', 'tc_to_sai', 63),
('I_TC', 'tc_to_dung', 64),
('I_TC', 'tc_dung_vp', 65),
('I_TC', 'tc_phai_kl', 66),
('I_TC', 'tc_da_kl', 67),
('I_TC', 'dv_so', 68),
('I_TC', 'dv_rut_don', 69),
('I_TC', 'dv_chua_co_so', 70),
('I_TC', 'dv_to_sai', 71),
('I_TC', 'dv_to_dung', 72),
('I_TC', 'dv_dung_vp', 73),
('I_TC', 'dv_phai_kl', 74),
('I_TC', 'dv_da_kl', 75),
('I_KN', 'tc_so', 77),
('I_KN', 'tc_rut_don', 78),
('I_KN', 'tc_giu_nguyen', 79),
('I_KN', 'tc_thay_doi', 80),
('I_KN', 'tc_tang', 81),
('I_KN', 'tc_giam', 82),
('I_KN', 'tc_xoa', 83),
('I_KN', 'dv_so', 84),
('I_KN', 'dv_rut_don', 85),
('I_KN', 'dv_giu_nguyen', 86),
('I_KN', 'dv_thay_doi', 87),
('I_KN', 'dv_tang', 88),
('I_KN', 'dv_giam', 89),
('I_KN', 'dv_xoa', 90),
('II_KDH', 'so_tc', 93),
('II_KDH', 'tc_vi_pham', 94),
('II_KDH', 'tc_phai_kl', 95),
('II_KDH', 'tc_da_kl', 96),
('II_KDH', 'tc_de_nghi', 97),
('II_KDH', 'so_dv', 98),
('II_KDH', 'dv_cuv', 99),
('II_KDH', 'dv_vi_pham', 100),
('II_KDH', 'dv_phai_kl', 101),
('II_KDH', 'dv_da_kl', 102),
('II_KDH', 'dv_de_nghi', 103),
('II_KNV', 'so_tc', 105),
('II_KNV', 'tot', 106),
('II_KNV', 'chua_tot', 107),
('II_KNV', 'khong_ct', 108),
('II_KNV', 'ld_cd', 109),
('II_KNV', 'chua_tot_nv', 110),
('II_KNV', 'ubkt_hd', 111),
('II_KNV', 'bo_may', 112),
('II_KNV', 'rut_hs', 113),
('II_KNV', 'yc_kiem_diem', 114),
('II_KNV', 'yc_xem_xet_kl', 115),
('II_KNV', 'yc_hoan_thanh', 116),
('II_KTHKL', 'so_tc', 117),
('II_KTHKL', 'tot', 120),
('II_KTHKL', 'chua_tot', 121),
('II_KTHKL', 'dv_bi_kl', 118),
('II_KTHKL', 'tc_bi_kl', 119),
('II_KTHKL', 'dv_kn_tang', 122),
('II_KTHKL', 'tc_kn_tang', 123),
('II_KTHKL', 'dv_kn_giam', 124),
('II_KTHKL', 'tc_kn_giam', 125),
('II_KTHKL', 'dv_kn_xoa', 126),
('II_KTHKL', 'tc_kn_xoa', 127),
('II_GSCD', 'so_tc', 129),
('II_GSCD', 'tc_tot', 130),
('II_GSCD', 'tc_han_che', 131),
('II_GSCD', 'tc_chuyen_kt', 132),
('II_GSCD', 'so_dv', 133),
('II_GSCD', 'dv_cuv', 134),
('II_GSCD', 'dv_tot', 135),
('II_GSCD', 'dv_han_che', 136),
('II_GSCD', 'dv_chuyen_kt', 137),
('II_KL', 'tc_kl', 139),
('II_KL', 'tc_khien_trach', 140),
('II_KL', 'tc_canh_cao', 141),
('II_KL', 'dv_kl', 142),
('II_KL', 'dv_cuv', 143),
('II_KL', 'dv_khien_trach', 144),
('II_KL', 'dv_canh_cao', 145),
('II_KL', 'dv_cach_chuc', 146),
('II_KL', 'dv_khai_tru', 147),
('II_XLK', 'xlk', 148),
('II_XLK', 'dinh_chi_dang', 149),
('II_XLK', 'dinh_chi_cap_uy', 150),
('II_TC', 'tc_so', 152),
('II_TC', 'tc_rut_don', 153),
('II_TC', 'tc_chua_co_so', 154),
('II_TC', 'tc_to_sai', 155),
('II_TC', 'tc_to_dung', 156),
('II_TC', 'tc_dung_vp', 157),
('II_TC', 'tc_phai_kl', 158),
('II_TC', 'tc_da_kl', 159),
('II_TC', 'dv_so', 160),
('II_TC', 'dv_rut_don', 161),
('II_TC', 'dv_chua_co_so', 162),
('II_TC', 'dv_to_sai', 163),
('II_TC', 'dv_to_dung', 164),
('II_TC', 'dv_dung_vp', 165),
('II_TC', 'dv_phai_kl', 166),
('II_TC', 'dv_da_kl', 167),
('II_KN', 'tc_so', 169),
('II_KN', 'tc_rut_don', 170),
('II_KN', 'tc_giu_nguyen', 171),
('II_KN', 'tc_thay_doi', 172),
('II_KN', 'tc_tang', 173),
('II_KN', 'tc_giam', 174),
('II_KN', 'tc_xoa', 175),
('II_KN', 'dv_so', 176),
('II_KN', 'dv_rut_don', 177),
('II_KN', 'dv_giu_nguyen', 178),
('II_KN', 'dv_thay_doi', 179),
('II_KN', 'dv_tang', 180),
('II_KN', 'dv_giam', 181),
('II_KN', 'dv_xoa', 182),
('II_TCD', 'so_tc', 184),
('II_TCD', 'tc_vp_chua_kl', 185),
('II_TCD', 'tc_vp_phai_kl', 186),
('II_TCD', 'tc_vp_da_kl', 187),
('II_TCD', 'dv_vp_chua_kl', 188),
('II_TCD', 'dv_vp_phai_kl', 189),
('II_TCD', 'dv_vp_da_kl', 190),
('II_TCD', 'chuyen_pl', 191),
('II_DP', 'so_tc', 193),
('II_DP', 'tc_vp_phai_kl', 194),
('II_DP', 'so_tien', 195),
('II_DP', 'so_dv_tai_tc', 196),
('II_DP', 'dv_vp_phai_kl', 197),
('II_XMTS', 'so_dv', 200),
('II_XMTS', 'tot', 201),
('II_XMTS', 'chua_tot', 202),
('II_XMTS', 'vp_chua_kl', 203),
('II_XMTS', 'phai_kl', 204),
('II_XMTS', 'da_kl', 205),
('II_XMTS', 'chuyen_kt', 206),
('II_XMTS', 'chuyen_cq', 207),
('II_DT', 'tong', 209),
('II_DT', 'to_cao', 211),
('II_DT', 'khieu_nai', 212),
('II_DT', 'phan_anh', 213),
('II_DT', 'khac', 214),
('II_DT', 'doan_to_cao', 215),
('II_DT', 'doan_khieu_nai', 216)
on conflict (loai, khoa) do update set dong = excluded.dong;

-- Tên dòng mẫu dùng trong nhận xét: bỏ phần dẫn "Kết luận:", "Trong đó:", "Hình thức kỷ luật:", "Kết quả:".
create or replace function tdk_private.tk_nhan(t text)
returns text language sql immutable set search_path = '' as $$
  select regexp_replace(btrim(t), '^(Kết luận:|Trong đó:|Hình thức kỷ luật:|Kết quả:)\s*', '')
$$;
revoke all on function tdk_private.tk_nhan(text) from public, anon, authenticated;

-- ===== THẨM ĐỊNH THÁNG (kết quả chỉ UBKT xem) =====
create or replace function tdk_private.tham_dinh_thang(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  m record;
  r jsonb;
  con text; cha text; cs jsonb;
  v_con numeric; v_cha numeric; v_tong numeric;
  nhan_con text; nhan_cha text; ds text;
  bc record;
  per record;
  i int := 0;
begin
  delete from public.tdk_tk_nhan_xet where bao_cao_id = p_id;
  select * into bc from public.tdk_tk_bao_cao where id = p_id;
  select * into per from public.tdk_periods where id = bc.period_id;

  if per.han_nop is not null and bc.ngay_nop > ((per.han_nop + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh') then
    insert into public.tdk_tk_nhan_xet(bao_cao_id, noi_dung) values (p_id, 'Báo cáo nộp sau hạn.');
  end if;

  for m in
    select x.*, l.ten, l.le, l.bang, row_number() over (partition by x.loai order by x.stt) as thu_tu
    from public.tdk_tk_muc x join public.tdk_tk_loai l on l.ma = x.loai
    where x.bao_cao_id = p_id order by x.stt
  loop
    if not exists (select 1 from jsonb_each_text(m.so_lieu) e where e.value::numeric > 0) then
      insert into public.tdk_tk_nhan_xet(bao_cao_id, muc_id, noi_dung)
      values (p_id, m.id, m.ten || ' (mục ' || m.thu_tu || '): chưa có số liệu.');
      continue;
    end if;
    for r in select value from jsonb_array_elements(m.le) loop
      con := r->>0; cha := r->>1;
      v_con := coalesce((m.so_lieu->>con)::numeric, 0);
      v_cha := coalesce((m.so_lieu->>cha)::numeric, 0);
      if v_con > v_cha then
        select tdk_private.tk_nhan(d.noi_dung) into nhan_con from public.tdk_tk_anh_xa a join public.tdk_tk_dong d on d.dong = a.dong where a.loai = m.loai and a.khoa = con;
        select tdk_private.tk_nhan(d.noi_dung) into nhan_cha from public.tdk_tk_anh_xa a join public.tdk_tk_dong d on d.dong = a.dong where a.loai = m.loai and a.khoa = cha;
        insert into public.tdk_tk_nhan_xet(bao_cao_id, muc_id, noi_dung)
        values (p_id, m.id, m.ten || ' (mục ' || m.thu_tu || '): "' || btrim(nhan_con) || '" (' || v_con || ') lớn hơn "' || btrim(nhan_cha) || '" (' || v_cha || ').');
      end if;
    end loop;
    for r in select value from jsonb_array_elements(m.bang) loop
      cha := r->>0; cs := r->1;
      v_cha := coalesce((m.so_lieu->>cha)::numeric, 0);
      select coalesce(sum(coalesce((m.so_lieu->>c.value)::numeric, 0)), 0) into v_tong from jsonb_array_elements_text(cs) c;
      if v_tong <> v_cha then
        select tdk_private.tk_nhan(d.noi_dung) into nhan_cha from public.tdk_tk_anh_xa a join public.tdk_tk_dong d on d.dong = a.dong where a.loai = m.loai and a.khoa = cha;
        select string_agg('"' || tdk_private.tk_nhan(d.noi_dung) || '"', ', ' order by d.dong) into ds
          from jsonb_array_elements_text(cs) c join public.tdk_tk_anh_xa a on a.loai = m.loai and a.khoa = c.value
          join public.tdk_tk_dong d on d.dong = a.dong;
        insert into public.tdk_tk_nhan_xet(bao_cao_id, muc_id, noi_dung)
        values (p_id, m.id, m.ten || ' (mục ' || m.thu_tu || '): tổng ' || ds || ' (' || v_tong || ') chưa bằng "' || btrim(nhan_cha) || '" (' || v_cha || ').');
      end if;
    end loop;
  end loop;
end $$;

-- ===== NỘP BÁO CÁO THÁNG =====
-- Đơn vị (chi bộ, đảng bộ) nộp không cần tài khoản; báo cáo của Đảng ủy phường, UBKT Đảng ủy phường do UBKT nhập.
create or replace function tdk_private.nop_thang(p jsonb)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_period text := p->>'period_id';
  v_unit text := p->>'unit_id';
  n jsonb := coalesce(p->'nguoi_nop', '{}'::jsonb);
  ds jsonb := coalesce(p->'muc', '[]'::jsonb);
  t jsonb := coalesce(p->'ton', '{}'::jsonb);
  u record; per record;
  e jsonb; kv record;
  l record;
  ma text;
  rid uuid;
  so int;
  v_phan text[];
  v_ton jsonb := '{}'::jsonb;
begin
  select * into per from public.tdk_periods where id = v_period;
  if not found or per.loai <> 'thang' or not per.mo then raise exception 'Kỳ báo cáo không mở.'; end if;
  select * into u from public.tdk_units where id = v_unit;
  if not found or u.bieu not in ('A','B','X') then raise exception 'Không tìm thấy đơn vị.'; end if;
  if u.bieu = 'X' and not tdk_private.is_ubkt() then raise exception 'Không tìm thấy đơn vị.'; end if;

  if u.bieu <> 'X' then
    select value into ma from public.tdk_settings where key = 'ma_nop';
    if coalesce(trim(ma), '') <> '' and coalesce(trim(p->>'ma_nop'), '') <> trim(ma) then
      raise exception 'Mã nộp không đúng.';
    end if;
  end if;
  if length(coalesce(trim(n->>'ho_ten'), '')) < 2 then raise exception 'Chưa nhập họ tên người nộp.'; end if;
  if length(coalesce(trim(n->>'chuc_vu'), '')) < 2 then raise exception 'Chưa nhập chức vụ người nộp.'; end if;

  if jsonb_typeof(ds) <> 'array' then raise exception 'Danh sách không hợp lệ.'; end if;
  so := jsonb_array_length(ds);
  if so > 200 then raise exception 'Quá nhiều mục trong một báo cáo.'; end if;
  v_phan := case u.bieu when 'A' then array['I'] else array['I','II'] end;

  for e in select value from jsonb_array_elements(ds) loop
    if jsonb_typeof(e) <> 'object' or jsonb_typeof(coalesce(e->'so_lieu', '{}'::jsonb)) <> 'object' then
      raise exception 'Mục khai không hợp lệ.';
    end if;
    select * into l from public.tdk_tk_loai x where x.ma = e->>'loai';
    if not found or not (l.phan = any(v_phan)) then raise exception 'Nội dung không thuộc phạm vi báo cáo của đơn vị.'; end if;
    for kv in select key, value from jsonb_each(coalesce(e->'so_lieu', '{}'::jsonb)) loop
      if not exists (select 1 from public.tdk_tk_anh_xa a where a.loai = l.ma and a.khoa = kv.key) then
        raise exception 'Mục khai không hợp lệ.';
      end if;
      if jsonb_typeof(kv.value) <> 'number' or (kv.value)::text::numeric < 0 or (kv.value)::text::numeric > 1000000
         or (kv.key <> 'so_tien' and (kv.value)::text::numeric <> trunc((kv.value)::text::numeric)) then
        raise exception 'Số liệu không hợp lệ.';
      end if;
    end loop;
    if e->>'ngay_vb' is not null and (e->>'ngay_vb' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or not pg_input_is_valid(e->>'ngay_vb', 'date')) then
      raise exception 'Ngày văn bản không hợp lệ.';
    end if;
  end loop;

  -- Số đảng viên phải kê khai tài sản, thu nhập: chỉ phần UBKT.
  if 'II' = any(v_phan) and t ? 'dv_phai_ke_khai' and jsonb_typeof(t->'dv_phai_ke_khai') = 'number' then
    if (t->>'dv_phai_ke_khai')::numeric < 0 or (t->>'dv_phai_ke_khai')::numeric <> trunc((t->>'dv_phai_ke_khai')::numeric) then
      raise exception 'Số liệu không hợp lệ.';
    end if;
    v_ton := jsonb_build_object('dv_phai_ke_khai', (t->>'dv_phai_ke_khai')::int);
  end if;

  perform pg_advisory_xact_lock(hashtextextended('tk|' || v_unit || '|' || v_period, 0));
  select id into rid from public.tdk_tk_bao_cao where unit_id = v_unit and period_id = v_period;
  if rid is not null and exists (select 1 from public.tdk_tk_bao_cao where id = rid and trang_thai = 'dat') then
    raise exception 'Báo cáo đã được Ủy ban Kiểm tra xác nhận. Muốn sửa, liên hệ Ủy ban Kiểm tra.';
  end if;

  insert into public.tdk_tk_bao_cao as b (unit_id, period_id, trang_thai, khong_phat_sinh, ton,
      nguoi_nop, chuc_vu_nguoi_nop, dien_thoai_nguoi_nop, ngay_nop)
  values (v_unit, v_period, 'da_nop', so = 0, v_ton,
      left(trim(n->>'ho_ten'), 200), left(trim(n->>'chuc_vu'), 200), left(n->>'dien_thoai', 30), now())
  on conflict (unit_id, period_id) do update set
      trang_thai = 'da_nop', khong_phat_sinh = excluded.khong_phat_sinh, ton = excluded.ton,
      nguoi_nop = excluded.nguoi_nop, chuc_vu_nguoi_nop = excluded.chuc_vu_nguoi_nop,
      dien_thoai_nguoi_nop = excluded.dien_thoai_nguoi_nop, ngay_nop = now(),
      so_lan_nop = b.so_lan_nop + 1, nguoi_duyet = null, ngay_duyet = null
  returning b.id into rid;

  delete from public.tdk_tk_muc where bao_cao_id = rid;
  insert into public.tdk_tk_muc (bao_cao_id, loai, mo_ta, so_vb, ngay_vb, so_lieu, thong_tin, stt)
  select rid, x.value->>'loai', left(nullif(btrim(x.value->>'mo_ta'), ''), 500), left(nullif(btrim(x.value->>'so_vb'), ''), 100),
      (x.value->>'ngay_vb')::date,
      coalesce((select jsonb_object_agg(k.key, k.value) from jsonb_each(coalesce(x.value->'so_lieu', '{}'::jsonb)) k
                where (k.value)::text::numeric > 0), '{}'::jsonb),
      case when jsonb_typeof(x.value->'thong_tin') = 'object' and length((x.value->'thong_tin')::text) <= 2000
           then x.value->'thong_tin' else '{}'::jsonb end,
      x.ordinality::int
  from jsonb_array_elements(ds) with ordinality as x;

  perform tdk_private.tham_dinh_thang(rid);
  return 'ok';
end $$;

create or replace function public.tdk_nop_thang(p jsonb)
returns text language sql security invoker set search_path = '' as $$ select tdk_private.nop_thang(p) $$;

-- ===== UBKT XÁC NHẬN / TRẢ LẠI =====
create or replace function tdk_private.tk_xac_nhan(p_id uuid, p_dat boolean, p_ly_do text)
returns text
language plpgsql security definer set search_path = '' as $$
declare v_nguoi text;
begin
  if not tdk_private.is_ubkt() then raise exception 'Không có quyền.'; end if;
  if not p_dat and length(coalesce(btrim(p_ly_do), '')) < 3 then raise exception 'Chưa nhập lý do trả lại.'; end if;
  select coalesce(nullif(p.full_name, ''), u.email) into v_nguoi
    from auth.users u left join public.user_profiles p on p.id = u.id where u.id = (select auth.uid());
  update public.tdk_tk_bao_cao set
      trang_thai = case when p_dat then 'dat' else 'tra_lai' end,
      ly_do_tra_lai = case when p_dat then null else left(btrim(p_ly_do), 1000) end,
      nguoi_duyet = left(v_nguoi, 200), ngay_duyet = now()
  where id = p_id;
  if not found then raise exception 'Không tìm thấy báo cáo.'; end if;
  return 'ok';
end $$;

create or replace function public.tdk_tk_xac_nhan(p_id uuid, p_dat boolean, p_ly_do text default null)
returns text language sql security invoker set search_path = '' as $$ select tdk_private.tk_xac_nhan(p_id, p_dat, p_ly_do) $$;

-- ===== SỐ LIỆU ĐẦU KỲ (lũy kế đã nộp UBKT Thành ủy trước khi dùng hệ thống) =====
create or replace function tdk_private.tk_luu_dau_ky(p_nam int, p_den_thang int, p_rows jsonb)
returns int
language plpgsql security definer set search_path = '' as $$
declare v_nguoi text; so int;
begin
  if not tdk_private.is_ubkt() then raise exception 'Không có quyền.'; end if;
  if p_nam not between 2020 and 2100 or p_den_thang not between 0 and 12 then raise exception 'Kỳ không hợp lệ.'; end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 2000 then raise exception 'Số liệu không hợp lệ.'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_rows) r
    where not exists (select 1 from public.tdk_tk_dong d where d.dong = (r.value->>'dong')::int and d.du_lieu)
       or coalesce(r.value->>'cot', '') not in ('D','E','F','G','H','I','J')
       or jsonb_typeof(r.value->'gia_tri') <> 'number' or (r.value->>'gia_tri')::numeric < 0
  ) then raise exception 'Số liệu không hợp lệ.'; end if;
  select coalesce(nullif(p.full_name, ''), u.email) into v_nguoi
    from auth.users u left join public.user_profiles p on p.id = u.id where u.id = (select auth.uid());
  delete from public.tdk_tk_dau_ky where nam = p_nam;
  insert into public.tdk_tk_dau_ky (nam, den_thang, dong, cot, gia_tri, nguoi_nhap)
  select p_nam, p_den_thang, (r.value->>'dong')::int, r.value->>'cot', sum((r.value->>'gia_tri')::numeric), left(v_nguoi, 200)
  from jsonb_array_elements(p_rows) r
  where (r.value->>'gia_tri')::numeric > 0
  group by 3, 4;
  get diagnostics so = row_count;
  -- Ghi nhận đã nhập đầu kỳ kể cả khi toàn số 0.
  if so = 0 then
    insert into public.tdk_tk_dau_ky (nam, den_thang, dong, cot, gia_tri, nguoi_nhap)
    values (p_nam, p_den_thang, (select min(dong) from public.tdk_tk_dong where du_lieu), 'F', 0, left(v_nguoi, 200));
  end if;
  return so;
end $$;

create or replace function public.tdk_tk_luu_dau_ky(p_nam int, p_den_thang int, p_rows jsonb)
returns int language sql security invoker set search_path = '' as $$ select tdk_private.tk_luu_dau_ky(p_nam, p_den_thang, p_rows) $$;

-- ===== SỐ LIỆU LŨY KẾ THEO MẪU =====
-- Lũy kế đến hết tháng p_thang = số đầu kỳ + các báo cáo tháng đã được UBKT xác nhận (sau tháng đầu kỳ).
create or replace function tdk_private.tk_luy_ke(p_nam int, p_thang int)
returns table (dong int, cot text, gia_tri numeric)
language plpgsql stable security definer set search_path = '' as $$
declare v_dau int;
begin
  if not tdk_private.is_ubkt() then raise exception 'Không có quyền.'; end if;
  select coalesce(max(k.den_thang), 0) into v_dau from public.tdk_tk_dau_ky k where k.nam = p_nam;
  return query
  with bc as (
    select b.*, u.cap_tk, extract(month from per.tu_ngay)::int as thang
    from public.tdk_tk_bao_cao b
    join public.tdk_periods per on per.id = b.period_id and per.loai = 'thang'
    join public.tdk_units u on u.id = b.unit_id
    where b.trang_thai = 'dat' and extract(year from per.tu_ngay)::int = p_nam
      and extract(month from per.tu_ngay)::int > v_dau and extract(month from per.tu_ngay)::int <= p_thang
      and u.cap_tk is not null
  ),
  phat_sinh as (
    select a.dong, bc.cap_tk as cot, sum((kv.value)::numeric) as v
    from bc join public.tdk_tk_muc m on m.bao_cao_id = bc.id
    cross join lateral jsonb_each_text(m.so_lieu) kv
    join public.tdk_tk_anh_xa a on a.loai = m.loai and a.khoa = kv.key
    group by 1, 2
  ),
  -- Số liệu thời điểm: báo cáo mới nhất của từng đơn vị; chưa có thì lấy đầu kỳ.
  ton_moi as (
    select distinct on (bc.unit_id) bc.cap_tk as cot, (bc.ton->>'dv_phai_ke_khai')::numeric as v
    from bc where bc.ton ? 'dv_phai_ke_khai'
    order by bc.unit_id, bc.thang desc
  ),
  ton as (select 199 as dong, t.cot, sum(t.v) as v from ton_moi t group by t.cot),
  dau as (
    select k.dong, k.cot, k.gia_tri as v from public.tdk_tk_dau_ky k
    where k.nam = p_nam and not exists (select 1 from ton where ton.dong = k.dong and ton.cot = k.cot)
  ),
  gop as (
    select * from phat_sinh
    union all select * from ton
    union all select * from dau
  )
  select g.dong, g.cot, sum(g.v) from gop g group by g.dong, g.cot;
end $$;

create or replace function public.tdk_tk_luy_ke(p_nam int, p_thang int)
returns table (dong int, cot text, gia_tri numeric)
language sql stable security invoker set search_path = '' as $$ select * from tdk_private.tk_luy_ke(p_nam, p_thang) $$;

revoke all on function tdk_private.tham_dinh_thang(uuid), tdk_private.nop_thang(jsonb), tdk_private.tk_xac_nhan(uuid, boolean, text),
  tdk_private.tk_luu_dau_ky(int, int, jsonb), tdk_private.tk_luy_ke(int, int) from public, anon, authenticated;
revoke all on function public.tdk_nop_thang(jsonb), public.tdk_tk_xac_nhan(uuid, boolean, text),
  public.tdk_tk_luu_dau_ky(int, int, jsonb), public.tdk_tk_luy_ke(int, int) from public, anon, authenticated;
grant execute on function tdk_private.nop_thang(jsonb) to anon, authenticated;
grant execute on function public.tdk_nop_thang(jsonb) to anon, authenticated;
grant execute on function tdk_private.tk_xac_nhan(uuid, boolean, text), tdk_private.tk_luu_dau_ky(int, int, jsonb),
  tdk_private.tk_luy_ke(int, int) to authenticated;
grant execute on function public.tdk_tk_xac_nhan(uuid, boolean, text), public.tdk_tk_luu_dau_ky(int, int, jsonb),
  public.tdk_tk_luy_ke(int, int) to authenticated;
