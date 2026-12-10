"""Kịch bản hình cho clip 5 (đơn vị) và clip 6 (Văn phòng Đảng ủy), canh theo lời đọc.
Chưa có tệp tiếng thì độ dài cảnh được ước theo số chữ (để xem trước hình ảnh)."""
import math
import os
import re
from pathlib import Path

from PIL import Image, ImageDraw
from engine import (META, Scene, box, shot, font, rrect, ease, fade, wrap, W, H, NAVY, INK, MUTED, BLUE, PAGE, WHITE, BORDER,
                    ACCENT, media_duration)

SCRIPT = Path(os.environ["CLIP_SCRIPT"]).read_text(encoding="utf-8-sig")
PARAGRAPHS = dict(re.findall(r"\[(\d-\d\d)\]\s*\n([^\n]+)", SCRIPT))
AUDIO = Path(os.environ.get("CLIP_AUDIO", "."))
FOOT = "Ủy ban Kiểm tra Đảng ủy phường Tân Mỹ"


def duration(sid):
    path = AUDIO / (sid + ".mp3")
    if path.exists():
        return media_duration(path)
    return len(PARAGRAPHS[sid].split()) / 2.7 + 0.6   # ước lượng tốc độ đọc khi chưa thu âm


def scene(sid, step=None, cls=Scene):
    item = cls(sid, duration(sid), PARAGRAPHS[sid])
    item.step = step
    return item


def title(sid, kicker, lines, sub=""):
    item = scene(sid)
    item.kind = "title"
    item.title = dict(kicker=kicker, title=lines, sub=sub, foot=FOOT)
    return item


def center(rect):
    x, y, w, h = rect
    return x + w / 2, y + h / 2


def event(phrase, name, anchor=None, label=None, **options):
    return phrase, name, anchor, label, options


def stages(item, first, items):
    """Chuyển ảnh, gõ chữ, khoanh vùng, chú thích, bấm chuột và phóng to theo từng cụm từ trong lời đọc."""
    item.base = [dict(t=0, shot=META[first]["frames"][0] if "frames" in META.get(first, {}) else first)]
    events, last = [], 0
    for phrase, name, anchor, label, options in items:
        t = max(last + .15, item.T(phrase, options.get("shift", 0)))
        events.append((t, name, anchor, label, options))
        last = t
    cam = [(0, 1.0, W / 2, H / 2)]
    for i, (t, name, anchor, label, options) in enumerate(events):
        end = min(item.dur, events[i + 1][0] if i + 1 < len(events) else item.dur)
        if options.get("seq"):
            item.base.append(dict(t=t, t1=min(t + 2.2, end - .06), seq=name))
        elif name:
            item.base.append(dict(t=t, shot=META[name]["frames"][-1] if "frames" in META.get(name, {}) else name))
        rect = box(name or first, anchor) if anchor else None
        zoom = options.get("zoom", 1.6 if options.get("seq") else 1.0)
        target = (zoom, *center(options.get("focus") and box(name or first, options["focus"]) or rect)) if rect and zoom > 1 else (1.0, W / 2, H / 2)
        cam.append((t, *cam[-1][1:]))
        cam.append((min(t + .6, end), *target))
        if rect:
            if options.get("click"):
                item.cursor.extend([(max(0, t - .35), *center(rect)), (t, *center(rect))])
                item.clicks.append((t + .05, *center(rect)))
            if label is not None:
                item.hl.append(dict(t0=t, t1=end, box=rect, pad=6, dim=options.get("dim", True)))
                if label:
                    item.callouts.append(dict(t0=t + .2, t1=end, box=rect, text=label, side=options.get("side", "below")))
    item.cam = cam
    return item


