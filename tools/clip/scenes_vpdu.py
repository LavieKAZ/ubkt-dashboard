import os, re
from engine import Scene, box, frames_of, META, media_duration

AUDIO = os.environ["CLIP_AUDIO"]            # thư mục chứa 1-01.mp3 …
TXT = open(os.environ["CLIP_SCRIPT"], encoding="utf-8").read()   # tệp lời đọc
PARA = dict(re.findall(r"\[(\d-\d\d)\]\n(.+)", TXT))
def dur(sid):
    return media_duration(os.path.join(AUDIO, f"{sid}.mp3"))
def S(sid):
    return Scene(sid, dur(sid), PARA[sid])
def C(b):  # tâm hộp
    x, y, w, h = b; return x + w / 2, y + h / 2
def last(seq): return frames_of(seq)[-1]

TYPE_OPTS = ["Chọn loại nhiệm vụ", "Có thời hạn", "Thường xuyên"]
UNIT_OPTS = ["Chọn đơn vị chủ trì", "Ban Xây dựng Đảng", "Ban Chỉ huy Quân sự (BCHQS)", "Đảng ủy - BCH Công an phường",
             "Hội đồng nhân dân (HĐND)", "Ủy ban MTTQ Việt Nam phường (MTTQ)"]
FINAL_OPTS = ["Chưa thẩm định", "Đang xử lý", "Hoàn thành", "Trễ hạn", "Tạm dừng", "Không hoàn thành"]
FILTER_OPTS = ["Tất cả thẩm định"] + FINAL_OPTS

def title(sid, kicker, lines, sub, foot="Hệ thống kiểm tra, giám sát trên dữ liệu · Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ"):
    s = S(sid); s.kind = "title"; s.title = dict(kicker=kicker, title=lines, sub=sub, foot=foot); return s

