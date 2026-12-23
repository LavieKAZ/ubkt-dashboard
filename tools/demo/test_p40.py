"""Nghiệm thu sơ đồ chương trình kiểm tra, giám sát năm 2027.

Chạy với máy chủ tĩnh ở cổng 8777. Các hàm ctkg_* chạy thật trên PostgreSQL trong bộ nhớ (PGlite) qua cầu nối,
nên quyền của Văn phòng Đảng ủy, Ủy ban Kiểm tra được kiểm đúng như trên máy chủ.
"""
import json
import os
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P40_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p40"
OUT.mkdir(parents=True, exist_ok=True)
errors = []


def run(browser, db):
    def rpc(request):
        db.stdin.write(json.dumps(request) + "\n")
        db.stdin.flush()
        return json.loads(db.stdout.readline())

    def visit(role, width=1440, height=900):
        context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        context.expose_function("ctkgLocal", rpc)
        context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
        page = context.new_page()
        page.set_default_timeout(8000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(BASE + "?demo=" + role + "#tasks")
        page.wait_for_function("window.uxTasksLoaded && typeof switchPage==='function'")
        nav = page.locator('.nav-item[data-page="chuong-trinh"]')
        expect(nav).not_to_have_attribute("hidden", "")
        if width >= 1024:
            nav.click()
        else:
            page.evaluate("switchPage('chuong-trinh')")
        page.wait_for_selector("#page-chuong-trinh .ctkg-bar")
        return page

    def shot(page, name):
        page.evaluate("document.fonts.ready")
        page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
        page.screenshot(path=OUT / f"{name}.png", animations="disabled")

    # Văn phòng Đảng ủy: thấy cả hai làn, chỉ sửa được phần Ban Thường vụ.
    vp = visit("vpdu")
    expect(vp.locator("#pageTitle")).to_have_text("Chương trình kiểm tra, giám sát năm 2027")
    expect(vp.locator(".ctkg-row")).to_have_count(52)
    expect(vp.locator(".ctkg-bar")).to_have_count(23)
    expect(vp.locator("#ctkgAdd")).to_be_visible()
    text = vp.locator("#page-chuong-trinh").inner_text() + vp.locator("#ctkgSvg").evaluate("e=>e.textContent")
    for abbr in ["UBKT", "BTV", "HĐND", "MTTQ", "THCS", "THPT", "TSTN", "TP.HCM", "KT-GS"]:
        assert abbr not in text, abbr
    shot(vp, "01-toan-canh")
    # Bấm cuộc của Ủy ban Kiểm tra: xem được, không có nút sửa.
    vp.locator('.ctkg-bar[aria-label^="Kiểm tra: Kiểm tra việc thực hiện nhiệm vụ"]').click()
    card = vp.locator("#ctkgCard")
    expect(card).to_contain_text("Ủy ban Kiểm tra")
    expect(card).to_contain_text("Trường Trung học phổ thông Ngô Quyền")
    expect(card.locator("[data-edit]")).to_have_count(0)
    expect(vp.locator(".ctkg-link")).to_have_count(13)
    shot(vp, "02-chon-cuoc")
    card.locator("[data-close]").click()
    # Sửa cuộc của Ban Thường vụ: đổi đối tượng.
    vp.locator('.ctkg-bar[aria-label^="Kiểm tra: Chỉnh trang, phát triển đô thị"]').click()
    card.locator("[data-edit]").click()
    dialog = vp.locator("dialog.ctkg-dialog")
    expect(dialog.locator('select[name="chu_the"] option')).to_have_count(1)
    dialog.locator("#ctkgPickFind").fill("khu pho 3")
    dialog.get_by_label("Khu phố 3", exact=True).check()
    expect(dialog.locator("[data-count]")).to_have_text("Đã chọn 2 tổ chức đảng")
    dialog.locator('select[name="den_thang"]').select_option("2")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog.locator("[role=alert]")).to_have_text("Tháng kết thúc không được trước tháng bắt đầu.")
    dialog.locator('select[name="den_thang"]').select_option("5")
    shot(vp, "03-sua-cuoc")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog).to_have_count(0)
    expect(card).to_contain_text("Khu phố 3")
    expect(card).to_contain_text("Tháng 3 đến tháng 5")
    expect(vp.locator(".ctkg-link")).to_have_count(2)
    # Thêm cuộc mới rồi xóa.
    vp.locator("#ctkgAdd").click()
    dialog.locator('input[name="ten"]').fill("Giám sát thử nghiệm")
    dialog.locator('select[name="loai"]').select_option("giam_sat")
    dialog.locator('select[name="tu_thang"]').select_option("9")
    dialog.locator('select[name="den_thang"]').select_option("9")
    dialog.get_by_label("Trạm Y tế", exact=True).check()
    dialog.get_by_role("button", name="Lưu").click()
    expect(vp.locator(".ctkg-bar")).to_have_count(24)
    expect(card).to_contain_text("Giám sát thử nghiệm")
    card.locator("[data-edit]").click()
    dialog.locator("[data-del]").click()
    vp.locator("dialog").last.get_by_role("button", name="Xóa cuộc").click()
    expect(vp.locator(".ctkg-bar")).to_have_count(23)
    # Tìm đơn vị, xem các cuộc đơn vị sẽ nhận.
    vp.locator("#ctkgFind").fill("ngo quyen")
    vp.locator("#ctkgHits button").first.click()
    expect(card).to_contain_text("Đảng bộ trực thuộc")
    expect(card).to_contain_text("Kế hoạch kiểm tra, giám sát năm 2027")
    expect(card.locator("li")).to_have_count(3)
    shot(vp, "04-chon-don-vi")
    # Lọc: tắt Ban Thường vụ.
    vp.locator("[data-close]").click()
    vp.locator('.ctkg-chip[data-f="ban_thuong_vu"]').click()
    expect(vp.locator(".ctkg-bar:not(.is-off)")).to_have_count(14)
    vp.context.close()

    # Ủy ban Kiểm tra: sửa phần của mình, không sửa phần Ban Thường vụ.
    ub = visit("ubkt")
    ub.locator('.ctkg-bar[aria-label^="Kiểm tra: Phát triển khoa học"]').click()
    expect(ub.locator("#ctkgCard [data-edit]")).to_have_count(0)
    ub.locator('.ctkg-bar[aria-label^="Giám sát: Chỉ thị số 15-CT/TU"]').click()
    expect(ub.locator("#ctkgCard [data-edit]")).to_be_visible()
    ub.context.close()

    # Điện thoại.
    ph = visit("vpdu", 390, 844)
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ph, "05-dien-thoai")
    ph.context.close()


def main():
    env = {**os.environ, "PGLITE_MODULE": os.environ.get("PGLITE_MODULE", "/home/claude/pgtest/node_modules/@electric-sql/pglite/dist/index.js"),
           "KTGS_TEST_PACKAGE": os.environ.get("KTGS_TEST_PACKAGE", "/home/claude/pgtest/package.json")}
    db = subprocess.Popen(["node", str(ROOT / "supabase/tests/chuong-trinh-ktgs.pglite.mjs"), "--bridge"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env=env, cwd=ROOT)
    try:
        assert db.stdout.readline().strip() == "ready"
        with sync_playwright() as p:
            browser = p.chromium.launch()
            run(browser, db)
            browser.close()
    finally:
        db.kill()
    bad = [e for e in errors if "favicon" not in e]
    assert not bad, bad
    print("Đạt sơ đồ chương trình kiểm tra, giám sát")


main()
