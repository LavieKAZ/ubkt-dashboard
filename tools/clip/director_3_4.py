"""Quay các trạng thái giao diện cho clip giới thiệu và clip đơn vị."""
import json
import os
import sys
from urllib.parse import quote

from playwright.sync_api import sync_playwright
from pathlib import Path

KIT = Path(__file__).resolve().parent
OUT = Path(os.environ.get("CLIP_WORK", KIT / "work")) / "shots"
OUT.mkdir(parents=True, exist_ok=True)
metadata = OUT / "meta.json"
META = json.loads(metadata.read_text(encoding="utf-8")) if metadata.exists() else {}
BASE = os.environ.get("CLIP_BASE", "http://localhost:8777/")
MOCK = KIT.parent / "demo" / "mock-supabase.js"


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



def record(browser, role, page=""):
    context = browser.new_context(viewport={"width": 1920, "height": 1080},
                                  device_scale_factor=1, locale="vi-VN",
                                  timezone_id="Asia/Ho_Chi_Minh")
    context.add_init_script(path=MOCK)
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    pg = context.new_page()
    pg.set_default_timeout(6500)
    pg.goto(BASE + "?demo=" + quote(role) + ("#" + page if page else ""))
    if role not in ("login", "register"):
        pg.wait_for_function("window.uxTasksLoaded")
    return Dir(pg)


def coords(loc):
    loc.wait_for(state="visible")
    b = loc.bounding_box()
    return [round(b[k]) for k in ("x", "y", "width", "height")]


def take(d, name, **anchors):
    d.pg.evaluate("window.hideModuleToast?.()")
    d.shot(name, {key: coords(loc) for key, loc in anchors.items()})


def typing(d, name, selector, text, step=4):
    d.pg.evaluate("window.hideModuleToast?.()")
    d.type_frames(name, selector, text, step=step, boxes={"field": coords(d.pg.locator(selector))})


def open_log(pg, key):
    pg.evaluate("(id) => openTaskLogModal(id)", key)
    pg.locator("#taskLogModal.open").wait_for()
    pg.wait_for_function("document.querySelector('#taskLogHistory [aria-busy=true]') === null && !document.querySelector('#taskLogHistory').hasAttribute('aria-busy')")


def intro(browser):
    d = record(browser, "ubkt", "dashboard")
    pg = d.pg
    q = pg.locator
    pg.locator("#dovKpis .dov-kpi").first.wait_for()
    cards = {key: q("#dovKpis .dov-kpi").filter(has_text=label).first for key, label in (
        ("total", "Tổng nhiệm vụ"), ("done", "Đã hoàn thành"), ("processing", "Đang xử lý"),
        ("late", "Quá hạn theo ngày"), ("review", "Chưa thẩm định"), ("stale", "Chưa cập nhật"))}
    take(d, "c3_dashboard", brief=q("#dovDailyBrief"), kpis=q("#dovKpis"), **cards)
    for name, selector, key in [("overall", "#dovOverall", "chart"), ("units", "#dovUnits", "table"),
                                 ("deadlines", "#dovDeadlines", "schedule")]:
        loc = q(selector)
        loc.scroll_into_view_if_needed()
        if name == "deadlines":
            late = loc.get_by_text("Quá hạn", exact=False).first
            late.scroll_into_view_if_needed()
            take(d, "c3_" + name, **{key: loc, "late": late})
        else:
            take(d, "c3_" + name, **{key: loc})
    q("#dovBacklogToggle").click()
    q("#dovBacklogTitle").evaluate("(el) => el.scrollIntoView({block: 'center'})")
    take(d, "c3_backlog", backlog=q("#dovBacklogTitle"))
    pg.evaluate("openTaskGridView()")
    headers = q(".task-grid-column-row").first
    filter_button = headers.locator('summary[aria-label="Lọc cột Số văn bản"]')
    take(d, "c3_tasks", headers=headers, columns=filter_button, tabs=q("#taskSheetTabs"), work=q("#taskWmFullBtn"))
    filter_button.click()
    take(d, "c3_filter", menu=q(".task-grid-filter[open] .task-grid-filter-popover").first)
    filter_button.click()
    q("#taskWmFullBtn").click()
    take(d, "c3_full", headers=headers)
    q("#taskWmFullBtn").click()
    open_log(pg, "demo-01")
    correction = q("#progress-log-intro-old").get_by_role("button", name="Đính chính", exact=True)
    correction.scroll_into_view_if_needed()
    take(d, "c3_log", history=q("#taskLogScroll"), correction=correction)
    pg.evaluate("closeTaskLogModal(true);switchProgressLedger(true)")
    q("#progressLedgerTable table").wait_for()
    cells = {name: q("#progressLedgerTable tbody .is-" + name + " button").first
             for name in ("complete", "partial", "missing")}
    take(d, "c3_ledger", **cells)
    cells["partial"].click()
    take(d, "c3_ledger_detail", detail=q("#progressMonthDrawer .progress-drawer-head"))
    for role, name in [("vpdu", "vpdu"), ("unit:UBND phường", "unit")]:
        other = record(browser, role, "tasks")
        take(other, "c3_role_" + name, table=other.pg.locator(".task-grid-column-row"))
        other.pg.context.close()
    pg.context.close()