def clip1():
    out = [title("1-01", "HƯỚNG DẪN NHẬP LIỆU · PHẦN 1", ["Thêm nhiệm vụ từ", "Thông báo kết luận"], "Dành cho chuyên viên Văn phòng Đảng ủy")]

    # 1-02 Đăng nhập, mở biểu mẫu
    s = S("1-02"); s.step = "Đăng nhập và mở biểu mẫu"
    lb = META["c1_login0"]["boxes"]
    tsub = s.T("Tại thanh") - 0.9; tnav = s.T("chọn mục Nhiệm vụ") + 0.2; tadd = s.T("Bấm nút Thêm") + 0.6; tone = s.T("rồi chọn Nhập") + 0.7
    s.base = [dict(t=0, shot="c1_login0"), dict(t=0.6, t1=1.9, seq="c1_user"), dict(t=2.1, t1=3.0, seq="c1_pass"),
              dict(t=tsub + 0.25, shot="c1_dash"), dict(t=tnav + 0.3, shot="c1_tasks"), dict(t=tadd + 0.3, shot="c1_chooser"),
              dict(t=tone + 0.3, shot="c1_form0")]
    s.cam = [(0, 1.55, 960, 500), (tsub, 1.55, 960, 500), (tsub + 0.3, 1.0, 960, 540)]
    nav = C(box("c1_dash", "nav_tasks")); add = C(box("c1_tasks", "add")); one = C(box("c1_chooser", "single"))
    s.cursor = [(0.2, 1000, 640), (0.5, *C(lb["user"])), (2.0, *C(lb["pass"])), (3.0, *C(lb["submit"])), (tsub, *C(lb["submit"])),
                (tnav - 0.6, *nav), (tadd - 0.6, *add), (tone - 0.6, *one), (s.dur, *one)]
    s.clicks = [(0.5, *C(lb["user"])), (2.05, *C(lb["pass"])), (tsub - 0.1, *C(lb["submit"])), (tnav, *nav), (tadd, *add), (tone, *one)]
    s.hl = [dict(t0=tnav - 0.7, t1=tnav + 0.3, box=box("c1_dash", "nav_tasks"), pad=6, dim=False),
            dict(t0=tadd - 0.7, t1=tadd + 0.3, box=box("c1_tasks", "add"), pad=6, dim=False),
            dict(t0=tone - 0.8, t1=tone + 0.3, box=[533, 482, 418, 224], pad=4, dim=False)]
    out.append(s)

    # 1-03 Số ký hiệu
    s = S("1-03"); s.step = "Bước 1 · Số, ký hiệu văn bản"
    doc = box("c1_form0", "doc"); tv = s.T("Ví dụ") + 0.2
    s.base = [dict(t=0, shot="c1_form0"), dict(t=tv, t1=tv + 2.6, seq="c1_doc")]
    s.cam = [(0, 1.0, 960, 540), (0.9, 1.75, 900, 300)]
    s.cursor = [(0, 1200, 600), (0.9, *C(doc))]
    s.clicks = [(1.0, *C(doc))]
    s.hl = [dict(t0=1.0, t1=s.dur, box=doc)]
    s.callouts = [dict(t0=tv - 0.5, t1=s.dur, text="Nhập đúng số, ký hiệu như trên văn bản", box=doc, side="below")]
    out.append(s)

    # 1-04 Loại nhiệm vụ, thời hạn
    s = S("1-04"); s.step = "Bước 2 · Loại nhiệm vụ và thời hạn"
    ty = box("c1_form0", "type"); dl = box("c1_form0", "deadline")
    tco = s.T("Chọn Có thời hạn"); tdl = s.T("rồi nhập thời hạn"); ttx = s.T("Chọn Thường xuyên"); tnt = s.T("Nhiệm vụ thường xuyên không")
    s.base = [dict(t=0, shot=last("c1_doc")), dict(t=tco + 0.9, shot="c1_type_co"), dict(t=tdl + 0.4, t1=tdl + 2.4, seq="c1_dl"),
              dict(t=ttx + 0.9, shot="c1_type_tx")]
    s.cam = [(0, 1.75, 900, 300), (0.8, 1.6, 960, 260)]
    s.dropdowns = [dict(t0=tco - 0.1, t1=tco + 0.9, box=ty, options=TYPE_OPTS, hi=[(tco - 0.1, 0), (tco + 0.4, 1)]),
                   dict(t0=ttx - 0.1, t1=ttx + 0.9, box=ty, options=TYPE_OPTS, hi=[(ttx - 0.1, 1), (ttx + 0.4, 2)])]
    o1 = (ty[0] + 120, ty[1] + ty[3] + 4 + 6 + 40 + 20); o2 = (ty[0] + 120, ty[1] + ty[3] + 4 + 6 + 80 + 20)
    s.cursor = [(0, *C(box("c1_form0", "doc"))), (tco - 0.4, *C(ty)), (tco + 0.4, *o1), (tdl, *C(dl)), (ttx - 0.4, *C(ty)), (ttx + 0.4, *o2), (s.dur, *o2)]
    s.clicks = [(tco - 0.15, *C(ty)), (tco + 0.85, *o1), (tdl + 0.25, *C(dl)), (ttx - 0.15, *C(ty)), (ttx + 0.85, *o2)]
    s.hl = [dict(t0=tco - 0.6, t1=tdl, box=ty), dict(t0=tdl, t1=ttx - 0.6, box=dl), dict(t0=ttx - 0.6, t1=s.dur, box=[dl[0], ty[1], ty[0] + ty[2] - dl[0], dl[1] + dl[3] - ty[1]])]
    s.callouts = [dict(t0=tco + 1.0, t1=tdl + 0.1, text="Có thời hạn: văn bản ghi rõ thời gian hoàn thành", box=ty, side="below"),
                  dict(t0=tdl + 0.2, t1=ttx - 0.5, text="Nhập theo dạng ngày/tháng/năm", box=dl, side="below"),
                  dict(t0=tnt - 0.2, t1=s.dur, text="Thường xuyên: không có thời hạn, thẩm định theo từng tháng", box=dl, side="below", maxw=620)]
    out.append(s)

    # 1-05 Nội dung kết luận
    s = S("1-05"); s.step = "Bước 3 · Nội dung kết luận"
    cc = box("c1_form0", "concl")
    s.base = [dict(t=0, shot="c1_type_back"), dict(t=1.1, t1=5.6, seq="c1_concl")]
    s.cam = [(0, 1.6, 960, 260), (0.8, 1.45, 960, 420)]
    s.cursor = [(0, *C(dl)), (0.8, cc[0] + 60, cc[1] + 30)]
    s.clicks = [(0.95, cc[0] + 60, cc[1] + 30)]
    s.hl = [dict(t0=0.9, t1=s.dur, box=cc)]
    s.callouts = [dict(t0=s.T("Mỗi lần nhập") - 0.2, t1=s.dur, text="Mỗi lần nhập là một nhiệm vụ", box=cc, side="below")]
    out.append(s)

    # 1-06 Đơn vị
    s = S("1-06"); s.step = "Bước 4 · Đơn vị thực hiện"
    un = box("c1_form0", "unit"); rl = box("c1_form0", "result_label"); tr = s.T("Ô Kết quả")
    s.base = [dict(t=0, shot=last("c1_concl")), dict(t=2.4, shot="c1_unit")]
    s.cam = [(0, 1.45, 960, 420), (0.8, 1.45, 960, 560), (tr - 0.3, 1.45, 960, 560), (tr + 0.5, 1.45, 960, 640)]
    o = (un[0] + 140, un[1] + un[3] + 10 + 40 + 20)
    s.dropdowns = [dict(t0=1.1, t1=2.4, box=un, options=UNIT_OPTS, hi=[(1.1, 0), (1.7, 1)])]
    s.cursor = [(0, cc[0] + 60, cc[1] + 30), (0.9, *C(un)), (1.7, *o), (tr - 0.5, *o), (tr + 0.3, rl[0] + rl[2] - 60, rl[1] + 10)]
    s.clicks = [(1.0, *C(un)), (2.35, *o)]
    s.hl = [dict(t0=0.8, t1=tr - 0.2, box=un), dict(t0=tr - 0.1, t1=s.dur, box=rl)]
    s.callouts = [dict(t0=2.7, t1=tr - 0.3, text="Đơn vị chủ trì được giao nhiệm vụ", box=un, side="below"),
                  dict(t0=tr + 0.4, t1=s.dur, text="Không bắt buộc: đơn vị báo cáo trong Nhật ký tiến độ", box=rl, side="below", maxw=640)]
    out.append(s)

    # 1-07 Lưu
    s = S("1-07"); s.step = "Bước 5 · Lưu nhiệm vụ"
    sv = box("c1_form0", "save"); sm = box("c1_form0", "savemore")
    t1 = s.T("bấm Lưu nhiệm vụ"); t2 = s.T("bấm Lưu và thêm"); t3 = s.T("Hệ thống giữ lại")
    s.base = [dict(t=0, shot="c1_unit"), dict(t=t3 - 0.2, shot="c1_savedmore")]
    s.cam = [(0, 1.45, 960, 640), (0.8, 1.6, 1060, 740), (t3 - 0.4, 1.6, 1060, 740), (t3 + 0.3, 1.6, 900, 260)]
    s.cursor = [(0, rl[0] + rl[2] - 60, rl[1] + 10), (t1 - 0.2, *C(sv)), (t2 - 0.2, *C(sm)), (t3 + 0.2, *C(sm)), (t3 + 0.9, 800, 195)]
    s.clicks = [(t3 - 0.45, *C(sm))]
    s.hl = [dict(t0=t1 - 0.4, t1=t2 - 0.4, box=sv), dict(t0=t2 - 0.3, t1=t3 - 0.3, box=sm), dict(t0=t3 + 0.4, t1=s.dur, box=box("c1_form0", "doc"))]
    s.callouts = [dict(t0=t1 + 0.2, t1=t2 - 0.4, text="Văn bản có một nhiệm vụ", box=sv, side="above"),
                  dict(t0=t2 + 0.2, t1=t3 - 0.3, text="Văn bản có nhiều nhiệm vụ", box=sm, side="above"),
                  dict(t0=t3 + 0.5, t1=s.dur, text="Số văn bản được giữ lại để nhập nhiệm vụ kế tiếp", box=box("c1_form0", "doc"), side="below")]
    out.append(s)

    # 1-08 Kiểm tra
    s = S("1-08"); s.step = "Kiểm tra trước khi lưu"
    tdup = s.T("Trường hợp số văn bản"); tcont = s.T("bấm Tiếp tục")
    dup = box("c1_dup", "dup"); cont = box("c1_dup", "dup_continue")
    s.base = [dict(t=0, shot="c1_errors"), dict(t=tdup - 0.15, shot="c1_dup")]
    s.cam = [(0, 1.0, 960, 540), (0.7, 1.35, 960, 400), (tdup - 0.3, 1.35, 960, 400), (tdup + 0.4, 1.45, 960, 800)]
    s.hl = [dict(t0=0.8, t1=tdup - 0.3, box=[573, 140, 774, 105]), dict(t0=tdup + 0.3, t1=tcont, box=dup)]
    s.callouts = [dict(t0=1.0, t1=tdup - 0.3, text="Lỗi hiện ngay dưới ô cần bổ sung", box=[573, 140, 774, 105], side="right", maxw=420),
                  dict(t0=tdup + 0.6, t1=tcont, text="Đối chiếu để tránh nhập trùng", box=dup, side="above")]
    s.cursor = [(tdup, 1250, 760), (tcont - 0.2, *C(cont)), (s.dur, *C(cont))]
    s.clicks = [(tcont + 0.9, *C(cont))]
    s.hl.append(dict(t0=tcont, t1=s.dur, box=cont, pad=6))
    out.append(s)

    # 1-09 Sau khi lưu
    s = S("1-09"); s.step = "Sau khi lưu"
    nr = box("c1_table", "newrow"); tdash = s.T("được tính vào"); tnote = s.T("Lưu ý")
    s.base = [dict(t=0, shot="c1_table"), dict(t=tdash - 0.2, shot="c1_dash_after"), dict(t=tnote - 0.2, shot="c1_table")]
    s.cam = [(0, 1.0, 960, 540), (0.6, 1.3, 760, 760), (tdash - 0.4, 1.3, 760, 760), (tdash, 1.0, 960, 540), (tdash + 0.6, 1.25, 980, 560),
             (tnote - 0.4, 1.25, 980, 560), (tnote, 1.0, 960, 540)]
    s.hl = [dict(t0=0.6, t1=tdash - 0.3, box=nr), dict(t0=tdash + 0.5, t1=tnote - 0.3, box=[100, 476, 590, 106]),
            dict(t0=tdash + 0.9, t1=tnote - 0.3, box=[1309, 600, 586, 106], dim=False)]
    s.notices = [dict(t0=tnote + 0.1, t1=s.dur, title="Lưu ý trước khi bấm lưu",
                      lines=["Sau khi lưu, Văn phòng Đảng ủy không sửa được số văn bản, nội dung, đơn vị và thời hạn.",
                             "Phát hiện sai sót: đề nghị báo Ủy ban Kiểm tra để điều chỉnh."])]
    out.append(s)

    out.append(title("1-10", "PHẦN TIẾP THEO", ["Thẩm định kết quả", "nhiệm vụ"], "Hướng dẫn nhập liệu · Phần 2"))
    return out

