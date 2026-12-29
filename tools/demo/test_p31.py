"""Nghiệm thu Phiếu 31: báo cáo lần lượt, nội dung kỳ trước, trả lại, ý kiến phối hợp,
đề nghị kết thúc và thẩm định kết thúc, văn bản gốc, manifest ứng dụng.

Dùng fixture/mock cục bộ, không gọi Supabase thật. Ảnh ghi vào tools/demo/out/p31.
"""
import copy
import json
import os
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P31_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p31"
FIXTURE = json.loads((ROOT / "tools/demo/fixture.json").read_text(encoding="utf-8"))


def scenario():
    """Bổ sung: nhiệm vụ 903 có báo cáo cũ, bị trả lại, có ý kiến phối hợp cũ và mới."""
    data = copy.deepcopy(FIXTURE)
    tasks = {row["id"]: row for row in data["tables"]["ubkt_tasks"]}
    tasks["demo-ubnd-3"]["data"]["coUnits"] = ["MTTQ"]
    tasks["demo-ubnd-3"]["data"]["coUnit"] = "MTTQ"
    logs = data["tables"]["task_progress_logs"]
    base = {"task_id": "demo-ubnd-3", "author_position": "Chuyên viên"}
    logs += [
        {**base, "id": "p31-1", "entry_type": "phoi_hop", "created_at": "2026-12-01T02:00:00Z", "author_id": "demo-unit-mttq",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã gửi danh sách hội viên tham gia giám sát.", "ky_bao_cao": "2026-12"},
        {**base, "id": "p31-2", "entry_type": "cap_nhat", "created_at": "2026-12-08T02:00:00Z", "author_id": "demo-unit-ubnd",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã rà soát 12/15 kiến nghị, đang đôn đốc 3 kiến nghị còn lại.",
         "han_che": "Một số đơn vị gửi hồ sơ chậm.", "kien_nghi": "Đề nghị VPĐU nhắc các đơn vị.", "ky_bao_cao": "2026-12"},
        {**base, "id": "p31-3", "entry_type": "tra_lai", "created_at": "2026-12-10T02:00:00Z", "author_id": "demo-vpdu",
         "author_role": "vpdu", "author_name": "Văn phòng Đảng ủy", "content": "Đề nghị bổ sung số liệu cụ thể từng kiến nghị đã khắc phục.", "ky_bao_cao": "2026-12"},
        {**base, "id": "p31-4", "entry_type": "phoi_hop", "created_at": "2026-12-11T02:00:00Z", "author_id": "demo-unit-mttq",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "MTTQ đã giám sát 3 kiến nghị, kết quả đạt yêu cầu.", "ky_bao_cao": "2026-12"},
    ]
    tasks["demo-ubnd-3"]["data"]["soLanTraLai"] = 1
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


def shot(page, name, full_page=False):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / f"{name}.png", full_page=full_page, animations="disabled")


