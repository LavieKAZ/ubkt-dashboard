"""Quay các trạng thái giao diện cho clip 5 (đơn vị) và clip 6 (Văn phòng Đảng ủy).
Chạy: python tools/clip/director_5_6.py [5] [6]  (cần python -m http.server 8777 ở gốc kho mã)."""
import json
import os
import sys
from pathlib import Path
from urllib.parse import quote

from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright

KIT = Path(__file__).resolve().parent
sys.path.insert(0, str(KIT))
from fixture_5_6 import scenario  # noqa: E402

OUT = Path(os.environ.get("CLIP_WORK", KIT / "work")) / "shots"
OUT.mkdir(parents=True, exist_ok=True)
metadata = OUT / "meta.json"
META = json.loads(metadata.read_text(encoding="utf-8")) if metadata.exists() else {}
BASE = os.environ.get("CLIP_BASE", "http://localhost:8777/")
MOCK = KIT.parent / "demo" / "mock-supabase.js"
UNIT = "unit:UBND phường"


class Dir:
    def __init__(self, page):
        self.pg = page

    def shot(self, name, boxes):
        self.pg.screenshot(path=OUT / f"{name}.jpg", type="jpeg", quality=92)
        META[name] = {"boxes": boxes}

    def type_frames(self, name, selector, text, step, boxes):
        field = self.pg.locator(selector)
        field.click()
        field.fill("")
        frames = []
        for length in [*range(0, len(text), step), len(text)]:
            field.fill(text[:length])
            frame = f"{name}_{len(frames):03d}"
            self.shot(frame, boxes)
            frames.append(frame)
        META[name] = {"frames": frames, "boxes": boxes}


def record(browser, role, page="tasks", width=1920, height=1080, scale=1):
    context = browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=scale,
                                  locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
    context.add_init_script(path=MOCK)
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.route("**/tools/demo/fixture.json", lambda route: route.fulfill(body=scenario(), content_type="application/json"))
    pg = context.new_page()
    pg.set_default_timeout(8000)
    pg.add_init_script("document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');"
                       "s.textContent='.module-toast{display:none!important}';document.head.append(s);});")
    pg.goto(BASE + "?demo=" + quote(role) + "#" + page)
    pg.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid')")
    pg.wait_for_timeout(700)
    if page != "tasks":
        pg.evaluate("p=>switchPage(p)", page)
        pg.wait_for_timeout(900)
    return Dir(pg)


def coords(loc):
    loc.wait_for(state="visible")
    b = loc.bounding_box()
    return [round(b[k]) for k in ("x", "y", "width", "height")]


def take(d, name, **anchors):
    d.pg.wait_for_timeout(250)
    d.shot(name, {key: coords(loc) for key, loc in anchors.items()})


def typing(d, name, selector, text, step=4, **anchors):
    boxes = {"field": coords(d.pg.locator(selector))}
    boxes.update({key: coords(loc) for key, loc in anchors.items()})
    d.type_frames(name, selector, text, step=step, boxes=boxes)


def row(pg, task_id):
    return pg.locator("tr[data-task-row]").filter(has=pg.locator(f'td[data-task-id="{task_id}"]')).first


def scroll_grid_to(pg, locator):
    locator.scroll_into_view_if_needed()
    pg.wait_for_timeout(200)


