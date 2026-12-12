"""Nghiệm thu trải nghiệm tài khoản đơn vị (phối hợp Claude, ChatGPT; PGV_20261212_01).

Mặc định nguồn "Tất cả" và nhãn nguồn; dòng hạn báo cáo thứ Sáu; nhóm thẻ theo hạn; tiêu đề "Nhiệm vụ của đơn vị";
"Cần bổ sung" khi bị trả lại; thao tác phụ gọn; tài khoản VPĐU không bị ảnh hưởng. Dùng fixture/mock cục bộ.
"""
import copy
import json
import os
import re
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P35_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p35"
FIXTURE = json.loads((ROOT / "tools/demo/fixture.json").read_text(encoding="utf-8"))


def scenario():
    """Nhiệm vụ 903 của UBND phường có báo cáo cũ và bị VPĐU trả lại."""
    data = copy.deepcopy(FIXTURE)
    base = {"task_id": "demo-ubnd-3", "author_position": "Chuyên viên", "ky_bao_cao": "2026-12"}
    data["tables"]["task_progress_logs"] += [
        {**base, "id": "p35-1", "entry_type": "cap_nhat", "created_at": "2026-12-08T02:00:00Z", "author_id": "demo-unit-ubnd",
         "author_role": "unit", "author_name": "Tài khoản đơn vị", "content": "Đã rà soát 12/15 kiến nghị."},
        {**base, "id": "p35-2", "entry_type": "tra_lai", "created_at": "2026-12-10T02:00:00Z", "author_id": "demo-vpdu",
         "author_role": "vpdu", "author_name": "Văn phòng Đảng ủy", "content": "Đề nghị bổ sung số liệu cụ thể."},
    ]
    next(r for r in data["tables"]["ubkt_tasks"] if r["id"] == "demo-ubnd-3")["data"]["soLanTraLai"] = 1
    return json.dumps(data, ensure_ascii=False)


def visit(browser, role, width, errors, height=900):
    context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.route("**/tools/demo/fixture.json", lambda route: route.fulfill(body=scenario(), content_type="application/json"))
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(BASE + "?demo=" + quote(role) + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && typeof switchPage==='function'")
    page.wait_for_timeout(300)
    return page


def shot(page, name, full_page=True):
    page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
    page.screenshot(path=OUT / f"{name}.png", full_page=full_page, animations="disabled")


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # ---------- Máy tính ----------
    unit = visit(browser, "unit:UBND phường", 1366, errors)
    expect(unit.locator("#pageTitle")).to_have_text("Nhiệm vụ của đơn vị")
    expect(unit.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Tất cả")
    deadline = unit.locator(".unit-week-deadline")
    expect(deadline).to_contain_text("Hạn báo cáo tuần: thứ Sáu, 18/12/2026 · còn 3 ngày")
    expect(deadline).to_contain_text(re.compile(r"Đã báo cáo \d+/\d+ nhiệm vụ chủ trì"))
    rows = unit.locator(".task-grid-records > tr")
    for label in ["Kết luận", "Nghị quyết"]:
        expect(rows.locator(".task-source-chip", has_text=label).first).to_be_visible()
    # Thời gian chỉ còn ngày hạn; thao tác phụ nằm ở cột thao tác.
    expect(unit.locator(".task-grid-records td .unit-extension-button")).to_have_count(0)
    expect(unit.locator(".unit-secondary-actions .unit-extension-request").first).to_be_visible()
    shot(unit, "01-don-vi-may-tinh", full_page=False)
    # Chọn nguồn được ghi nhớ riêng cho tài khoản đơn vị.
    unit.evaluate("setTaskGridSource('resolution')")
    unit.reload()
    unit.wait_for_function("window.uxTasksLoaded")
    unit.wait_for_timeout(300)
    expect(unit.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Nghị quyết")
    expect(unit.locator(".task-grid-records .task-source-chip")).to_have_count(0)
    unit.context.close()

    # ---------- Điện thoại ----------
    mobile = visit(browser, "unit:UBND phường", 390, errors, height=844)
    groups = mobile.locator(".unit-card-group > h4")
    expect(groups.first).to_be_visible()
    labels = [re.sub(r"\s+\d+$", "", t.strip()) for t in groups.all_inner_texts()]
    assert labels == [l for l in ["Quá hạn", "Đến hạn tuần này", "Các nhiệm vụ khác"] if l in labels], labels
    assert "Đến hạn tuần này" in labels, labels
    card = mobile.locator(".unit-task-card[data-task-card='demo-ubnd-3']")
    expect(card.locator(".unit-return-note")).to_contain_text("Trả lại ngày")
    expect(card.locator(".task-card-status")).to_have_text("Cần bổ sung")
    expect(card.locator(".task-source-chip")).to_have_text("Kết luận")
    primary = card.locator(".unit-card-primary")
    more = card.locator(".unit-card-more")
    assert primary.bounding_box()["y"] + primary.bounding_box()["height"] <= more.bounding_box()["y"] + 1
    width = mobile.evaluate("document.documentElement.scrollWidth")
    assert width <= 392, width
    shot(mobile, "02-don-vi-dien-thoai")
    card.locator(".unit-card-primary").click()
    expect(mobile.locator("#taskLogPreviousReport")).to_contain_text("Dùng lại báo cáo gần nhất")
    shot(mobile, "03-phieu-bao-cao-dien-thoai", full_page=False)
    mobile.context.close()

    # ---------- VPĐU không bị ảnh hưởng ----------
    admin = visit(browser, "vpdu", 1366, errors)
    expect(admin.locator("#pageTitle")).to_have_text("Quản lý nhiệm vụ")
    expect(admin.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Kết luận")
    expect(admin.locator(".unit-week-deadline")).to_have_count(0)
    admin.context.close()

    bad = [e for e in errors if "favicon" not in e]
    assert not bad, bad


with sync_playwright() as p:
    browser = p.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
print("Đạt trải nghiệm đơn vị: mặc định Tất cả, nhãn nguồn, hạn báo cáo thứ Sáu, nhóm theo hạn, tiêu đề đơn vị, Cần bổ sung, dùng lại báo cáo gần nhất, thao tác phụ gọn, ghi nhớ nguồn, VPĐU không bị ảnh hưởng.")