def no_overflow(page, selector):
    bad = page.evaluate("""s=>[...document.querySelectorAll(s)].filter(el=>el.offsetParent&&el.scrollWidth>el.clientWidth+1)
      .map(el=>el.className+': '+el.textContent.trim().slice(0,40))""", selector)
    assert not bad, bad


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # 1-2. Báo cáo lần lượt
    unit = visit(browser, "unit:UBND phường", 1366, errors)
    run_button = unit.locator(".unit-report-sequence")
    expect(run_button).to_be_visible()
    total = int(run_button.inner_text().split("(")[1].rstrip(")"))
    assert total >= 3, total
    shot(unit, "01-bao-cao-lan-luot-1366")
    run_button.click()
    expect(unit.locator("#taskLogRunProgress")).to_contain_text(f"Nhiệm vụ 1/{total} · Đã gửi 0/{total}")
    expect(unit.locator("#taskLogRunSkip")).to_be_visible()
    unit.locator("#taskLogRunSkip").click()
    expect(unit.locator("#taskLogRunProgress")).to_contain_text(f"Nhiệm vụ 2/{total} · Đã gửi 0/{total}")
    unit.locator("#taskLogState").select_option("dang_thuc_hien")
    unit.locator("#taskLogContent").fill("Đã triển khai theo kế hoạch tuần.")
    shot(unit, "02-phieu-trong-luot")
    unit.locator("#taskProgressLogForm button[type=submit]").click()
    expect(unit.locator("#taskLogRunProgress")).to_contain_text(f"Nhiệm vụ 3/{total} · Đã gửi 1/{total}")
    expect(unit.locator("#taskLogContent")).to_be_focused()
    for _ in range(total - 2):
        unit.locator("#taskLogRunSkip").click()
    expect(unit.locator(".module-toast").last).to_contain_text(f"Đã báo cáo 1/{total} nhiệm vụ trong tuần")
    expect(unit.locator(".unit-report-sequence")).to_contain_text(f"({total - 1})")
    shot(unit, "03-ket-thuc-luot")

    # 3. Trả lại, nội dung kỳ trước, ý kiến phối hợp (nhiệm vụ 903)
    row = unit.locator("tr", has=unit.locator("text=903-TB/ĐU")).first
    expect(row.locator(".unit-return-note")).to_contain_text("Trả lại ngày 10/12/2026")
    expect(row.locator(".unit-partner-new-count")).to_have_text("1 ý kiến phối hợp mới")
    row.scroll_into_view_if_needed()
    shot(unit, "04-tra-lai-cot-ket-qua-1366")
    unit.evaluate("openTaskLogModal('demo-ubnd-3',null,true)")
    expect(unit.locator("#taskLogReturnNote")).to_contain_text("bổ sung số liệu")
    prev = unit.locator("#taskLogPreviousReport")
    expect(prev).to_have_text("Dùng lại báo cáo gần nhất (08/12/2026)")
    unit.locator("#taskLogLimit").fill("Đã có nội dung riêng.")
    prev.click()
    expect(unit.locator("#taskLogContent")).to_have_value("Đã rà soát 12/15 kiến nghị, đang đôn đốc 3 kiến nghị còn lại.")
    expect(unit.locator("#taskLogLimit")).to_have_value("Đã có nội dung riêng.")
    expect(unit.locator("#taskLogRecommendation")).to_have_value("Đề nghị VPĐU nhắc các đơn vị.")
    opinions = unit.locator("#taskLogPartnerOpinions")
    expect(opinions.locator("summary")).to_have_text("Ý kiến của đơn vị phối hợp (2)")
    expect(opinions.locator("details")).to_have_attribute("open", "")
    expect(opinions.locator(".task-partner-new")).to_have_count(1)
    expect(opinions.locator("article b").first).to_have_text("Ủy ban Mặt trận Tổ quốc Việt Nam phường")
    opinions.locator("button", has_text="Đưa vào kết quả").first.click()
    expect(unit.locator("#taskLogContent")).to_have_value(
        "Đã rà soát 12/15 kiến nghị, đang đôn đốc 3 kiến nghị còn lại.\n- Ủy ban Mặt trận Tổ quốc Việt Nam phường: MTTQ đã giám sát 3 kiến nghị, kết quả đạt yêu cầu.")
    expect(opinions.locator("button").first).to_have_text("Đã đưa vào")
    expect(opinions.locator("button").first).to_be_disabled()
    shot(unit, "05-phieu-tra-lai-ky-truoc-phoi-hop")
    unit.locator(".task-original-doc summary").click()
    expect(unit.locator(".task-original-doc")).to_contain_text("903-TB/ĐU")
    shot(unit, "06-van-ban-goc")
    unit.evaluate("closeTaskLogModal(true)")

    # 4. Đề nghị kết thúc
    row = unit.locator("tr", has=unit.locator("text=907-TB/ĐU")).first
    row.locator(".unit-finish-request").click()
    expect(unit.locator("#taskLogState")).to_have_value("de_nghi_ket_thuc")
    expect(unit.locator(".task-required-mark")).to_have_count(2)
    unit.locator("#taskLogContent").fill("Đã hoàn thành đối chiếu kết quả với kế hoạch.")
    unit.locator("#taskLogRefNumber").fill("15-BC/UBND")
    unit.locator("#taskLogRefDate").fill("14/12/2026")
    shot(unit, "07-de-nghi-ket-thuc")
    unit.locator("#taskProgressLogForm button[type=submit]").click()
    unit.wait_for_timeout(500)
    unit.evaluate("closeTaskLogModal(true)")
    row = unit.locator("tr", has=unit.locator("text=907-TB/ĐU")).first
    expect(row.locator(".task-final-chip.is-waiting")).to_have_text("Chờ thẩm định kết thúc")
    expect(row.locator(".unit-finish-request")).to_have_count(0)
    expect(row.get_by_role("button", name="Đề nghị gia hạn")).to_have_count(0)
    shot(unit, "08-cho-tham-dinh-1366")
    unit.context.close()

    # 5. Điện thoại 390
    for height, name in [(900, "09-the-dien-thoai-390"), (500, "10-phieu-dien-thoai-ban-phim")]:
        mobile = visit(browser, "unit:UBND phường", 390, errors, height)
        expect(mobile.locator(".unit-report-sequence")).to_be_visible()
        card = mobile.locator('[data-task-card="demo-ubnd-3"]')
        expect(card.locator(".unit-return-note")).to_be_visible()
        expect(mobile.locator('[data-task-card="demo-ubnd-4"] .task-card-status')).to_have_text("Chờ thẩm định kết thúc")
        no_overflow(mobile, ".unit-task-card footer button, .unit-task-card header, .unit-kpi, .unit-report-sequence")
        if height == 900:
            card.scroll_into_view_if_needed()
            shot(mobile, name)
        else:
            card.locator(".unit-card-primary").click()
            expect(mobile.locator("#taskLogReturnNote")).to_be_visible()
            mobile.locator("#taskLogContent").focus()
            shot(mobile, name)
        mobile.context.close()

    # 6. VPĐU thẩm định kết thúc
    vpdu = visit(browser, "vpdu", 1366, errors)
    filt = vpdu.locator(".task-completion-filter")
    expect(filt).to_contain_text("Chờ thẩm định kết thúc · ")
    filt.click()
    expect(filt).to_have_attribute("aria-pressed", "true")
    cell = vpdu.locator(".completion-review-cell").first
    expect(cell.locator(".completion-review-evidence")).to_contain_text("Đề nghị kết thúc")
    shot(vpdu, "11-vpdu-cho-tham-dinh")
    count = vpdu.locator(".completion-review-cell").count()
    cell.locator("button", has_text="Trả lại").click()
    dialog = vpdu.locator("dialog.task-progress-dialog")
    dialog.locator("button[type=submit]").click()
    expect(dialog.locator("[data-review-error]")).to_have_text("Đề nghị nhập lý do trả lại.")
    shot(vpdu, "12-tra-lai-thieu-ly-do")
    dialog.locator("textarea").fill("Đề nghị bổ sung biên bản nghiệm thu.")
    dialog.locator("button[type=submit]").click()
    expect(dialog).to_have_count(0)
    expect(vpdu.locator(".completion-review-cell")).to_have_count(count - 1)
    vpdu.locator(".completion-review-cell").first.locator("button", has_text="Công nhận hoàn thành").click()
    vpdu.locator("dialog.task-progress-dialog button[type=submit]").click()
    expect(vpdu.locator(".completion-review-cell")).to_have_count(count - 2)
    shot(vpdu, "13-vpdu-sau-tham-dinh")
    vpdu.context.close()

    # 7. Manifest ứng dụng
    page = visit(browser, "unit:UBND phường", 1366, errors)
    manifest = page.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json())")
    assert manifest["short_name"] == "KT-GS Tân Mỹ" and manifest["display"] == "standalone", manifest
    for icon in manifest["icons"]:
        size = page.evaluate("src=>new Promise(r=>{const i=new Image();i.onload=()=>r(i.naturalWidth+'x'+i.naturalHeight);i.onerror=()=>r('lỗi');i.src=src})",
                             icon["src"].replace("./", BASE))
        assert size == icon["sizes"], (icon, size)
    assert page.evaluate("!!document.querySelector('link[rel=apple-touch-icon]')")
    page.context.close()

    for width in [1024, 1280, 1920]:
        page = visit(browser, "unit:UBND phường", width, errors)
        no_overflow(page, ".unit-kpi, .unit-report-sequence, .unit-finish-request, .unit-report-button")
        shot(page, f"14-don-vi-{width}")
        page.context.close()

    assert not errors, errors
    print("Đạt Phiếu 31: báo cáo lần lượt, kỳ trước, trả lại, phối hợp, đề nghị/thẩm định kết thúc, văn bản gốc, điện thoại, manifest.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
