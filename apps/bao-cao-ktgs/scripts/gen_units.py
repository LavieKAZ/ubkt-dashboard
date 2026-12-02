"""Sinh 04_seed_units.sql va danh sach tai khoan (CSV) tu file dia ban 168."""
import csv, sys, secrets, string, re, json
src, out_sql, out_acc = sys.argv[1], sys.argv[2], sys.argv[3]
rows = list(csv.DictReader(open(src, encoding='utf-8-sig')))
units = []  # (id, ten, nhom, bieu, cap_tren, ma_dang, linh_vuc, tai_khoan, stt)
name_to_id = {}
seen = set()
auto = {'Chi bộ Quân sự phường': 'QS', 'Đảng bộ Công an phường Tân Mỹ': 'CA',
        'Chi bộ Cảnh sát khu vực': 'CA.CB1', 'Chi bộ Tổng hợp - An Ninh': 'CA.CB2',
        'Chi bộ Cảnh sát Phòng chống tội phạm - Cảnh sát Trật tự': 'CA.CB3'}
last_db = None
for i, r in enumerate(rows, 1):
    ten = re.sub(r'\s+', ' ', r['Tên tổ chức đảng (*)']).strip()
    if ten == 'Cty CP SohaFarm': ten = 'Chi bộ Cty CP SohaFarm'
    ma = r['Mã tổ chức đảng'].strip()
    nhom = 'dang_bo' if r['Nhóm đơn vị (*)'].startswith('Đảng bộ') else 'chi_bo'
    if ma:
        uid = ma.replace('79.CS030.', '')
    else:
        uid = auto[ten]
    if uid in seen:
        uid = uid + 'B'
    seen.add(uid)
    if nhom == 'dang_bo':
        last_db = uid
        cap_tren = None
    else:
        ct = r['Đơn vị cấp trên trực tiếp (*)'].strip()
        if '.' in uid:  # chi bo thuoc dang bo: lay theo ma (sua loi Phu My)
            cap_tren = uid.split('.')[0]
        elif ct != 'Đảng bộ phường Tân Mỹ':
            cap_tren = last_db
        else:
            cap_tren = None
    tk = uid.lower().replace('.', '-')
    if cap_tren:
        parent_ten = next(u[1] for u in units if u[0] == cap_tren)
    units.append((uid, ten, nhom, 'B' if nhom == 'dang_bo' else 'A', cap_tren, ma or None, [], tk, i))
extra = [
 ('TM-VP', 'Văn phòng Đảng ủy phường', 'co_quan_tham_muu', 'C', None, None, ['van_phong'], 'tm-vp'),
 ('TM-BXD', 'Ban Xây dựng Đảng Đảng ủy phường', 'co_quan_tham_muu', 'C', None, None, ['to_chuc','tuyen_giao','dan_van'], 'tm-bxd'),
 ('TM-UBKT', 'Cơ quan Ủy ban Kiểm tra Đảng ủy phường', 'co_quan_tham_muu', 'C', None, None, ['kiem_tra'], 'tm-ubkt'),
 ('TM-TTCT', 'Trung tâm Chính trị phường', 'co_quan_tham_muu', 'C', None, None, ['ly_luan'], 'tm-ttct'),
 ('HDND', 'Thường trực Hội đồng nhân dân phường', 'hdnd', 'D', None, None, [], 'hdnd'),
 ('MTTQ', 'Ủy ban Mặt trận Tổ quốc Việt Nam phường', 'mttq', 'E', None, None, [], 'mttq'),
 ('UBKT', 'Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ', 'ubkt', 'X', None, None, [], 'ubkt'),
]
for j, e in enumerate(extra, 1):
    units.append(e + (900 + j,))
def q(v):
    if v is None: return 'null'
    if isinstance(v, list): return "'{" + ','.join(v) + "}'"
    if isinstance(v, int): return str(v)
    return "'" + str(v).replace("'", "''") + "'"
# insert parents first
order = [u for u in units if not u[4]] + [u for u in units if u[4]]
with open(out_sql, 'w', encoding='utf-8') as f:
    f.write('insert into public.tdk_units(id, ten, nhom, bieu, cap_tren, ma_dang, linh_vuc, tai_khoan, stt) values\n')
    f.write(',\n'.join('(' + ','.join(q(x) for x in u) + ')' for u in order))
    f.write('\non conflict (id) do update set ten=excluded.ten, nhom=excluded.nhom, bieu=excluded.bieu, cap_tren=excluded.cap_tren, ma_dang=excluded.ma_dang, linh_vuc=excluded.linh_vuc, tai_khoan=excluded.tai_khoan, stt=excluded.stt;\n')
alpha = 'abcdefghjkmnpqrstuvwxyz23456789'
with open(out_acc, 'w', encoding='utf-8', newline='') as f:
    w = csv.writer(f)
    w.writerow(['stt', 'unit_id', 'ten', 'tai_khoan', 'mat_khau', 'role'])
    for u in sorted(units, key=lambda x: x[8]):
        pw = ''.join(secrets.choice(alpha) for _ in range(10))
        w.writerow([u[8], u[0], u[1], u[7], pw, 'ubkt' if u[0] == 'UBKT' else 'don_vi'])
print(len(units), 'units')