# ---------------------------------------------------------------- clip 5: đơn vị
def clip5(browser):
    d = record(browser, UNIT)
    pg, q = d.pg, d.pg.locator
    take(d, "c5_tasks", title=q("#taskGridTitle"), sources=q("#taskSourceSwitcher"),
         lead=row(pg, "demo-ubnd-6").locator('[data-grid-field="unit"]'),
         partner=row(pg, "demo-01").locator('[data-grid-field="unit"]'))
    pg.evaluate("setTaskGridSource('directive')")
    take(d, "c5_directive", sources=q("#taskSourceSwitcher"), rowcd=row(pg, "demo-cd-1"))
    pg.evaluate("setTaskGridSource('conclusion')")
    kpi = lambda f: q(f'.unit-kpi[data-filter="{f}"]')
    take(d, "c5_kpis", strip=q("#taskUnitSummary"), week=kpi("unit_week"), due=kpi("unit_due"), late=kpi("unit_late"),
         returned=kpi("unit_returned"), partner=kpi("unit_partner"), sequence=q(".unit-report-sequence"))
    kpi("unit_week").click()
    take(d, "c5_kpi_filter", week=kpi("unit_week"), grid=q(".task-grid-records"))
    kpi("unit_week").click()

    # Báo cáo một nhiệm vụ
    btn = row(pg, "demo-ubnd-6").locator(".unit-report-button")
    scroll_grid_to(pg, btn)
    take(d, "c5_report_button", button=btn, cell=row(pg, "demo-ubnd-6").locator('[data-grid-field="result"]'))
    btn.click()
    q("#taskProgressLogForm").wait_for(state="visible")
    q("#taskLogState").select_option("dang_thuc_hien")
    save = q("#taskProgressLogForm button[type=submit]")
    take(d, "c5_form", period=q("#taskLogPeriodSummary"), state=q("#taskLogState"), content=q("#taskLogContent"),
         save=save, drawer=q("#taskLogModal"))
    typing(d, "c5_content", "#taskLogContent", "Đã xác minh 8/10 hồ sơ, đang hoàn thiện báo cáo tổng hợp.", 5)
    typing(d, "c5_limit", "#taskLogLimit", "Hai hồ sơ còn thiếu tài liệu gốc.", 4)
    typing(d, "c5_rec", "#taskLogRecommendation", "Đề nghị các đơn vị liên quan bổ sung tài liệu.", 4)
    take(d, "c5_form_filled", save=save)
    save.click()
    q(".task-progress-entry.is-new").first.wait_for()
    take(d, "c5_saved", entry=q(".task-progress-entry.is-new").first)
    pg.evaluate("closeTaskLogModal(true)")

    # Báo cáo lần lượt
    seq = q(".unit-report-sequence")
    take(d, "c5_run_button", sequence=seq)
    seq.click()
    q("#taskLogRunProgress").wait_for(state="visible")
    take(d, "c5_run_form", progress=q("#taskLogRunProgress"), skip=q("#taskLogRunSkip"), save=save)
    q("#taskLogRunSkip").click()
    pg.wait_for_function("document.querySelector('#taskLogRunProgress').textContent.includes('2/')")
    take(d, "c5_run_next", progress=q("#taskLogRunProgress"), content=q("#taskLogContent"))
    pg.evaluate("closeTaskLogModal(true)")

    # Bị trả lại, nội dung kỳ trước, ý kiến phối hợp (nhiệm vụ 903)
    r3 = row(pg, "demo-ubnd-3")
    scroll_grid_to(pg, r3.locator(".unit-return-note"))
    take(d, "c5_returned_row", note=r3.locator(".unit-return-note"), partners=r3.locator(".unit-partner-new-count"))
    pg.evaluate("openTaskLogModal('demo-ubnd-3',null,true)")
    q("#taskLogReturnNote").wait_for(state="visible")
    take(d, "c5_returned_form", note=q("#taskLogReturnNote"), previous=q("#taskLogPreviousReport"))
    q("#taskLogPreviousReport").click()
    take(d, "c5_previous_filled", content=q("#taskLogContent"), limit=q("#taskLogLimit"))
    opinions = q("#taskLogPartnerOpinions")
    opinions.scroll_into_view_if_needed()
    take(d, "c5_opinions", block=opinions, insert=opinions.get_by_role("button", name="Đưa vào kết quả").first)
    opinions.get_by_role("button", name="Đưa vào kết quả").first.click()
    q("#taskLogContent").scroll_into_view_if_needed()
    take(d, "c5_opinion_inserted", content=q("#taskLogContent"))
    q("#taskLogDocument .task-original-doc summary").click()
    q("#taskLogScroll").evaluate("el=>el.scrollTop=0")
    take(d, "c5_original", original=q("#taskLogDocument .task-original-doc"))
    pg.evaluate("closeTaskLogModal(true)")

    # Đơn vị phối hợp gửi ý kiến (nhiệm vụ do Ban Chỉ huy Quân sự phường chủ trì)
    r1 = row(pg, "demo-04")
    send = r1.locator(".unit-report-button, .unit-report-again").first
    scroll_grid_to(pg, send)
    take(d, "c5_partner_row", button=send, unit=r1.locator('[data-grid-field="unit"]'))
    send.click()
    q("#taskProgressLogForm").wait_for(state="visible")
    typing(d, "c5_partner_text", "#taskLogContent", "UBND phường đã gửi danh sách hồ sơ phục vụ hội nghị.", 5,
           title=q("#taskLogFormTitle"))
    pg.evaluate("closeTaskLogModal(true)")

    # Đề nghị gia hạn
    r7 = row(pg, "demo-ubnd-7")
    ext = r7.locator(".unit-extension-button")
    scroll_grid_to(pg, ext)
    take(d, "c5_extend_button", button=ext)
    ext.click()
    dialog = q("dialog.task-progress-dialog")
    dialog.wait_for()
    take(d, "c5_extend_dialog", current=dialog.locator(".task-extension-current"), date=dialog.locator("[data-extension-date]"),
         reason=dialog.locator("textarea"))
    typing(d, "c5_extend_bad", "dialog [data-extension-date]", "10/01/2027", 2)
    dialog.locator("textarea").click()
    take(d, "c5_extend_error", date=dialog.locator("[data-extension-date]"))
    typing(d, "c5_extend_date", "dialog [data-extension-date]", "31/01/2027", 2)
    typing(d, "c5_extend_reason", "dialog textarea", "Chờ kết quả rà soát của các đơn vị phối hợp.", 4,
           send=dialog.locator("button[type=submit]"))
    dialog.get_by_role("button", name="Hủy").click()

    # Đề nghị kết thúc
    finish = r7.locator(".unit-finish-request")
    scroll_grid_to(pg, finish)
    take(d, "c5_finish_button", button=finish)
    finish.click()
    q("#taskProgressLogForm").wait_for(state="visible")
    q("#taskLogContent").fill("Đã hoàn thành đối chiếu kết quả với kế hoạch, gửi báo cáo kèm theo.")
    q("#taskLogRefNumber").scroll_into_view_if_needed()
    take(d, "c5_finish_form", state=q("#taskLogState"), evidence=q("#taskLogReportFields fieldset"))
    typing(d, "c5_finish_number", "#taskLogRefNumber", "Báo cáo số 45-BC/UBND", 3)
    typing(d, "c5_finish_date", "#taskLogRefDate", "14/12/2026", 2)
    q("#taskLogEvidenceFile").set_input_files(KIT.parent / "demo" / "minh-chung-mau.pdf")
    take(d, "c5_finish_file", file=q("#taskLogDrop"), save=save)
    save.click()
    pg.wait_for_timeout(600)
    pg.evaluate("closeTaskLogModal(true)")
    chip = row(pg, "demo-ubnd-7").locator(".task-final-chip.is-waiting")
    chip.evaluate("el=>el.scrollIntoView({block:'center'})")
    take(d, "c5_finish_waiting", chip=chip)

    # Chuông thông báo
    pg.evaluate("document.querySelector('#taskExcelGrid').scrollTop=0;window.scrollTo(0,0)")
    pg.evaluate("openAlertsModal()")
    notice = q(".notice-item", has_text="Nhắc báo cáo tiến độ tuần")
    take(d, "c5_bell", notice=notice, bell=q(".pm-header-icon").first)
    notice.locator("button, a").first.click()
    pg.wait_for_timeout(500)
    take(d, "c5_bell_open", week=q('.unit-kpi[data-filter="unit_week"]'), grid=q(".task-grid-records"))
    pg.context.close()

    # Điện thoại
    phone(browser, "c5_phone_cards", lambda p: p.locator('[data-task-card="demo-ubnd-3"]').scroll_into_view_if_needed(),
          ["card"], lambda p: [p.locator('[data-task-card="demo-ubnd-3"]')])
    phone(browser, "c5_phone_form", lambda p: (p.locator('[data-task-card="demo-ubnd-6"] .unit-card-primary').click(),
                                              p.locator("#taskProgressLogForm").wait_for(state="visible")),
          ["form"], lambda p: [p.locator("#taskProgressLogForm")])


