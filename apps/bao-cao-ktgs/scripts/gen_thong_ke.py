# Sinh khung số liệu kiểm tra, giám sát hằng tháng từ mẫu thống kê của UBKT Thành ủy.
# Nguồn: public/mau/mau-thong-ke-ktgs.xlsx (sheet "Tong hop").
# Đầu ra: src/thongKe/mau.json (giao diện dùng) và in ra câu lệnh SQL nạp danh mục (migration dùng).
# Chạy: python3 scripts/gen_thong_ke.py [--sql]
import json
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
wb = openpyxl.load_workbook(ROOT / 'public/mau/mau-thong-ke-ktgs.xlsx')
ws = wb['Tong hop']

rows = {}
for r in range(7, ws.max_row + 1):
    tt = ws.cell(r, 1).value
    nd = ws.cell(r, 2).value
    if nd is None:
        continue
    rows[r] = {'dong': r, 'tt': (str(tt).strip() if tt not in (None, '') else ''), 'noi_dung': str(nd).rstrip()}


def nhan(dong):
    """Tên ô nhập: lấy nguyên văn dòng mẫu, bỏ phần dẫn "Kết luận:", "Trong đó:", "Hình thức kỷ luật:", "Kết quả:"."""
    t = rows[dong]['noi_dung'].strip()
    for p in ('Kết luận:', 'Trong đó:', 'Hình thức kỷ luật:', 'Kết quả:'):
        if t.startswith(p):
            t = t[len(p):].strip()
    return t[0].upper() + t[1:]


# Mỗi loại mục: một cuộc kiểm tra, giám sát hoặc một vụ việc phát sinh trong tháng.
# nhom: các nhóm ô nhập (khoa -> dòng mẫu). le: (con, cha) con không được lớn hơn cha.
# bang: (cha, [con...]) tổng các con phải bằng cha.
def tc_dv(prefix_rows):
    return prefix_rows

LOAI = []


def loai(ma, phan, ten, nhom, le=(), bang=(), kieu='cuoc', mo_ta=''):
    LOAI.append({'ma': ma, 'phan': phan, 'ten': ten, 'kieu': kieu, 'mo_ta': mo_ta,
                 'nhom': [{'ten': n[0], 'doi_tuong': n[1], 'truong': [{'khoa': k, 'dong': d, 'nhan': nhan(d)} for k, d in n[2]]} for n in nhom],
                 'le': [list(x) for x in le], 'bang': [[c, list(cs)] for c, cs in bang]})


# ===== PHẦN I. KIỂM TRA, GIÁM SÁT CỦA CẤP ỦY CÁC CẤP VÀ CHI BỘ =====
loai('I_K30', 'I', 'Kiểm tra theo Điều 30 Điều lệ Đảng', [
    ('Tổ chức đảng cấp dưới được kiểm tra', 'to_chuc_dang', [('so_tc', 9), ('tc_tot', 10), ('tc_chua_tot', 11), ('tc_vi_pham', 12), ('tc_phai_kl', 13), ('tc_da_kl', 14)]),
    ('Đảng viên được kiểm tra', 'dang_vien', [('so_dv', 15), ('dv_cuv', 16), ('dv_tot', 17), ('dv_chua_tot', 18), ('dv_vi_pham', 19), ('dv_phai_kl', 20), ('dv_da_kl', 21)]),
], le=[('tc_vi_pham', 'tc_chua_tot'), ('tc_phai_kl', 'tc_vi_pham'), ('tc_da_kl', 'tc_phai_kl'),
       ('dv_cuv', 'so_dv'), ('dv_vi_pham', 'dv_chua_tot'), ('dv_phai_kl', 'dv_vi_pham'), ('dv_da_kl', 'dv_phai_kl')],
   bang=[('so_tc', ['tc_tot', 'tc_chua_tot']), ('so_dv', ['dv_tot', 'dv_chua_tot'])])

