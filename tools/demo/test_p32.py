"""Nghiệm thu Phiếu 32: chuông thông báo, Việc cần xử lý, báo cáo tuần và nhắc đơn vị,
số liệu Tổng quan thống nhất. Dùng fixture/mock cục bộ; ảnh ghi vào tools/demo/out/p32."""
import copy
import json
import os
import re
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P32_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p32"
FIXTURE = json.loads((ROOT / "tools/demo/fixture.json").read_text(encoding="utf-8"))


def scenario():
    data = copy.deepcopy(FIXTURE)
    t = data["tables"]
    t["task_progress_logs"] += [
        {"id": "p32-1", "task_id": "demo-ubnd-3", "entry_type": "cap_nhat", "created_at": "2026-12-14T03:00:00Z",
         "author_id": "demo-unit", "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã rà soát xong 12/15 kiến nghị.", "ky_bao_cao": "2026-12"},
        {"id": "p32-2", "task_id": "demo-01", "entry_type": "phoi_hop", "created_at": "2026-12-14T04:00:00Z",
         "author_id": "demo-unit-mttq", "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã gửi ý kiến phối hợp.", "ky_bao_cao": "2026-12"},
    ]
    t["system_notifications"] = [n for n in t["system_notifications"]] + [
        {"id": "p32-notice", "unit_name": "UBND phường", "category": "task-updates", "title": "Nhắc báo cáo tiến độ tuần",
         "body": "Đơn vị còn 5 nhiệm vụ chủ trì chưa báo cáo tiến độ tuần này (14/12–20/12).", "action_page": "nhac-bao-cao-tuan",
         "created_at": "2026-12-15T01:00:00Z", "read_at": None}]
    return json.dumps(data, ensure_ascii=False)