# ---------------------------------------------------------------- cảnh đặc biệt
class Steps(Scene):
    """Sơ đồ quy trình: các bước hiện lần lượt theo lời đọc."""
    def __init__(self, sid, dur, text, heading, items, phrases):
        super().__init__(sid, dur, text)
        self.heading, self.items = heading, items
        self.times = [self.T(p) for p in phrases]

    def base_image(self, t):
        img = Image.new("RGB", (W, H), PAGE)
        d = ImageDraw.Draw(img, "RGBA")
        d.text((W / 2, 170), self.heading, font=font("b", 50), fill=NAVY, anchor="mm")
        n = len(self.items); cw, gap = 380, 50
        x0 = (W - (n * cw + (n - 1) * gap)) / 2
        for i, (who, what, col) in enumerate(self.items):
            k = ease((t - self.times[i]) / .45)
            if k <= 0: continue
            x = x0 + i * (cw + gap); y = 360 + 30 * (1 - k)
            on = t >= self.times[i] and (i + 1 >= n or t < self.times[i + 1])
            rrect(d, (x + 4, y + 8, x + cw + 4, y + 440 + 8), 22, fill=(15, 23, 42, int(30 * k)))
            rrect(d, (x, y, x + cw, y + 440), 22, fill=(255, 255, 255, int(255 * k)),
                  outline=(ACCENT if on else BORDER) + (int(255 * k),), width=5 if on else 2)
            d.ellipse([x + 32, y + 36, x + 108, y + 112], fill=col + (int(255 * k),))
            d.text((x + 70, y + 74), str(i + 1), font=font("b", 40), fill=(255, 255, 255, int(255 * k)), anchor="mm")
            for j, line in enumerate(wrap(who, font("b", 32), cw - 64)):
                d.text((x + 32, y + 150 + j * 42), line, font=font("b", 32), fill=NAVY + (int(255 * k),))
            for j, line in enumerate(wrap(what, font("m", 27), cw - 64)):
                d.text((x + 32, y + 250 + j * 38), line, font=font("m", 27), fill=INK + (int(255 * k),))
            if i < n - 1 and t >= self.times[i + 1]:
                a = ease((t - self.times[i + 1]) / .3); ax = x + cw + 8; ay = y + 220
                d.line([ax, ay, ax + (gap - 16) * a, ay], fill=ACCENT + (255,), width=6)
                d.polygon([(ax + gap - 16, ay - 12), (ax + gap - 2, ay), (ax + gap - 16, ay + 12)], fill=ACCENT + (int(255 * a),))
        return img


class Rules(Scene):
    """Màn kết: các nội dung cần thống nhất, sáng lần lượt theo lời đọc."""
    def __init__(self, sid, dur, text, heading, rules, phrases):
        super().__init__(sid, dur, text)
        self.heading, self.rules = heading, rules
        self.times = [self.T(p) for p in phrases]

    def base_image(self, t):
        img = Image.new("RGB", (W, H), WHITE)
        d = ImageDraw.Draw(img, "RGBA")
        d.rectangle([0, 0, 16, H], fill=BLUE)
        d.text((160, 150), self.heading, font=font("b", 54), fill=NAVY)
        d.rectangle([160, 236, 280, 242], fill=ACCENT)
        for i, text in enumerate(self.rules):
            k = ease((t - self.times[i]) / .45)
            if k <= 0: continue
            y = 300 + i * 150 + 20 * (1 - k)
            on = t >= self.times[i] and (i + 1 >= len(self.rules) or t < self.times[i + 1])
            rrect(d, (150, y, 1770, y + 124), 18, fill=((255, 247, 237) if on else (248, 250, 252)) + (int(255 * k),),
                  outline=(ACCENT if on else BORDER) + (int(255 * k),), width=4 if on else 2)
            d.ellipse([186, y + 34, 242, y + 90], fill=(ACCENT if on else BLUE) + (int(255 * k),))
            d.text((214, y + 62), str(i + 1), font=font("b", 30), fill=(255, 255, 255, int(255 * k)), anchor="mm")
            d.text((280, y + 62), text, font=font("s", 36), fill=INK + (int(255 * k),), anchor="lm")
        d.text((160, H - 90), FOOT, font=font("m", 24), fill=MUTED)
        return img