loai('I_KDH', 'I', 'Kiểm tra khi có dấu hiệu vi phạm', [
    ('Tổ chức đảng được kiểm tra', 'to_chuc_dang', [('so_tc', 23), ('tc_vi_pham', 24), ('tc_phai_kl', 25), ('tc_da_kl', 26), ('tc_de_nghi', 27)]),
    ('Đảng viên được kiểm tra', 'dang_vien', [('so_dv', 28), ('dv_cuv', 29), ('dv_vi_pham', 30), ('dv_phai_kl', 31), ('dv_da_kl', 32), ('dv_de_nghi', 33)]),
], le=[('tc_vi_pham', 'so_tc'), ('tc_phai_kl', 'tc_vi_pham'), ('tc_da_kl', 'tc_phai_kl'), ('tc_de_nghi', 'tc_phai_kl'),
       ('dv_cuv', 'so_dv'), ('dv_vi_pham', 'so_dv'), ('dv_phai_kl', 'dv_vi_pham'), ('dv_da_kl', 'dv_phai_kl'), ('dv_de_nghi', 'dv_phai_kl')])

loai('I_GSCD', 'I', 'Giám sát chuyên đề', [
    ('Tổ chức đảng được giám sát', 'to_chuc_dang', [('so_tc', 35), ('tc_tot', 36), ('tc_han_che', 37), ('tc_chuyen_kt', 38)]),
    ('Đảng viên được giám sát', 'dang_vien', [('so_dv', 39), ('dv_cuv', 40), ('dv_tot', 41), ('dv_han_che', 42), ('dv_chuyen_kt', 43)]),
], le=[('tc_chuyen_kt', 'tc_han_che'), ('dv_cuv', 'so_dv'), ('dv_chuyen_kt', 'dv_han_che')],
   bang=[('so_tc', ['tc_tot', 'tc_han_che']), ('so_dv', ['dv_tot', 'dv_han_che'])])

loai('I_KL', 'I', 'Thi hành kỷ luật', [
    ('Tổ chức đảng bị thi hành kỷ luật', 'to_chuc_dang', [('tc_kl', 45), ('tc_khien_trach', 46), ('tc_canh_cao', 47), ('tc_giai_tan', 48)]),
    ('Đảng viên bị thi hành kỷ luật', 'dang_vien', [('dv_kl', 49), ('dv_cuv', 50), ('dv_khien_trach', 51), ('dv_canh_cao', 52), ('dv_cach_chuc', 53), ('dv_khai_tru', 54)]),
], le=[('dv_cuv', 'dv_kl')],
   bang=[('tc_kl', ['tc_khien_trach', 'tc_canh_cao', 'tc_giai_tan']), ('dv_kl', ['dv_khien_trach', 'dv_canh_cao', 'dv_cach_chuc', 'dv_khai_tru'])],
   kieu='vu_viec')

loai('I_XLK', 'I', 'Xử lý khác đối với đảng viên', [
    ('Xử lý khác đối với đảng viên', 'dang_vien', [('xlk', 55), ('dinh_chi_dang', 56), ('dinh_chi_cap_uy', 57), ('xoa_ten', 58)]),
], bang=[('xlk', ['dinh_chi_dang', 'dinh_chi_cap_uy', 'xoa_ten'])], kieu='vu_viec')

loai('I_TC', 'I', 'Giải quyết tố cáo', [
    ('Giải quyết tố cáo tổ chức đảng', 'to_chuc_dang', [('tc_so', 60), ('tc_rut_don', 61), ('tc_chua_co_so', 62), ('tc_to_sai', 63), ('tc_to_dung', 64), ('tc_dung_vp', 65), ('tc_phai_kl', 66), ('tc_da_kl', 67)]),
    ('Giải quyết tố cáo đảng viên', 'dang_vien', [('dv_so', 68), ('dv_rut_don', 69), ('dv_chua_co_so', 70), ('dv_to_sai', 71), ('dv_to_dung', 72), ('dv_dung_vp', 73), ('dv_phai_kl', 74), ('dv_da_kl', 75)]),
], le=[('tc_dung_vp', 'tc_to_dung'), ('tc_phai_kl', 'tc_dung_vp'), ('tc_da_kl', 'tc_phai_kl'),
       ('dv_dung_vp', 'dv_to_dung'), ('dv_phai_kl', 'dv_dung_vp'), ('dv_da_kl', 'dv_phai_kl')],
   bang=[('tc_so', ['tc_rut_don', 'tc_chua_co_so', 'tc_to_sai', 'tc_to_dung']), ('dv_so', ['dv_rut_don', 'dv_chua_co_so', 'dv_to_sai', 'dv_to_dung'])],
   kieu='vu_viec')