def phone(browser, name, action, keys, targets):
    """Chụp giao diện điện thoại rồi ghép vào khung 1920×1080 (máy bên trái, nền sáng)."""
    d = record(browser, UNIT, width=390, height=844, scale=2)
    action(d.pg)
    d.pg.wait_for_timeout(400)
    raw = OUT / f"{name}_raw.png"
    d.pg.screenshot(path=raw)
    rects = [coords(loc) for loc in targets(d.pg)]
    d.pg.context.close()
    frame = Image.new("RGB", (1920, 1080), (245, 247, 250))
    draw = ImageDraw.Draw(frame)
    for gx in range(1000, 1920, 48):
        for gy in range(60, 1080, 48):
            draw.ellipse([gx - 1.5, gy - 1.5, gx + 1.5, gy + 1.5], fill=(203, 213, 225))
    screen = Image.open(raw).convert("RGB")
    sh = 940; sw = round(screen.width * sh / screen.height)
    screen = screen.resize((sw, sh), Image.LANCZOS)
    x0, y0 = 560, 70
    shadow = Image.new("L", (sw + 120, sh + 120), 0)
    ImageDraw.Draw(shadow).rounded_rectangle([60, 70, sw + 60, sh + 70], 60, fill=90)
    frame.paste((15, 23, 42), (x0 - 60, y0 - 60), shadow.filter(ImageFilter.GaussianBlur(28)))
    draw.rounded_rectangle([x0 - 18, y0 - 18, x0 + sw + 18, y0 + sh + 18], 58, fill=(17, 24, 39))
    mask = Image.new("L", (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw, sh], 44, fill=255)
    frame.paste(screen, (x0, y0), mask)
    k = sh / 844
    boxes = {key: [round(x0 + r[0] * k), round(y0 + r[1] * k), round(r[2] * k), round(r[3] * k)] for key, r in zip(keys, rects)}
    boxes["phone"] = [x0, y0, sw, sh]
    frame.save(OUT / f"{name}.jpg", quality=92)
    raw.unlink()
    META[name] = {"boxes": boxes}