def visit(browser, role, width, errors, height=900):
    context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.route("**/tools/demo/fixture.json", lambda route: route.fulfill(body=scenario(), content_type="application/json"))
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(BASE + "?demo=" + quote(role) + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid')")
    page.wait_for_timeout(500)
    return page


def shot(page, name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / f"{name}.png", animations="disabled")


def kpi(page, label):
    return page.locator("#dovKpis .dov-kpi", has=page.locator(".dov-kpi-label", has_text=re.compile("^" + label + "$")))


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # 1. Chuông: không hiện số 0
    page = visit(browser, "vpdu", 1366, errors)
    dot = page.locator("#pmAlertDot")
    if dot.text_content() == "0":
        expect(dot).to_be_hidden()

    # 2. Tổng quan: số liệu thống nhất, ô chờ thẩm định kết thúc, cột báo cáo tuần
    page.evaluate("switchPage('dashboard')")
    expect(kpi(page, "Chờ thẩm định kết thúc").locator(".dov-kpi-value")).to_have_text("4")
    processing = kpi(page, "Đang xử lý").locator(".dov-kpi-value").inner_text()
    legend = page.locator(".dov-legend-row", has_text="Đang xử lý").locator("b").inner_text()
    assert processing == legend, (processing, legend)
    total = int(kpi(page, "Tổng nhiệm vụ").locator(".dov-kpi-value").inner_text())
    parts = [int(page.locator(".dov-legend-row").nth(i).locator("b").inner_text()) for i in range(5)]
    assert sum(parts) == total, (parts, total)
    ubnd = page.locator(".dov-unit-row", has=page.locator(".dov-unit-name", has_text="UBND"))
    expect(ubnd.locator(".dov-unit-num", has_text="Báo cáo tuần").locator("b")).to_have_text(re.compile(r"^1/\d+$"))
    remind = page.locator("#dovRemindBtn")
    expect(remind).to_be_enabled()
    shot(page, "01-tong-quan-1366")
    remind.click()
    dialog = page.locator("#nqFormDialog")
    expect(dialog.locator(".nq-remind tbody tr").first).to_be_visible()
    expect(dialog.locator(".nq-remind thead")).to_contain_text("Nhiệm vụ chưa báo cáo tuần")
    shot(page, "02-nhac-bao-cao-tuan")
    dialog.locator("button[type=submit]").click()
    expect(page.locator(".module-toast").last).to_contain_text("Đã nhắc")
    page.context.close()

    # 3. Việc cần xử lý
    page = visit(browser, "vpdu", 1366, errors)
    expect(page.locator("#queueNavBadge")).to_have_text("4")
    page.evaluate("switchPage('approvals')")
    expect(page.locator("#pageTitle")).to_have_text("Việc cần xử lý")
    expect(page.locator("#tqTabFinish")).to_have_attribute("aria-selected", "true")
    expect(page.locator("#tqFinishList .tq-item")).to_have_count(4)
    expect(page.locator("#tqFinishList .tq-item").first).to_contain_text("Báo cáo số 41-BC/UBND")
    expect(page.locator("#page-approvals .tap-header p")).to_have_count(0)
    shot(page, "03-viec-can-xu-ly-ket-thuc")
    first = page.locator("#tqFinishList .tq-item").first
    first.locator("button", has_text="Trả lại").click()
    dialog = page.locator("dialog.task-progress-dialog")
    dialog.locator("textarea").fill("Đề nghị bổ sung biên bản.")
    dialog.locator("button[type=submit]").click()
    expect(page.locator("#tqFinishList .tq-item")).to_have_count(3)
    page.locator("#tqFinishList .tq-item").first.locator("button", has_text="Công nhận hoàn thành").click()
    page.locator("dialog.task-progress-dialog button[type=submit]").click()
    expect(page.locator("#tqFinishList .tq-item")).to_have_count(2)
    expect(page.locator("#tqCountFinish")).to_have_text("2")
    expect(page.locator("#queueNavBadge")).to_have_text("2")
    page.locator("#tqTabReports").click()
    expect(page.locator("#tqReportList .tq-item")).to_have_count(2)
    expect(page.locator("#tqReportList")).to_contain_text("Ý kiến phối hợp")
    shot(page, "04-bao-cao-trong-tuan")
    page.locator("#tqTabReports").press("ArrowRight")
    expect(page.locator("#tqTabFinish")).to_be_focused()
    page.locator("#tqTabUpdates").click()
    expect(page.locator("#tqPaneUpdates .tap-filters")).to_be_visible()
    shot(page, "05-de-nghi-gia-han")
    page.evaluate("switchPage('dashboard')")
    expect(kpi(page, "Chờ thẩm định kết thúc").locator(".dov-kpi-value")).to_have_text("2")
    page.context.close()

    page = visit(browser, "vpdu", 390, errors)
    page.evaluate("switchPage('approvals')")
    expect(page.locator("#tqFinishList .tq-item").first).to_be_visible()
    shot(page, "06-viec-can-xu-ly-390")
    page.evaluate("switchPage('dashboard')")
    page.wait_for_timeout(400)
    shot(page, "07-tong-quan-390")
    page.context.close()

    for width in [1024, 1280, 1920]:
        page = visit(browser, "ubkt", width, errors)
        page.evaluate("switchPage('dashboard')")
        page.wait_for_timeout(600)
        shot(page, f"08-tong-quan-ubkt-{width}")
        page.evaluate("switchPage('approvals')")
        page.wait_for_timeout(400)
        shot(page, f"09-viec-can-xu-ly-ubkt-{width}")
        page.context.close()

    # 4. Đơn vị: lời nhắc mở thẳng danh sách chưa báo cáo tuần này; không có Việc cần xử lý
    page = visit(browser, "unit:UBND phường", 1366, errors)
    expect(page.locator('[data-page="approvals"]')).to_be_hidden()
    page.evaluate("openAlertsModal()")
    notice = page.locator(".notice-item", has_text="Nhắc báo cáo tiến độ tuần")
    expect(notice).to_be_visible()
    shot(page, "10-don-vi-nhan-loi-nhac")
    notice.locator("button,a").first.click()
    expect(page.locator('.unit-kpi[data-filter="unit_week"]')).to_have_attribute("aria-pressed", "true")
    shot(page, "11-don-vi-mo-loi-nhac")
    page.context.close()

    assert not errors, errors
    print("Đạt Phiếu 32: chuông, Việc cần xử lý, báo cáo tuần, nhắc đơn vị, Tổng quan thống nhất, đơn vị nhận lời nhắc.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