loai('I_KN', 'I', 'Giải quyết khiếu nại kỷ luật đảng', [
    ('Giải quyết khiếu nại kỷ luật tổ chức đảng', 'to_chuc_dang', [('tc_so', 77), ('tc_rut_don', 78), ('tc_giu_nguyen', 79), ('tc_thay_doi', 80), ('tc_tang', 81), ('tc_giam', 82), ('tc_xoa', 83)]),
    ('Giải quyết khiếu nại kỷ luật đảng viên', 'dang_vien', [('dv_so', 84), ('dv_rut_don', 85), ('dv_giu_nguyen', 86), ('dv_thay_doi', 87), ('dv_tang', 88), ('dv_giam', 89), ('dv_xoa', 90)]),
], bang=[('tc_so', ['tc_rut_don', 'tc_giu_nguyen', 'tc_thay_doi']), ('tc_thay_doi', ['tc_tang', 'tc_giam', 'tc_xoa']),
         ('dv_so', ['dv_rut_don', 'dv_giu_nguyen', 'dv_thay_doi']), ('dv_thay_doi', ['dv_tang', 'dv_giam', 'dv_xoa'])],
   kieu='vu_viec')

# ===== PHẦN II. KIỂM TRA, GIÁM SÁT CỦA UBKT CÁC CẤP =====
loai('II_KDH', 'II', 'Kiểm tra khi có dấu hiệu vi phạm', [
    ('Tổ chức đảng được kiểm tra', 'to_chuc_dang', [('so_tc', 93), ('tc_vi_pham', 94), ('tc_phai_kl', 95), ('tc_da_kl', 96), ('tc_de_nghi', 97)]),
    ('Đảng viên được kiểm tra', 'dang_vien', [('so_dv', 98), ('dv_cuv', 99), ('dv_vi_pham', 100), ('dv_phai_kl', 101), ('dv_da_kl', 102), ('dv_de_nghi', 103)]),
], le=[('tc_vi_pham', 'so_tc'), ('tc_phai_kl', 'tc_vi_pham'), ('tc_da_kl', 'tc_phai_kl'), ('tc_de_nghi', 'tc_phai_kl'),
       ('dv_cuv', 'so_dv'), ('dv_vi_pham', 'so_dv'), ('dv_phai_kl', 'dv_vi_pham'), ('dv_da_kl', 'dv_phai_kl'), ('dv_de_nghi', 'dv_phai_kl')])

loai('II_KNV', 'II', 'Kiểm tra thực hiện nhiệm vụ kiểm tra, giám sát của tổ chức đảng và UBKT cấp dưới', [
    ('Tổ chức đảng được kiểm tra', 'to_chuc_dang', [('so_tc', 105), ('tot', 106), ('chua_tot', 107), ('khong_ct', 108), ('ld_cd', 109), ('chua_tot_nv', 110), ('ubkt_hd', 111), ('bo_may', 112)]),
    ('Vụ việc bị cấp kiểm tra', 'vu_viec', [('rut_hs', 113), ('yc_kiem_diem', 114), ('yc_xem_xet_kl', 115), ('yc_hoan_thanh', 116)]),
], le=[('khong_ct', 'chua_tot'), ('ld_cd', 'chua_tot'), ('chua_tot_nv', 'chua_tot'), ('ubkt_hd', 'chua_tot'), ('bo_may', 'chua_tot')],
   bang=[('so_tc', ['tot', 'chua_tot'])])