def special(cls, sid, step, *args):
    item = cls(sid, duration(sid), PARAGRAPHS[sid], *args)
    item.step = step
    item.base = [dict(t=0, shot=None)]
    item.draw_chrome = lambda d, t: None
    return item


# ---------------------------------------------------------------- clip 5
def clip5():
    out = [title("5-01", "HƯỚNG DẪN DÀNH CHO ĐƠN VỊ", ["Báo cáo kết quả thực hiện", "nhiệm vụ"], "Hệ thống kiểm tra, giám sát trên dữ liệu")]
    out.append(stages(scene("5-02", "Trang Nhiệm vụ của đơn vị"), "c5_tasks", [
        event("trang Nhiệm vụ", "c5_tasks", "title", "Nhiệm vụ của đơn vị"),
        event("đơn vị chủ trì", "c5_tasks", "lead", "Nhiệm vụ chủ trì", side="right"),
        event("đơn vị được giao phối hợp", "c5_tasks", "partner", "Nhiệm vụ phối hợp", side="right"),
        event("hai nguồn", "c5_tasks", "sources", "Kết luận · Chỉ đạo Thường trực Đảng ủy", side="below"),
        event("bấm vào từng nguồn", "c5_directive", "rowcd", "Ý kiến chỉ đạo của Thường trực Đảng ủy", click=False, side="below"),
    ]))
    out.append(stages(scene("5-03", "Việc cần làm trong tuần"), "c5_kpis", [
        event("dải ô số liệu", "c5_kpis", "strip", "", zoom=1.12),
        event("chưa báo cáo tuần này", "c5_kpis", "week", "Chưa báo cáo tuần này", zoom=1.12, focus="strip"),
        event("sắp đến hạn", "c5_kpis", "due", "Sắp đến hạn", zoom=1.12, focus="strip"),
        event("quá hạn", "c5_kpis", "late", "Quá hạn", zoom=1.12, focus="strip"),
        event("bị trả lại", "c5_kpis", "returned", "Bị trả lại", zoom=1.12, focus="strip"),
        event("đang phối hợp", "c5_kpis", "partner", "Đang phối hợp", zoom=1.12, focus="strip"),
        event("bấm vào từng ô", "c5_kpi_filter", "week", "Lọc đúng nhiệm vụ cần báo cáo", click=True),
    ]))
    out.append(stages(scene("5-04", "Báo cáo tiến độ hằng tuần"), "c5_report_button", [
        event("hằng tuần", "c5_report_button", "cell", "Chậm nhất ngày thứ Sáu", side="left"),
        event("bấm nút Báo cáo", "c5_report_button", "button", "Bấm Báo cáo", click=True, side="left", zoom=1.4),
        event("phiếu báo cáo tiến độ sẽ mở ra", "c5_form", "drawer", "", dim=False),
        event("kỳ báo cáo", "c5_form", "period", "Kỳ báo cáo theo tuần", side="below", zoom=1.5),
    ]))
    out.append(stages(scene("5-05", "Nhập nội dung báo cáo"), "c5_form", [
        event("chọn tình trạng", "c5_form", "state", "Tình trạng thực hiện", zoom=1.5),
        event("nhập kết quả", "c5_content", "field", "", seq=True),
        event("hạn chế", "c5_limit", "field", "", seq=True),
        event("kiến nghị", "c5_rec", "field", "", seq=True),
        event("bấm Lưu", "c5_form_filled", "save", "Lưu báo cáo", click=True, side="above", zoom=1.4),
        event("ghi nhận ngay vào nhật ký", "c5_saved", "entry", "Đã ghi vào nhật ký tiến độ", side="below", zoom=1.4),
    ]))
    out.append(stages(scene("5-06", "Báo cáo lần lượt"), "c5_run_button", [
        event("bấm nút Báo cáo lần lượt", "c5_run_button", "sequence", "Báo cáo lần lượt", click=True, zoom=1.4),
        event("mở lần lượt từng nhiệm vụ", "c5_run_form", "progress", "Nhiệm vụ đang báo cáo / tổng số", side="below", zoom=1.5),
        event("tự chuyển sang", "c5_run_next", "progress", "Tự chuyển nhiệm vụ kế tiếp", side="below", zoom=1.5),
        event("bấm Bỏ qua", "c5_run_form", "skip", "Bỏ qua", click=True, side="above", zoom=1.5),
    ]))
    out.append(stages(scene("5-07", "Dùng nội dung báo cáo trước"), "c5_returned_form", [
        event("bấm Dùng nội dung", "c5_returned_form", "previous", "Dùng nội dung báo cáo trước", click=True, zoom=1.5),
        event("điền sẵn", "c5_previous_filled", "content", "Nội dung kỳ trước được điền sẵn", zoom=1.5),
        event("chỉnh sửa", "c5_previous_filled", "content", "Chỉnh sửa cho đúng tình hình trong tuần", zoom=1.5),
    ]))
    out.append(stages(scene("5-08", "Báo cáo bị trả lại"), "c5_returned_row", [
        event("trả lại báo cáo", "c5_returned_row", "note", "Ngày và lý do trả lại", side="left", zoom=1.5),
        event("đọc kỹ lý do", "c5_returned_form", "note", "Đọc kỹ lý do trả lại", zoom=1.5),
        event("báo cáo lại", "c5_previous_filled", "content", "Bổ sung và báo cáo lại", zoom=1.5),
    ]))
    out.append(stages(scene("5-09", "Ý kiến phối hợp"), "c5_partner_row", [
        event("bấm Gửi ý kiến", "c5_partner_row", "button", "Gửi ý kiến phối hợp", click=True, side="left", zoom=1.4),
        event("gửi kết quả phần việc", "c5_partner_text", "field", "", seq=True),
        event("đơn vị chủ trì theo dõi", "c5_opinions", "block", "Ý kiến của đơn vị phối hợp", side="above", zoom=1.4),
        event("bấm Đưa vào kết quả", "c5_opinions", "insert", "Đưa vào kết quả", click=True, side="right", zoom=1.4),
        event("tổng hợp thành", "c5_opinion_inserted", "content", "Tổng hợp vào báo cáo chung", zoom=1.5),
    ]))
    out.append(stages(scene("5-10", "Đề nghị gia hạn"), "c5_extend_button", [
        event("bấm Đề nghị gia hạn", "c5_extend_button", "button", "Đề nghị gia hạn", click=True, side="left", zoom=1.4),
        event("nhập hạn mới", "c5_extend_date", "field", "", seq=True, zoom=1.5),
        event("nêu rõ lý do", "c5_extend_reason", "field", "", seq=True, zoom=1.5),
        event("Hạn mới phải sau", "c5_extend_error", "date", "Hạn mới phải sau hạn hiện tại", zoom=1.5),
        event("đề nghị gia hạn được chuyển", "c5_extend_reason", "send", "Gửi đề nghị", click=True, zoom=1.5),
    ]))
    out.append(stages(scene("5-11", "Đề nghị kết thúc nhiệm vụ"), "c5_finish_button", [
        event("bấm Đề nghị kết thúc", "c5_finish_button", "button", "Đề nghị kết thúc", click=True, side="left", zoom=1.4),
        event("nhập số", "c5_finish_number", "field", "", seq=True),
        event("ngày của văn bản", "c5_finish_date", "field", "", seq=True),
        event("đính kèm tệp", "c5_finish_file", "file", "Tệp minh chứng", side="above", zoom=1.4),
        event("Chờ thẩm định kết thúc", "c5_finish_waiting", "chip", "Chờ thẩm định kết thúc", side="left", zoom=1.5),
    ]))
    out.append(stages(scene("5-12", "Văn bản gốc"), "c5_original", [
        event("mục Văn bản gốc", "c5_original", "original", "Văn bản gốc", side="left", zoom=1.5),
        event("để đơn vị đối chiếu", "c5_original", "original", "Đối chiếu đúng yêu cầu", side="left", zoom=1.5),
    ]))
    out.append(stages(scene("5-13", "Thông báo"), "c5_bell", [
        event("Biểu tượng chuông", "c5_bell", "bell", "Thông báo mới", click=True, side="left", zoom=1.3),
        event("lời nhắc báo cáo tuần", "c5_bell", "notice", "Nhắc báo cáo tiến độ tuần", side="left", zoom=1.4),
        event("bấm vào lời nhắc", "c5_bell", "notice", None, click=True, zoom=1.4),
        event("mở ngay danh sách", "c5_bell_open", "week", "Nhiệm vụ chưa báo cáo tuần này"),
    ]))
    out.append(stages(scene("5-14", "Báo cáo trên điện thoại"), "c5_phone_cards", [
        event("dạng thẻ", "c5_phone_cards", "card", "Nhiệm vụ dạng thẻ", side="right", dim=False),
        event("các nút Báo cáo", "c5_phone_cards", "card", "Báo cáo · Nhật ký · Gia hạn · Đề nghị kết thúc", side="right", dim=False),
        event("màn hình chính", "c5_phone_form", "phone", "Thêm vào màn hình chính", side="right", dim=False),
    ]))
    out.append(special(Rules, "5-15", None, "Đơn vị lưu ý", [
        "Cập nhật tiến độ hằng tuần, chậm nhất ngày thứ Sáu",
        "Báo cáo đúng, đủ nội dung kết quả thực hiện",
        "Có văn bản minh chứng khi đề nghị kết thúc nhiệm vụ",
    ], ["hằng tuần", "báo cáo đúng", "phải có văn bản minh chứng"]))
    return out