# ---------------------------------------------------------------- clip 6: Văn phòng Đảng ủy
def clip6(browser):
    d = record(browser, "vpdu", "dashboard")
    pg, q = d.pg, d.pg.locator
    kpi = lambda label: q("#dovKpis .dov-kpi").filter(has=q(".dov-kpi-label", has_text=label)).first
    pg.wait_for_function("!!document.querySelector('#dovKpis .dov-kpi')")
    take(d, "c6_dash", kpis=q("#dovKpis"), total=kpi("Tổng nhiệm vụ"), done=kpi("Đã hoàn thành"), processing=kpi("Đang xử lý"),
         review=kpi("Chưa thẩm định"), overdue=kpi("Quá hạn theo ngày"), finish=kpi("Chờ thẩm định kết thúc"),
         close=q("button", has_text="Chốt số liệu tháng").first)
    pg.wait_for_function("!document.querySelector('#dovRemindBtn').disabled")
    q("#dovUnits").scroll_into_view_if_needed()
    pg.evaluate("window.scrollBy(0,-90)")
    week_head = q('#dovUnits [data-sort="week"]')
    take(d, "c6_units", table=q("#dovUnits"), week=week_head,
         cell=q(".dov-unit-row").first.locator(".dov-unit-num", has_text="Báo cáo tuần"), remind=q("#dovRemindBtn"))
    q("#dovRemindBtn").click()
    dialog = q("dialog.task-progress-dialog")
    take(d, "c6_remind", list=dialog.locator(".tq-remind-list"), send=dialog.locator("button[type=submit]"))
    dialog.get_by_role("button", name="Hủy").click()
    pg.evaluate("window.scrollTo(0,0)")
    take(d, "c6_close_month", close=q("button", has_text="Chốt số liệu tháng").first)
    q("button", has_text="Chốt số liệu tháng").first.click()
    take(d, "c6_close_dialog", dialog=q("dialog.task-progress-dialog form"))
    q("dialog.task-progress-dialog").get_by_role("button", name="Hủy").click()

    # Nhập nhiệm vụ từ thông báo kết luận
    pg.evaluate("switchPage('tasks')")
    pg.evaluate("setTaskGridSource('conclusion')")
    pg.wait_for_timeout(400)
    add = q("button[onclick='openGridTaskIntake()']:visible").first
    take(d, "c6_tasks", sources=q("#taskSourceSwitcher"), add=add)
    add.click()
    entry = q(".task-intake-entry")
    entry.wait_for()
    take(d, "c6_entry", entry=entry)
    doc = entry.get_by_role("textbox", name="Số văn bản")
    content = entry.get_by_role("textbox", name="Nội dung kết luận")
    lead = entry.get_by_role("textbox", name="Chủ trì")
    date = entry.get_by_role("textbox", name="Thời hạn")
    sel = lambda loc: loc.evaluate("el=>{el.setAttribute('data-clip','1');return true}")
    for loc, key in ((doc, "doc"), (content, "content"), (lead, "lead"), (date, "date")):
        loc.evaluate(f"el=>el.setAttribute('data-clip','{key}')")
    typing(d, "c6_doc", '[data-clip="doc"]', "930-TB/ĐU", 2)
    typing(d, "c6_content", '[data-clip="content"]', "Rà soát, hoàn thiện hồ sơ chương trình kiểm tra năm 2027.", 5)
    lead.click()
    lead.fill("Ban Xây")
    pg.wait_for_timeout(300)
    take(d, "c6_lead", lead=lead, entry=entry)
    lead.press("ArrowDown")
    lead.press("Enter")
    date.click()
    pg.wait_for_timeout(300)
    take(d, "c6_date", date=date, regular=entry.get_by_role("button", name="Thường xuyên"), entry=entry)
    date.fill("31/01/2027")
    take(d, "c6_entry_filled", entry=entry)
    lead.press("Control+Enter")
    pg.wait_for_timeout(500)
    take(d, "c6_entry_saved", entry=entry, first=q(".task-grid-records > tr").first)

    # Dán nhiều dòng
    doc.focus()
    doc.evaluate("""(el,text)=>{const data=new DataTransfer();data.setData("text/plain",text);
      el.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:data}));}""",
                 "931-TB/ĐU\tTổ chức quán triệt nội dung kết luận\tBan Xây dựng Đảng\t\t31/12\n"
                 "931-TB/ĐU\tTổ chức quán triệt nội dung kết luận\tUBND phường\t\t31/12\n"
                 "931-TB/ĐU\tTổ chức quán triệt nội dung kết luận\tMTTQ\t\t31/12\n"
                 "931-TB/ĐU\tTổng hợp kết quả báo cáo hằng tháng\tVăn phòng Đảng ủy\t\tTX")
    staged = q(".task-intake-pending")
    staged.first.wait_for()
    take(d, "c6_paste", pending=q(".task-intake-pending").first, split=staged.first.get_by_role("button", name="Tách: mỗi đơn vị tự thực hiện"))
    q("button", has_text="Bỏ các dòng chờ lưu").first.click()

    # Cảnh báo trùng chủ trì
    doc.fill("930-TB/ĐU")
    content.fill("Rà soát, hoàn thiện hồ sơ chương trình kiểm tra năm 2027.")
    lead.fill("UBND phường")
    date.fill("31/01/2027")
    lead.press("Control+Enter")
    warning = q(".task-intake-duplicate")
    warning.wait_for()
    take(d, "c6_duplicate", warning=warning, partner=warning.get_by_role("button", name="Thêm UBND phường làm phối hợp"),
         own=warning.get_by_role("button", name="Mỗi đơn vị tự thực hiện"))
    warning.get_by_role("button", name="Thêm UBND phường làm phối hợp").click()
    pg.keyboard.press("Escape")

    # Ý kiến chỉ đạo của Thường trực Đảng ủy
    pg.evaluate("setTaskGridSource('directive')")
    pg.wait_for_timeout(400)
    add = q("button[onclick='openGridTaskIntake()']:visible").first
    take(d, "c6_directive_grid", sources=q("#taskSourceSwitcher"), add=add, rowcd=row(pg, "demo-cd-1"))
    add.click()
    entry = q(".task-intake-entry")
    entry.wait_for()
    f = lambda name: entry.get_by_role("textbox", name=name)
    for name, key in (("Số, ký hiệu văn bản đến", "ddoc"), ("Cơ quan ban hành", "dorg"), ("Trích yếu", "dsum"),
                      ("Người chỉ đạo", "dby"), ("Ngày bút phê", "dday"), ("Ý kiến chỉ đạo", "dbody")):
        f(name).evaluate(f"el=>el.setAttribute('data-clip','{key}')")
    take(d, "c6_directive_entry", entry=entry)
    typing(d, "c6_d_doc", '[data-clip="ddoc"]', "15-CV/ĐU", 2)
    typing(d, "c6_d_org", '[data-clip="dorg"]', "Đảng ủy phường", 3)
    typing(d, "c6_d_sum", '[data-clip="dsum"]', "Về rà soát hồ sơ kiểm tra cuối năm", 5)
    f("Người chỉ đạo").click()
    entry.locator(".task-director-menu").wait_for()
    take(d, "c6_d_by", menu=entry.locator(".task-director-menu"), field=f("Người chỉ đạo"))
    f("Người chỉ đạo").fill("bt")
    f("Người chỉ đạo").press("Enter")
    f("Ngày bút phê").fill("10/12/2026")
    typing(d, "c6_d_body", '[data-clip="dbody"]', "Giao Ban Xây dựng Đảng chủ trì rà soát, báo cáo trước ngày 25/12.", 5)
    pg.keyboard.press("Escape")
    pg.evaluate("setTaskGridSource('conclusion')")

    # Điều chỉnh có lý do, lịch sử, khóa
    r = row(pg, "demo-01")
    cell = r.locator('[data-grid-field="deadline"] input')
    scroll_grid_to(pg, cell)
    cell.fill("31/12/2027")
    cell.press("Tab")
    reason = pg.get_by_role("textbox", name="Lý do điều chỉnh")
    reason.wait_for()
    reason.evaluate("el=>el.setAttribute('data-clip','reason')")
    typing(d, "c6_reason", '[data-clip="reason"]', "Điều chỉnh theo lịch triển khai của đơn vị.", 4, box=q(".task-core-adjust"))
    q(".task-core-adjust").get_by_role("button", name="Lưu").click()
    clock = r.get_by_role("button", name="Lịch sử chỉnh sửa")
    clock.wait_for()
    clock.evaluate("el=>el.scrollIntoView({block:'center',inline:'center'})")
    take(d, "c6_history_button", clock=clock, row=r)
    clock.click()
    change = q(".task-progress-entry.is-core_change").first
    change.wait_for()
    take(d, "c6_history", entry=change)
    pg.evaluate("closeTaskLogModal(true)")
    pg.evaluate("tasks.find(t=>t.id==='demo-25')&&0")
    done = pg.evaluate("(tasks.find(t=>t.vpduAssessment==='Hoàn thành'&&t.loaiNhiemVu!=='thuong_xuyen')||{}).id")
    lock = row(pg, done).locator(".task-core-lock").first
    lock.evaluate("el=>el.scrollIntoView({block:'center'})")
    take(d, "c6_lock", lock=lock, row=row(pg, done))

    # Nhật ký: gửi ý kiến chỉ đạo; cột Kết quả thẩm định
    pg.evaluate("openTaskLogModal('demo-ubnd-6')")
    q("#taskDirectiveButton").wait_for(state="visible")
    take(d, "c6_log", directive=q("#taskDirectiveButton"), primary=q("#taskLogPrimary"))
    q("#taskDirectiveButton").click()
    typing(d, "c6_directive_text", "#taskLogContent", "Đề nghị UBND phường khẩn trương hoàn thiện hồ sơ, báo cáo trước ngày 18/12.", 6)
    pg.evaluate("closeTaskLogModal(true)")
    r6 = row(pg, "demo-ubnd-6")
    final = r6.locator('[data-grid-field="final"]')
    scroll_grid_to(pg, final)
    take(d, "c6_assess", cell=final)

    # Việc cần xử lý
    pg.evaluate("switchPage('approvals')")
    pg.wait_for_timeout(900)
    item = q("#tqFinishList .tq-item").first
    take(d, "c6_queue", tabs=q(".tq-tabs"), badge=q('[data-page="approvals"]').first, item=item,
         evidence=item.locator(".tap-item-meta"), approve=item.get_by_role("button", name="Công nhận hoàn thành"),
         reject=item.get_by_role("button", name="Trả lại"))
    item.get_by_role("button", name="Trả lại").click()
    dialog = q("dialog.task-progress-dialog")
    dialog.locator("button[type=submit]").click()
    take(d, "c6_reject_error", error=dialog.locator("[data-review-error]"), dialog=dialog.locator("form"))
    dialog.locator("textarea").evaluate("el=>el.setAttribute('data-clip','rejectnote')")
    typing(d, "c6_reject_note", '[data-clip="rejectnote"]', "Đề nghị bổ sung biên bản nghiệm thu.", 4, send=dialog.locator("button[type=submit]"))
    dialog.get_by_role("button", name="Hủy").click()
    item.get_by_role("button", name="Công nhận hoàn thành").click()
    take(d, "c6_approve", dialog=q("dialog.task-progress-dialog form"))
    q("dialog.task-progress-dialog button[type=submit]").click()
    pg.wait_for_timeout(600)
    take(d, "c6_queue_after", tabs=q(".tq-tabs"))
    pg.evaluate("setQueueTab('reports')")
    take(d, "c6_reports", list=q("#tqReportList"), tab=q("#tqTabReports"))
    pg.evaluate("setQueueTab('updates')")
    take(d, "c6_updates", tab=q("#tqTabUpdates"))
    pg.context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--lang=vi-VN"], executable_path=os.environ.get("CLIP_CHROME"))
        try:
            if len(sys.argv) == 1 or "5" in sys.argv[1:]:
                clip5(browser)
            if len(sys.argv) == 1 or "6" in sys.argv[1:]:
                clip6(browser)
        finally:
            browser.close()
            (OUT / "meta.json").write_text(json.dumps(META, ensure_ascii=False, indent=2), encoding="utf-8")