loai('II_KTHKL', 'II', 'Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới', [
    ('Tổ chức đảng cấp dưới được kiểm tra', 'to_chuc_dang', [('so_tc', 117), ('tot', 120), ('chua_tot', 121)]),
    ('Đối tượng bị kỷ luật trong mốc thời gian kiểm tra', 'vu_viec', [('dv_bi_kl', 118), ('tc_bi_kl', 119)]),
    ('Kiến nghị thay đổi hình thức kỷ luật', 'vu_viec', [('dv_kn_tang', 122), ('tc_kn_tang', 123), ('dv_kn_giam', 124), ('tc_kn_giam', 125), ('dv_kn_xoa', 126), ('tc_kn_xoa', 127)]),
], bang=[('so_tc', ['tot', 'chua_tot'])])

loai('II_GSCD', 'II', 'Giám sát chuyên đề', [
    ('Tổ chức đảng được giám sát', 'to_chuc_dang', [('so_tc', 129), ('tc_tot', 130), ('tc_han_che', 131), ('tc_chuyen_kt', 132)]),
    ('Đảng viên được giám sát', 'dang_vien', [('so_dv', 133), ('dv_cuv', 134), ('dv_tot', 135), ('dv_han_che', 136), ('dv_chuyen_kt', 137)]),
], le=[('tc_chuyen_kt', 'tc_han_che'), ('dv_cuv', 'so_dv'), ('dv_chuyen_kt', 'dv_han_che')],
   bang=[('so_tc', ['tc_tot', 'tc_han_che']), ('so_dv', ['dv_tot', 'dv_han_che'])])

loai('II_KL', 'II', 'Thi hành kỷ luật', [
    ('Tổ chức đảng bị thi hành kỷ luật', 'to_chuc_dang', [('tc_kl', 139), ('tc_khien_trach', 140), ('tc_canh_cao', 141)]),
    ('Đảng viên bị thi hành kỷ luật', 'dang_vien', [('dv_kl', 142), ('dv_cuv', 143), ('dv_khien_trach', 144), ('dv_canh_cao', 145), ('dv_cach_chuc', 146), ('dv_khai_tru', 147)]),
], le=[('dv_cuv', 'dv_kl')],
   bang=[('tc_kl', ['tc_khien_trach', 'tc_canh_cao']), ('dv_kl', ['dv_khien_trach', 'dv_canh_cao', 'dv_cach_chuc', 'dv_khai_tru'])],
   kieu='vu_viec')

loai('II_XLK', 'II', 'Xử lý khác đối với đảng viên', [
    ('Xử lý khác đối với đảng viên', 'dang_vien', [('xlk', 148), ('dinh_chi_dang', 149), ('dinh_chi_cap_uy', 150)]),
], bang=[('xlk', ['dinh_chi_dang', 'dinh_chi_cap_uy'])], kieu='vu_viec')

loai('II_TC', 'II', 'Giải quyết tố cáo', [
    ('Giải quyết tố cáo tổ chức đảng', 'to_chuc_dang', [('tc_so', 152), ('tc_rut_don', 153), ('tc_chua_co_so', 154), ('tc_to_sai', 155), ('tc_to_dung', 156), ('tc_dung_vp', 157), ('tc_phai_kl', 158), ('tc_da_kl', 159)]),
    ('Giải quyết tố cáo đảng viên', 'dang_vien', [('dv_so', 160), ('dv_rut_don', 161), ('dv_chua_co_so', 162), ('dv_to_sai', 163), ('dv_to_dung', 164), ('dv_dung_vp', 165), ('dv_phai_kl', 166), ('dv_da_kl', 167)]),
], le=[('tc_dung_vp', 'tc_to_dung'), ('tc_phai_kl', 'tc_dung_vp'), ('tc_da_kl', 'tc_phai_kl'),
       ('dv_dung_vp', 'dv_to_dung'), ('dv_phai_kl', 'dv_dung_vp'), ('dv_da_kl', 'dv_phai_kl')],
   bang=[('tc_so', ['tc_rut_don', 'tc_chua_co_so', 'tc_to_sai', 'tc_to_dung']), ('dv_so', ['dv_rut_don', 'dv_chua_co_so', 'dv_to_sai', 'dv_to_dung'])],
   kieu='vu_viec')

