"""Kịch bản hình cho hai clip, canh theo lời đọc gốc."""
import os
import re
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw
from engine import Scene, box, shot, font, rrect, W, H, NAVY, PAGE, WHITE, BORDER, media_duration

SCRIPT = Path(os.environ["CLIP_SCRIPT"]).read_text(encoding="utf-8-sig")
PARAGRAPHS = dict(re.findall(r"\[(\d-\d\d)\]\s*\n([^\n]+)", SCRIPT))
AUDIO = Path(os.environ["CLIP_AUDIO"])
FOOT = "Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ"


def scene(sid, step=None):
    item = Scene(sid, media_duration(AUDIO / (sid + ".mp3")), PARAGRAPHS[sid])
    item.step = step
    return item


def title(sid, kicker, lines, sub=""):
    item = scene(sid)
    item.kind = "title"
    item.title = dict(kicker=kicker, title=lines, sub=sub, foot=FOOT)
    return item


def point(rect):
    x, y, w, h = rect
    return x + w / 2, y + h / 2


def stages(item, first, items):
    """Các mốc chuyển ảnh, thao tác gõ và khoanh vùng không chồng nhau."""
    item.base = [dict(t=0, shot=first)]
    last_time = 0
    events = []
    for phrase, name, anchor, label, options in items:
        t = max(last_time + .15, item.T(phrase))
        events.append((t, name, anchor, label, options))
        last_time = t
    for i, (t, name, anchor, label, options) in enumerate(events):
        end = min(item.dur, events[i + 1][0] if i + 1 < len(events) else item.dur)
        if options.get("seq"):
            item.base.append(dict(t=t, t1=min(t+2.2, end-.06), seq=name))
        elif name:
            item.base.append(dict(t=t, shot=name))
        if anchor:
            rect = box(name or first, anchor)
            if options.get("click"):
                item.cursor.extend([(max(0,t-.3), *point(rect)), (t, *point(rect))])
                item.clicks.append((t, *point(rect)))
            if label:
                assert len(label.split()) <= 9, label
                item.hl.append(dict(t0=t, t1=end, box=rect, pad=5, dim=False))
                item.callouts.append(dict(t0=t, t1=end, box=rect, text=label, side=options.get("side", "left")))
    return item


def event(phrase, name, anchor=None, label=None, **options):
    return phrase, name, anchor, label, options


@lru_cache(maxsize=1)
def role_grid():
    image = Image.new("RGB", (W, H), PAGE)
    draw = ImageDraw.Draw(image)
    gutter, width, y = 26, 598, 302
    for index, (name, label) in enumerate((
        ("c3_dashboard", "Ủy ban Kiểm tra, Quản trị"),
        ("c3_role_vpdu", "Văn phòng Đảng ủy"),
        ("c3_role_unit", "Đơn vị"),
    )):
        x = 37 + index * (width + gutter)
        rrect(draw, (x, y, x+width, y+420), 16, fill=WHITE, outline=BORDER, width=2)
        image.paste(shot(name).resize((width-12, 330), Image.Resampling.LANCZOS), (x+6, y+6))
        draw.text((x+width/2, y+373), label, font=font("s", 27), fill=NAVY, anchor="mm")
    return image


class Roles(Scene):
    def base_image(self, t):
        return role_grid()