def unit(browser):
    login = record(browser, "login")
    take(login, "c4_login", register=login.pg.locator('button[onclick*="openRegisterModal"]').first)
    login.pg.context.close()
    registration = record(browser, "register")
    pg = registration.pg
    pg.locator("#registerUnit").wait_for()
    take(registration, "c4_register", unit=pg.locator("#registerUnit"), email=pg.locator("#registerEmail"))
    typing(registration, "c4_email", "#registerEmail", "ubnd.tanmy@example.test", 3)
    pg.locator("#registerUnit").select_option(value="UBND Phường")
    take(registration, "c4_register_filled", unit=pg.locator("#registerUnit"), submit=pg.locator("#registerSubmitButton"))
    pg.context.close()

    d = record(browser, "unit:UBND phường", "tasks")
    pg = d.pg
    q = pg.locator
    row = lambda i: q(f'tr:has(td[data-task-id="demo-ubnd-{i}"])')
    partner = row(5).get_by_text("Phối hợp", exact=True)
    partner.scroll_into_view_if_needed()
    take(d, "c4_tasks", scope=q(".task-scope-note"), partner=partner)
    pg.evaluate("openAlertsModal()")
    take(d, "c4_notifications", notice=pg.get_by_text("Có ý kiến chỉ đạo", exact=True).first)
    pg.evaluate("closeAlertsModal()")
    result = row(4).locator(".task-progress-result")
    result.scroll_into_view_if_needed()
    take(d, "c4_result", result=result)
    result.click()
    q("#taskLogPrimary").wait_for()
    take(d, "c4_log", report=q("#taskLogPrimary"))
    q("#taskLogPrimary").click()
    q("#taskLogState").select_option("dang_thuc_hien")
    save = q("#taskProgressLogForm button[type=submit]")
    take(d, "c4_report", period=q("#taskLogPeriod"), status=q("#taskLogState"), save=save)
    typing(d, "c4_content", "#taskLogContent", "Đã rà soát hồ sơ và tổng hợp kết quả thực hiện.")
    typing(d, "c4_limits", "#taskLogLimit", "Một số tài liệu đang được đối chiếu.")
    typing(d, "c4_proposal", "#taskLogRecommendation", "Đề nghị phối hợp bổ sung tài liệu.")
    take(d, "c4_report_filled", save=save)
    save.click()
    new_entry=q(".task-progress-entry.is-new")
    new_entry.wait_for()
    take(d, "c4_report_saved", entry=new_entry)
    q("#taskLogPrimary").click()
    q("#taskLogState").select_option("de_nghi_ket_thuc")
    take(d, "c4_end_selected", status=q("#taskLogState"), save=save)
    save.click()
    take(d, "c4_end_errors", save=save, status=q("#taskLogState"), error=q("#taskLogRefNumber + [data-log-error]"))
    q("#taskLogContent").fill("Đã hoàn thành và gửi minh chứng kèm theo.")
    typing(d, "c4_evidence_number", "#taskLogRefNumber", "Báo cáo số 42-BC/UBND", 3)
    typing(d, "c4_evidence_date", "#taskLogRefDate", "12/12/2026", 2)
    typing(d, "c4_evidence_summary", "#taskLogRefSummary", "Kết quả thực hiện thông báo kết luận", 4)
    q("#taskLogEvidenceFile").set_input_files(KIT.parent / "demo" / "minh-chung-mau.pdf")
    take(d, "c4_evidence_file", file=q("#taskLogFileLabel"))
    pg.evaluate("closeTaskLogModal(true)")
    deadline = row(1).locator('td[data-grid-field="deadline"] input')
    deadline.scroll_into_view_if_needed()
    typing(d, "c4_deadline", 'td[data-task-id="demo-ubnd-1"][data-grid-field="deadline"] input', "30/12/2026", 2)
    deadline.press("Tab")
    pg.wait_for_function("tasks.find(t => t.id === 'demo-ubnd-1').deadline === '2026-12-30'")
    extend = row(4).get_by_role("button", name="Đề nghị gia hạn")
    extend.scroll_into_view_if_needed()
    take(d, "c4_extend_button", extend=extend)
    extend.click()
    take(d, "c4_extend", date=q('dialog [name="deadline"]'), reason=q('dialog [name="reason"]'))
    typing(d, "c4_extend_date", 'dialog [name="deadline"]', "30/12/2026", 2)
    typing(d, "c4_reason", 'dialog [name="reason"]', "Cần thêm thời gian đối chiếu hồ sơ.", 4)
    q("dialog").get_by_role("button", name="Hủy").click()
    open_log(pg, "demo-ubnd-4")
    reply = q("#progress-log-ubnd-directive").get_by_role("button", name="Phản hồi", exact=True)
    reply.scroll_into_view_if_needed()
    take(d, "c4_directive", reply=reply)
    reply.click()
    typing(d, "c4_reply", "#taskLogContent", "Đã tiếp thu và bổ sung bảng đối chiếu.")
    save.click()
    q(".task-progress-entry.is-new.is-phan_hoi").wait_for()
    pg.evaluate("closeTaskLogModal(true)")
    open_log(pg, "demo-ubnd-5")
    take(d, "c4_partner", partner=q("#taskLogPrimary"))
    pg.evaluate("closeTaskLogModal(true)")
    open_log(pg, "demo-ubnd-4")
    correction=q("#taskLogHistory .is-cap_nhat").first.get_by_role("button", name="Đính chính", exact=True)
    correction.scroll_into_view_if_needed()
    take(d, "c4_correction_link", correction=correction)
    correction.click()
    typing(d, "c4_correction", "#taskLogContent", "Đính chính: đã hoàn tất đối chiếu toàn bộ hồ sơ.")
    save.click()
    q(".task-progress-entry.is-new.is-dinh_chinh").wait_for()
    take(d, "c4_corrected", old=q(".task-progress-corrected").first, new=q(".task-progress-entry.is-dinh_chinh").first)
    pg.context.close()


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--lang=vi-VN"], executable_path=os.environ.get("CLIP_CHROME"))
        try:
            if len(sys.argv) == 1 or "3" in sys.argv[1:]:
                intro(browser)
            if len(sys.argv) == 1 or "4" in sys.argv[1:]:
                unit(browser)
        finally:
            browser.close()
            (OUT / "meta.json").write_text(json.dumps(META, ensure_ascii=False, indent=2), encoding="utf-8")