loai('II_KN', 'II', 'Giải quyết khiếu nại kỷ luật đảng', [
    ('Khiếu nại kỷ luật tổ chức đảng', 'to_chuc_dang', [('tc_so', 169), ('tc_rut_don', 170), ('tc_giu_nguyen', 171), ('tc_thay_doi', 172), ('tc_tang', 173), ('tc_giam', 174), ('tc_xoa', 175)]),
    ('Khiếu nại kỷ luật đảng viên', 'dang_vien', [('dv_so', 176), ('dv_rut_don', 177), ('dv_giu_nguyen', 178), ('dv_thay_doi', 179), ('dv_tang', 180), ('dv_giam', 181), ('dv_xoa', 182)]),
], bang=[('tc_so', ['tc_rut_don', 'tc_giu_nguyen', 'tc_thay_doi']), ('tc_thay_doi', ['tc_tang', 'tc_giam', 'tc_xoa']),
         ('dv_so', ['dv_rut_don', 'dv_giu_nguyen', 'dv_thay_doi']), ('dv_thay_doi', ['dv_tang', 'dv_giam', 'dv_xoa'])],
   kieu='vu_viec')

loai('II_TCD', 'II', 'Kiểm tra tài chính đảng về thu chi ngân sách và sản xuất kinh doanh', [
    ('Tổ chức đảng được kiểm tra', 'to_chuc_dang', [('so_tc', 184), ('tc_vp_chua_kl', 185), ('tc_vp_phai_kl', 186), ('tc_vp_da_kl', 187)]),
    ('Đảng viên', 'dang_vien', [('dv_vp_chua_kl', 188), ('dv_vp_phai_kl', 189), ('dv_vp_da_kl', 190), ('chuyen_pl', 191)]),
], le=[('tc_vp_chua_kl', 'so_tc'), ('tc_vp_phai_kl', 'so_tc'), ('tc_vp_da_kl', 'tc_vp_phai_kl'), ('dv_vp_da_kl', 'dv_vp_phai_kl')])

loai('II_DP', 'II', 'Kiểm tra tài chính đảng về việc thu, nộp, quản lý và sử dụng đảng phí', [
    ('Tổ chức đảng được kiểm tra', 'to_chuc_dang', [('so_tc', 193), ('tc_vp_phai_kl', 194), ('so_tien', 195)]),
    ('Đảng viên', 'dang_vien', [('so_dv_tai_tc', 196), ('dv_vp_phai_kl', 197)]),
], le=[('tc_vp_phai_kl', 'so_tc'), ('dv_vp_phai_kl', 'so_dv_tai_tc')])

loai('II_XMTS', 'II', 'Xác minh tài sản, thu nhập', [
    ('Đảng viên được xác minh tài sản, thu nhập', 'dang_vien', [('so_dv', 200), ('tot', 201), ('chua_tot', 202), ('vp_chua_kl', 203), ('phai_kl', 204), ('da_kl', 205), ('chuyen_kt', 206), ('chuyen_cq', 207)]),
], le=[('tot', 'so_dv'), ('chua_tot', 'so_dv'), ('da_kl', 'phai_kl')])

loai('II_DT', 'II', 'Tiếp nhận, xử lý đơn thư phản ánh, tố cáo', [
    ('Đơn thư tiếp nhận', 'vu_viec', [('tong', 209), ('to_cao', 211), ('khieu_nai', 212), ('phan_anh', 213), ('khac', 214)]),
    ('Thành lập đoàn giải quyết', 'vu_viec', [('doan_to_cao', 215), ('doan_khieu_nai', 216)]),
], le=[('to_cao', 'tong'), ('khieu_nai', 'tong'), ('phan_anh', 'tong'), ('khac', 'tong')], bang=[('tong', ['to_cao', 'khieu_nai', 'phan_anh', 'khac'])], kieu='vu_viec')