def clip3():
    out = [title("3-01","GIỚI THIỆU HỆ THỐNG",["Hệ thống kiểm tra, giám sát","trên dữ liệu"])]
    out.append(stages(scene("3-02","Trang Tổng quan"),"c3_dashboard",[
        event("theo dõi", "c3_dashboard","brief","Theo dõi nhiệm vụ",side="right"),
        event("kịp thời", "c3_dashboard","kpis","Phát hiện chậm tiến độ",side="above"),
    ]))
    sid = "3-03"
    roles = Roles(sid, media_duration(AUDIO / (sid+".mp3")), PARAGRAPHS[sid])
    roles.step = "Ba nhóm người dùng"
    changes = [roles.T(phrase) for phrase in ("Ủy ban Kiểm tra", "Văn phòng Đảng ủy", "Các đơn vị")]
    roles.hl = [dict(t0=t, t1=end, box=[37+i*624,302,598,420],pad=3,dim=False)
                for i,(t,end) in enumerate(zip(changes, changes[1:]+[roles.dur]))]
    out.append(roles)
    out.append(stages(scene("3-04","Trang Tổng quan"),"c3_dashboard",[
        event(phrase,"c3_dashboard",key,label,side="above") for phrase,key,label in (
            ("tổng số nhiệm vụ","total","Tổng nhiệm vụ"), ("số đã hoàn thành","done","Đã hoàn thành"),
            ("đang xử lý","processing","Đang xử lý"), ("quá hạn","late","Quá hạn theo ngày"),
            ("chưa thẩm định","review","Chưa thẩm định"), ("chưa cập nhật","stale","Chưa cập nhật"))
    ]))
    out.append(stages(scene("3-05","Tiến độ thực hiện"),"c3_overall",[
        event("Tiến độ tổng thể","c3_overall","chart","Tỷ lệ hoàn thành",side="above"),
        event("Tiến độ theo đơn vị","c3_units","table","Kết quả theo đơn vị",side="above"),
    ]))
    out.append(stages(scene("3-06","Lịch xử lý và nhiệm vụ tồn đọng"),"c3_deadlines",[
        event("đã quá hạn","c3_deadlines","late","Nhiệm vụ đã quá hạn",side="right"),
        event("Nhiệm vụ tồn đọng","c3_backlog","backlog","Nhiệm vụ cần theo dõi",side="above"),
    ]))
    out.append(stages(scene("3-07","Trang Nhiệm vụ"),"c3_tasks",[
        event("số văn bản","c3_tasks","headers","Thông tin nhiệm vụ",side="above"),
        event("lọc theo từng cột","c3_filter","menu","Lọc theo cột",click=True,side="right"),
        event("chọn thẻ đơn vị","c3_tasks","tabs","Thẻ đơn vị",side="above"),
        event("mở toàn màn hình","c3_full", "headers","Toàn màn hình",side="above"),
    ]))
    out.append(stages(scene("3-08","Nhật ký tiến độ"),"c3_log",[
        event("giao nhiệm vụ","c3_log","history","Dòng thời gian",side="left"),
        event("đính chính bằng","c3_log","correction","Đính chính lưu vết",side="left"),
    ]))
    out.append(stages(scene("3-09","Sổ theo dõi tiến độ"),"c3_ledger",[
        event("đã báo cáo đủ","c3_ledger","complete","Đã báo cáo đủ",side="above"),
        event("còn thiếu","c3_ledger","partial","Báo cáo còn thiếu",side="above"),
        event("hoặc bị trả lại","c3_ledger","missing","Chưa báo cáo",side="above"),
        event("Bấm vào từng ô","c3_ledger_detail","detail"),
    ]))
    out.append(title("3-10","GIỚI THIỆU HỆ THỐNG",["Kiểm tra, giám sát thường xuyên"],"Theo dõi việc thực hiện kết luận của cấp ủy"))
    return out