# ---------------------------------------------------------------- clip 6
def clip6():
    out = [title("6-01", "HƯỚNG DẪN DÀNH CHO VĂN PHÒNG ĐẢNG ỦY", ["Nhập nhiệm vụ, theo dõi", "và thẩm định kết quả"], "Hệ thống kiểm tra, giám sát trên dữ liệu")]
    out.append(special(Steps, "6-02", None, "Quy trình thống nhất", [
        ("Văn phòng Đảng ủy", "Nhập nhiệm vụ từ kết luận, ý kiến chỉ đạo", BLUE),
        ("Đơn vị", "Báo cáo tiến độ hằng tuần, chậm nhất thứ Sáu", (22, 163, 74)),
        ("Văn phòng Đảng ủy", "Theo dõi, thẩm định kết quả thực hiện", ACCENT),
        ("Ủy ban Kiểm tra", "Giám sát việc thực hiện", (220, 38, 38)),
    ], ["Văn phòng Đảng ủy nhập", "các đơn vị báo cáo", "theo dõi, thẩm định", "Ủy ban Kiểm tra giám sát"]))
    out.append(stages(scene("6-03", "Trang Tổng quan"), "c6_dash", [
        event("tổng số nhiệm vụ", "c6_dash", "total", "Tổng nhiệm vụ", side="below"),
        event("đã hoàn thành", "c6_dash", "done", "Đã hoàn thành", side="below"),
        event("đang xử lý", "c6_dash", "processing", "Đang xử lý", side="below"),
        event("chưa thẩm định", "c6_dash", "review", "Chưa thẩm định", side="below"),
        event("quá hạn", "c6_dash", "overdue", "Quá hạn theo ngày", side="below"),
        event("đề nghị kết thúc", "c6_dash", "finish", "Chờ thẩm định kết thúc", side="below"),
        event("có thể bấm vào", "c6_dash", "finish", None, click=True, side="below"),
    ]))
    out.append(stages(scene("6-04", "Báo cáo tuần của các đơn vị"), "c6_units", [
        event("cột Báo cáo tuần", "c6_units", "week", "Báo cáo tuần", zoom=1.4),
        event("đã báo cáo trong tuần", "c6_units", "cell", "Đã báo cáo / cần báo cáo", zoom=1.4),
        event("bấm Nhắc báo cáo tuần", "c6_units", "remind", "Nhắc báo cáo tuần", click=True, zoom=1.4),
        event("gửi thông báo", "c6_remind", "list", "Đơn vị chưa báo cáo", side="left"),
    ]))
    out.append(stages(scene("6-05", "Nhập nhiệm vụ từ thông báo kết luận"), "c6_tasks", [
        event("chọn nguồn Kết luận", "c6_tasks", "sources", "Nguồn Kết luận", click=True, zoom=1.3),
        event("bấm Thêm", "c6_tasks", "add", "Thêm", click=True, zoom=1.3),
        event("Dòng nhập hiện", "c6_entry", "entry", "Dòng nhập nhiệm vụ", zoom=1.2),
        event("số văn bản", "c6_doc", "field", "", seq=True),
        event("nội dung kết luận", "c6_content", "field", "", seq=True),
        event("đơn vị chủ trì", "c6_lead", "lead", "Gõ vài chữ, chọn đơn vị", zoom=1.5),
        event("thời hạn", "c6_date", "date", "Thời hạn", zoom=1.5),
        event("chọn Thường xuyên", "c6_date", "regular", "Nhiệm vụ thường xuyên", click=True, zoom=1.5),
    ]))
    out.append(stages(scene("6-06", "Dán nhiều dòng"), "c6_entry_saved", [
        event("dán nhiều dòng", "c6_paste", "pending", "Các dòng được dán vào", zoom=1.2),
        event("được gộp lại", "c6_paste", "pending", "Một chủ trì, các đơn vị khác phối hợp", zoom=1.2),
        event("bấm Tách", "c6_paste", "split", "Tách: mỗi đơn vị tự thực hiện", click=True, zoom=1.4),
    ]))
    out.append(stages(scene("6-07", "Mỗi nhiệm vụ một đơn vị chủ trì"), "c6_duplicate", [
        event("cảnh báo trùng", "c6_duplicate", "warning", "Cảnh báo trùng chủ trì", zoom=1.2),
        event("làm đơn vị phối hợp", "c6_duplicate", "partner", "Thêm làm phối hợp", click=True, zoom=1.4),
        event("mỗi đơn vị tự thực hiện", "c6_duplicate", "own", "Mỗi đơn vị tự thực hiện", zoom=1.4),
    ]))
    out.append(stages(scene("6-08", "Nhập ý kiến chỉ đạo của Thường trực Đảng ủy"), "c6_directive_grid", [
        event("chọn nguồn Chỉ đạo", "c6_directive_grid", "sources", "Chỉ đạo Thường trực Đảng ủy", click=True, zoom=1.3),
        event("bấm Thêm", "c6_directive_grid", "add", "Thêm", click=True, zoom=1.3),
        event("số văn bản đến", "c6_d_doc", "field", "", seq=True),
        event("cơ quan ban hành", "c6_d_org", "field", "", seq=True),
        event("trích yếu", "c6_d_sum", "field", "", seq=True),
        event("người chỉ đạo", "c6_d_by", "menu", "Chọn theo chức danh", zoom=1.5),
        event("nội dung chỉ đạo", "c6_d_body", "field", "", seq=True),
    ]))
    out.append(stages(scene("6-09", "Điều chỉnh và lưu vết"), "c6_reason_000", [
        event("sửa trực tiếp", "c6_reason_000", "box", "Sửa trên bảng", zoom=1.3),
        event("nhập lý do", "c6_reason", "field", "", seq=True),
        event("Mọi lần sửa", "c6_history_button", "clock", "Lịch sử chỉnh sửa", click=True, zoom=1.5),
        event("Lịch sử chỉnh sửa", "c6_history", "entry", "Nội dung trước và sau, lý do", side="left", zoom=1.3),
        event("được khóa", "c6_lock", "lock", "Đã thẩm định hoàn thành: khóa", side="right", zoom=1.5),
    ]))
    out.append(stages(scene("6-10", "Việc cần xử lý"), "c6_queue", [
        event("Trang Việc cần xử lý", "c6_queue", "tabs", "Việc cần xử lý", zoom=1.3),
        event("đề nghị kết thúc", "c6_queue", "tabs", None, zoom=1.3),
        event("báo cáo trong tuần", "c6_reports", "list", "Báo cáo trong tuần", side="above"),
        event("thanh bên", "c6_queue", "badge", "Số việc đang chờ", side="right", zoom=1.4),
    ]))
    out.append(stages(scene("6-11", "Thẩm định đề nghị kết thúc"), "c6_queue", [
        event("đối chiếu kết quả", "c6_queue", "evidence", "Kết quả và văn bản minh chứng", side="left", zoom=1.3, focus="item"),
        event("bấm Công nhận", "c6_queue", "approve", "Công nhận hoàn thành", click=True, side="left", zoom=1.3, focus="item"),
        event("bấm Trả lại", "c6_reject_error", "dialog", "Lý do trả lại là bắt buộc", zoom=1.4),
        event("ghi rõ lý do", "c6_reject_note", "field", "", seq=True),
        event("nhận được thông báo", "c6_reject_note", "send", "Đơn vị nhận thông báo", click=True, zoom=1.5),
    ]))
    out.append(stages(scene("6-12", "Ý kiến chỉ đạo và kết quả thẩm định"), "c6_log", [
        event("gửi ý kiến chỉ đạo", "c6_log", "directive", "Ý kiến chỉ đạo", click=True, zoom=1.5),
        event("đến đơn vị", "c6_directive_text", "field", "", seq=True),
        event("cột Kết quả thẩm định", "c6_assess", "cell", "Kết quả thẩm định", side="left", zoom=1.5),
    ]))
    assess = out[-1]
    t = assess.T("hoàn thành, đang xử lý")
    assess.dropdowns.append(dict(t0=t, t1=assess.dur, box=box("c6_assess", "cell"),
                                 options=["Chưa thẩm định", "Đang xử lý", "Hoàn thành", "Trễ hạn", "Tạm dừng", "Không hoàn thành"],
                                 hi=[(t, 2), (assess.T("đang xử lý,"), 1), (assess.T("trễ hạn"), 3), (assess.T("tạm dừng"), 4),
                                     (assess.T("không hoàn thành"), 5)]))
    out.append(stages(scene("6-13", "Chốt số liệu tháng"), "c6_close_month", [
        event("bấm Chốt số liệu tháng", "c6_close_month", "close", "Chốt số liệu tháng", click=True, zoom=1.5),
        event("lưu cố định", "c6_close_dialog", "dialog", "Số liệu được lưu cố định", zoom=1.3),
    ]))
    out.append(special(Rules, "6-14", None, "Thống nhất thực hiện", [
        "Văn phòng Đảng ủy nhập nhiệm vụ ngay khi có văn bản",
        "Đơn vị báo cáo hằng tuần, chậm nhất ngày thứ Sáu",
        "Đề nghị kết thúc phải có văn bản minh chứng",
        "Trả lại báo cáo phải ghi rõ lý do",
    ], ["nhập nhiệm vụ ngay", "đơn vị báo cáo tiến độ", "đề nghị kết thúc phải", "trả lại báo cáo phải"]))
    return out