# Dòng số liệu thời điểm (không cộng dồn theo tháng, lấy số mới nhất).
TON = [199]

# Dòng có số liệu (được ghi số vào tệp xuất, kể cả số 0).
du_lieu = sorted({t['dong'] for l in LOAI for n in l['nhom'] for t in n['truong']} | set(TON))
mau = {
    'nguon': 'Biểu thống kê tình hình thực hiện nhiệm vụ kiểm tra, giám sát và kỷ luật Đảng (mẫu UBKT Thành ủy)',
    'cot': {'F': 'Cấp trên trực tiếp cơ sở và tương đương', 'G': 'Đảng ủy cơ sở', 'H': 'Đảng ủy bộ phận', 'I': 'Chi bộ cơ sở', 'J': 'Chi bộ trực thuộc'},
    'dong': [dict(rows[r], du_lieu=(r in du_lieu), ton=(r in TON)) for r in sorted(rows)],
    'loai': LOAI,
    'ton': [{'khoa': 'dv_phai_ke_khai', 'dong': 199, 'nhan': nhan(199), 'phan': 'II'}],
}

# Kiểm tra: mỗi dòng dữ liệu chỉ thuộc một ô nhập
seen = {}
for l in LOAI:
    for n in l['nhom']:
        for t in n['truong']:
            assert t['dong'] not in seen, (t, seen.get(t['dong']))
            seen[t['dong']] = (l['ma'], t['khoa'])
    keys = {t['khoa'] for n in l['nhom'] for t in n['truong']}
    for a, b in l['le']:
        assert a in keys and b in keys, (l['ma'], a, b)
    for c, cs in l['bang']:
        assert c in keys and all(x in keys for x in cs), (l['ma'], c)

(ROOT / 'src/thongKe/mau.json').write_text(json.dumps(mau, ensure_ascii=False, indent=1), encoding='utf-8')

if '--sql' in sys.argv:
    def q(s):
        return "'" + str(s).replace("'", "''") + "'"
    out = ['-- Sinh bằng scripts/gen_thong_ke.py, không sửa tay.']
    out.append('insert into public.tdk_tk_dong (dong, tt, noi_dung, du_lieu, ton) values')
    out.append(',\n'.join(f"({d['dong']}, {q(d['tt'])}, {q(d['noi_dung'].strip())}, {str(d['du_lieu']).lower()}, {str(d['ton']).lower()})" for d in mau['dong']))
    out.append('on conflict (dong) do update set tt = excluded.tt, noi_dung = excluded.noi_dung, du_lieu = excluded.du_lieu, ton = excluded.ton;')
    out.append('insert into public.tdk_tk_loai (ma, phan, ten, kieu, stt, le, bang) values')
    out.append(',\n'.join(f"({q(l['ma'])}, {q(l['phan'])}, {q(l['ten'])}, {q(l['kieu'])}, {i + 1}, {q(json.dumps(l['le']))}::jsonb, {q(json.dumps(l['bang'], ensure_ascii=False))}::jsonb)" for i, l in enumerate(LOAI)))
    out.append('on conflict (ma) do update set phan = excluded.phan, ten = excluded.ten, kieu = excluded.kieu, stt = excluded.stt, le = excluded.le, bang = excluded.bang;')
    out.append('insert into public.tdk_tk_anh_xa (loai, khoa, dong) values')
    out.append(',\n'.join(f"({q(l['ma'])}, {q(t['khoa'])}, {t['dong']})" for l in LOAI for n in l['nhom'] for t in n['truong']))
    out.append('on conflict (loai, khoa) do update set dong = excluded.dong;')
    print('\n'.join(out))
print('dong du lieu:', len(du_lieu), 'loai:', len(LOAI), file=sys.stderr)