def clip4():
    out = [title("4-01","HƯỚNG DẪN DÀNH CHO ĐƠN VỊ",["Báo cáo kết quả thực hiện","thông báo kết luận"])]
    out.append(title("4-02","PHẠM VI ÁP DỤNG",["Đơn vị, cơ quan được giao nhiệm vụ"],"Ban Xây dựng Đảng · UBND phường · HĐND phường · Ủy ban MTTQ phường"))
    out.append(stages(scene("4-03","Bước 1 · Đăng ký tài khoản"),"c4_login",[
        event("bấm Đơn vị","c4_login","register","Đơn vị đăng ký tài khoản",click=True),
        event("điền thông tin","c4_register","unit","Chọn đơn vị",side="right"),
        event("theo biểu mẫu","c4_email","field","Email đăng nhập",seq=True),
        event("gửi đăng ký","c4_register_filled","submit","Gửi yêu cầu đăng ký"),
    ]))
    out.append(stages(scene("4-04","Nhiệm vụ của đơn vị"),"c4_tasks",[
        event("thuộc đơn vị mình","c4_tasks","scope","Phạm vi đơn vị",side="above"),
        event("đơn vị phối hợp","c4_tasks","partner","Nhiệm vụ phối hợp",side="above"),
        event("Biểu tượng chuông","c4_notifications","notice","Thông báo mới"),
    ]))
    out.append(stages(scene("4-05","Bước 2 · Báo cáo tiến độ hằng tuần"),"c4_result",[
        event("Bấm vào ô","c4_result","result","Kết quả thực hiện",click=True),
        event("mở Nhật ký","c4_log","report"),
        event("bấm Báo cáo tiến độ","c4_log","report","Báo cáo tiến độ",click=True),
    ]))
    out.append(stages(scene("4-06","Bước 2 · Báo cáo tiến độ hằng tuần"),"c4_report",[
        event("tháng hiện hành","c4_report","period","Tháng hiện hành"),
        event("tình trạng thực hiện","c4_report","status","Tình trạng thực hiện"),
        event("nhập kết quả","c4_content","field","Kết quả trong tuần",seq=True),
        event("hạn chế","c4_limits","field","Hạn chế, khó khăn",seq=True),
        event("kiến nghị","c4_proposal","field","Kiến nghị, đề xuất",seq=True),
        event("Bấm Lưu","c4_report_filled","save","Lưu báo cáo",click=True),
        event("gửi báo cáo","c4_report_saved","entry","Báo cáo đã lưu"),
    ]))
    out.append(stages(scene("4-07","Bước 3 · Đề nghị kết thúc"),"c4_report",[
        event("chọn tình trạng","c4_end_selected","status","Đề nghị kết thúc"),
        event("bắt buộc","c4_end_errors","error","Văn bản minh chứng"),
        event("nhập số","c4_evidence_number","field","Số văn bản",seq=True),
        event("ngày của","c4_evidence_date","field","Ngày văn bản",seq=True),
        event("kèm trích yếu","c4_evidence_summary","field","Trích yếu",seq=True),
        event("đính kèm","c4_evidence_file","file","Tệp minh chứng"),
    ]))
    out.append(stages(scene("4-08","Bước 4 · Thời hạn và gia hạn"),"c4_deadline_000",[
        event("nhập thời hạn","c4_deadline","field","Nhập thời hạn",seq=True),
        event("bấm Đề nghị gia hạn","c4_extend_button","extend","Đề nghị gia hạn",click=True,side="above"),
        event("nhập hạn mới","c4_extend_date","field","Hạn mới",seq=True),
        event("và lý do","c4_reason","field","Lý do gia hạn",seq=True),
    ]))
    out.append(stages(scene("4-09","Bước 5 · Phản hồi và phối hợp"),"c4_directive",[
        event("bấm Phản hồi","c4_directive","reply","Phản hồi ý kiến",click=True),
        event("tiếp thu","c4_reply","field","Nội dung phản hồi",seq=True),
        event("đơn vị phối hợp","c4_partner","partner","Ý kiến phối hợp"),
    ]))
    out.append(stages(scene("4-10","Bước 6 · Đính chính"),"c4_correction_link",[
        event("bấm Đính chính","c4_correction_link","correction","Đính chính mục đã gửi",click=True),
        event("ghi nội dung đúng","c4_correction","field","Nội dung đính chính",seq=True),
        event("hệ thống lưu","c4_corrected","old","Nội dung cũ được giữ"),
        event("nội dung đính chính","c4_corrected","new","Mục đính chính mới"),
    ]))
    report = next(item for item in out if item.id == "4-06")
    t = report.T("tháng hiện hành")
    report.dropdowns.append(dict(t0=t, t1=min(t+1.2,report.T("chọn tình trạng")),
        box=box("c4_report","period"),options=[f"Tháng {month:02d}/2026" for month in range(12,0,-1)],hi=[(t,0)]))
    out.append(title("4-11","HƯỚNG DẪN DÀNH CHO ĐƠN VỊ",
                     ["Cập nhật hằng tuần,","chậm nhất thứ Sáu"],"Liên hệ Ủy ban Kiểm tra Đảng ủy phường"))
    return out