def clip2():
    out = [title("2-01", "HƯỚNG DẪN NHẬP LIỆU · PHẦN 2", ["Thẩm định kết quả", "nhiệm vụ"], "Dành cho chuyên viên Văn phòng Đảng ủy")]

    s = S("2-02"); s.step = "Kết quả thẩm định và Tổng quan"
    s.base = [dict(t=0, shot="c2_dash")]
    s.cam = [(0, 1.0, 960, 540), (1.0, 1.18, 1000, 560)]
    th = s.T("hoàn thành,"); td = s.T("đang xử lý"); tl = s.T("trễ hạn"); tself = s.T("Tự đánh giá")
    s.hl = [dict(t0=0.6, t1=th - 0.2, box=[300, 95, 270, 40], pad=6), dict(t0=th - 0.2, t1=td - 0.1, box=[705, 476, 586, 106]),
            dict(t0=td - 0.1, t1=tl - 0.1, box=[1309, 476, 586, 106]), dict(t0=tl - 0.1, t1=s.dur, box=[705, 600, 586, 106])]
    s.callouts = [dict(t0=0.8, t1=th - 0.2, text="Số liệu tính theo kết quả thẩm định của VPĐU", box=[300, 95, 270, 40], side="below"),
                  dict(t0=tself, t1=s.dur, text="Tự đánh giá của đơn vị chỉ để tham khảo", box=[705, 600, 586, 106], side="below")]
    out.append(s)

    s = S("2-03"); s.step = "Bước 1 · Lọc nhiệm vụ cần thẩm định"
    fs = box("c2_tasks", "fsum"); fsel = box("c2_filter_open", "fsel")
    tf = s.T("bấm biểu tượng lọc") + 0.5; tc = s.T("chọn Chưa thẩm định"); ttab = s.T("chọn thẻ tên đơn vị") + 0.6
    tabb = [280, 1030, 169, 40]
    o = (fsel[0] + 90, fsel[1] + fsel[3] + 10 + 40 + 20)
    s.base = [dict(t=0, shot="c2_tasks"), dict(t=tf + 0.25, shot="c2_filter_open"), dict(t=tc + 1.3, shot="c2_filtered"), dict(t=ttab + 0.3, shot="c2_tab")]
    s.cam = [(0, 1.0, 960, 540), (0.8, 1.5, 1450, 520), (tc + 1.4, 1.5, 1450, 520), (tc + 2.0, 1.0, 960, 540)]
    s.dropdowns = [dict(t0=tc - 0.1, t1=tc + 1.3, box=fsel, options=FILTER_OPTS, hi=[(tc - 0.1, 0), (tc + 0.5, 1)])]
    s.cursor = [(0.3, 1400, 600), (tf - 0.5, *C(fs)), (tc - 0.4, *C(fsel)), (tc + 0.5, *o), (ttab - 0.6, *C(tabb)), (s.dur, *C(tabb))]
    s.clicks = [(tf, *C(fs)), (tc - 0.15, *C(fsel)), (tc + 1.25, *o), (ttab, *C(tabb))]
    s.hl = [dict(t0=tf - 0.6, t1=tf + 0.2, box=fs, pad=6, dim=False), dict(t0=ttab - 0.8, t1=ttab + 0.2, box=tabb, pad=6),
            dict(t0=ttab + 0.5, t1=s.dur, box=box("c2_tab", "tab"), pad=6, dim=False)]
    out.append(s)

    s = S("2-04"); s.step = "Bước 2 · Xem Nhật ký tiến độ"
    rs = box("c2_tab_all", "result"); ev = box("c2_drawer", "evid")
    tclick = s.T("để mở") ; tdraw = s.T("Khung bên phải"); tev = s.T("phải có số"); topen = s.T("Bấm vào dòng") + 0.8
    s.base = [dict(t=0, shot="c2_tab_all"), dict(t=tclick + 0.3, shot="c2_drawer")]
    s.cam = [(0, 1.0, 960, 540), (0.6, 1.35, 1270, 420), (tclick + 0.2, 1.35, 1270, 420), (tclick + 0.8, 1.0, 960, 540),
             (tdraw + 0.4, 1.55, 1600, 420)]
    s.cursor = [(0.3, 900, 600), (tclick - 0.5, *C(rs)), (tclick + 0.6, 1100, 500), (tev, ev[0] + 60, ev[1] + 10), (topen - 0.3, ev[0] + 140, ev[1] + 10)]
    s.clicks = [(tclick, *C(rs)), (topen, ev[0] + 140, ev[1] + 10)]
    s.hl = [dict(t0=0.6, t1=tclick + 0.2, box=rs), dict(t0=tdraw + 0.5, t1=tev - 0.3, box=[1290, 300, 620, 560], dim=False),
            dict(t0=tev - 0.2, t1=s.dur, box=ev, pad=8)]
    s.callouts = [dict(t0=tev, t1=s.dur, text="Văn bản minh chứng: số, ngày văn bản", box=ev, side="below")]
    out.append(s)

    s = S("2-05"); s.step = "Bước 3 · Chọn kết quả thẩm định"
    fb = box("c2_row", "final")
    th = s.T("Hoàn thành:"); td = s.T("Đang xử lý:"); tl = s.T("Trễ hạn:"); tp = s.T("Tạm dừng:"); tk = s.T("Không hoàn thành:")
    tend = s.dur - 1.2
    s.base = [dict(t=0, shot="c2_row"), dict(t=tend + 0.6, shot="c2_done")]
    s.cam = [(0, 1.0, 960, 540), (0.8, 1.25, 1150, 540)]
    s.dropdowns = [dict(t0=th - 0.4, t1=tend + 0.55, box=fb, options=FINAL_OPTS, hi=[(th - 0.4, 0), (th, 2), (td, 1), (tl, 3), (tp, 4), (tk, 5), (tend - 0.3, 2)])]
    s.deflist = dict(t0=th - 0.2, t1=tend, x=80, y=130, hi=[(th, 0), (td, 1), (tl, 2), (tp, 3), (tk, 4)], items=[
        ("Hoàn thành", "Đã thực hiện xong, có văn bản minh chứng", ((220, 252, 231), (22, 101, 52))),
        ("Đang xử lý", "Đang thực hiện, chưa đủ căn cứ kết thúc", ((232, 239, 251), (30, 58, 138))),
        ("Trễ hạn", "Đã quá thời hạn mà chưa hoàn thành", ((254, 243, 199), (146, 64, 14))),
        ("Tạm dừng", "Dừng thực hiện theo chỉ đạo", ((241, 245, 249), (51, 65, 85))),
        ("Không hoàn thành", "Không thực hiện được yêu cầu", ((254, 226, 226), (153, 27, 27)))])
    s.cursor = [(0.4, 1400, 700), (th - 0.6, *C(fb)), (tend, fb[0] + 90, fb[1] + fb[3] + 10 + 80 + 20)]
    s.clicks = [(th - 0.45, *C(fb)), (tend + 0.5, fb[0] + 90, fb[1] + fb[3] + 10 + 80 + 20)]
    s.hl = [dict(t0=0.6, t1=th - 0.5, box=fb, pad=6)]
    out.append(s)

    s = S("2-06"); s.step = "Lưu, hoàn tác và xác nhận"
    un = box("c2_done", "undo"); f2 = box("c2_confirm", "final2"); ok = box("c2_confirm", "ok"); dlg = box("c2_confirm", "dlg")
    tu = s.T("bấm Hoàn tác"); tr = s.T("Riêng kết quả")
    s.base = [dict(t=0, shot="c2_done"), dict(t=tr + 1.0, shot="c2_confirm")]
    s.cam = [(0, 1.25, 1150, 540), (0.6, 1.0, 960, 540), (tu - 0.6, 1.0, 960, 540), (tu, 1.7, 1500, 830), (tr - 0.3, 1.7, 1500, 830), (tr + 0.2, 1.0, 960, 540),
             (tr + 1.0, 1.0, 960, 540), (tr + 1.5, 1.35, 960, 540)]
    s.hl = [dict(t0=0.6, t1=tu - 0.5, box=box("c2_done", "toast"), dim=False), dict(t0=tu - 0.3, t1=tr - 0.2, box=un, pad=6),
            dict(t0=tr + 1.2, t1=s.dur, box=dlg, pad=6)]
    s.dropdowns = [dict(t0=tr + 0.1, t1=tr + 1.0, box=f2, options=FINAL_OPTS, hi=[(tr + 0.1, 0), (tr + 0.5, 5)])]
    o = (f2[0] + 90, f2[1] + f2[3] + 10 + 200 + 20)
    s.cursor = [(0.3, 1300, 700), (tu - 0.2, *C(un)), (tr - 0.1, *C(f2)), (tr + 0.5, *o), (tr + 1.6, *C(ok)), (s.dur, *C(ok))]
    s.clicks = [(tr + 0.15, *C(f2)), (tr + 0.95, *o)]
    s.callouts = [dict(t0=tu, t1=tr - 0.2, text="Hoàn tác trong vòng 10 giây", box=un, side="above")]
    out.append(s)

    s = S("2-07"); s.step = "Ghi ý kiến chỉ đạo"
    dr = box("c2_drawer2", "directive"); ct = box("c2_cd_form", "content")
    tb = s.T("bấm Ý kiến chỉ đạo") + 0.5; tn = s.T("Đơn vị nhận")
    s.base = [dict(t=0, shot="c2_drawer2"), dict(t=tb + 0.3, shot="c2_cd_form"), dict(t=tb + 0.9, t1=tn + 0.6, seq="c2_cd")]
    s.cam = [(0, 1.0, 960, 540), (0.8, 1.5, 1560, 330)]
    s.cursor = [(0.3, 1200, 600), (tb - 0.6, *C(dr)), (tb + 0.5, ct[0] + 80, ct[1] + 30), (s.dur, ct[0] + 80, ct[1] + 30)]
    s.clicks = [(tb, *C(dr)), (tb + 0.7, ct[0] + 80, ct[1] + 30)]
    s.hl = [dict(t0=tb - 0.8, t1=tb + 0.2, box=dr, pad=6), dict(t0=tb + 0.6, t1=s.dur, box=ct)]
    s.callouts = [dict(t0=tn, t1=s.dur, text="Đơn vị nhận thông báo và phản hồi trên hệ thống", box=ct, side="below")]
    out.append(s)

    s = S("2-08"); s.step = "Nhiệm vụ thường xuyên"
    rc = box("c2_rec", "rec"); dat = box("c2_rec_dlg", "dat"); ok = box("c2_rec_dlg", "ok"); dlg = box("c2_rec_dlg", "dlg"); chip = box("c2_rec_done", "chip")
    tbtn = s.T("Bấm vào nút") + 0.4; td = s.T("chọn Đạt") + 0.3; tok = s.T("rồi bấm Chốt") + 0.7
    s.base = [dict(t=0, shot="c2_rec"), dict(t=tbtn + 0.3, shot="c2_rec_dlg"), dict(t=td + 0.25, shot="c2_rec_dat"), dict(t=tok + 0.3, shot="c2_rec_done")]
    s.cam = [(0, 1.0, 960, 540), (0.6, 1.6, 1500, 500), (tbtn + 0.1, 1.6, 1500, 500), (tbtn + 0.6, 1.4, 960, 540), (tok + 0.2, 1.4, 960, 540), (tok + 0.7, 1.6, 1500, 500)]
    s.cursor = [(0.2, 1300, 700), (tbtn - 0.5, *C(rc)), (td - 0.5, *C(dat)), (tok - 0.5, *C(ok)), (tok + 0.6, chip[0] + 140, chip[1] + 40)]
    s.clicks = [(tbtn, *C(rc)), (td, *C(dat)), (tok, *C(ok))]
    s.hl = [dict(t0=0.6, t1=tbtn + 0.2, box=rc, pad=6), dict(t0=tbtn + 0.6, t1=tok + 0.2, box=dlg, pad=6, dim=False), dict(t0=tok + 0.7, t1=s.dur, box=chip, pad=6)]
    out.append(s)

    out.append(title("2-09", "KẾT THÚC PHẦN HƯỚNG DẪN", ["Vướng mắc trong", "quá trình sử dụng"], "Liên hệ Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ để được hỗ trợ"))
    return out
