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
        context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh", has_touch=width < 640, is_mobile=width < 640)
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
    expect(dialog.locator('select[name="ma_bieu"] option')).to_have_count(2)
    expect(dialog.locator('select[name="ma_bieu"]')).to_have_value("I_K30")
    dialog.locator('input[name="so_qd"]').fill("05-QĐ/ĐU")
    dialog.locator('input[name="ngay_qd"]').fill("31/02/2027")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog.locator("[role=alert]")).to_have_text("Ngày quyết định không tồn tại. Đề nghị kiểm tra lại.")
    dialog.locator('input[name="ngay_qd"]').fill("02/03/2027")
    shot(vp, "03-sua-cuoc")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog).to_have_count(0)
    expect(card).to_contain_text("Khu phố 3")
    expect(card).to_contain_text("Tháng 3 đến tháng 5")
    expect(vp.locator(".ctkg-link")).to_have_count(2)
    expect(card).to_contain_text("Đã có quyết định số 05-QĐ/ĐU, ngày 02/03/2027")
    expect(card).to_contain_text("Kiểm tra theo Điều 30 Điều lệ Đảng")
    expect(vp.locator('.ctkg-bar[aria-label^="Kiểm tra: Chỉnh trang"] .ctkg-tt.is-dang')).to_have_count(1)
    expect(vp.locator('.ctkg-bar[aria-label^="Kiểm tra: Kiểm tra việc thi hành kỷ luật"] .ctkg-tt.is-dang')).to_have_count(1)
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
    expect(card.locator("ul:not(.ctkg-dvl) li")).to_have_count(3)
    shot(vp, "04-chon-don-vi")
    selected = card.locator("h3").inner_text()
    expect(vp.locator("#ctkgFind")).to_have_value(selected)
    for i in range(3):
        card.locator("[data-open]").nth(i).click()
        expect(vp.locator(".ctkg-bar.is-hot")).to_have_count(1)
        card.get_by_role("button", name="Quay lại đơn vị").click()
        expect(card.locator("h3")).to_have_text(selected)
    vp.locator("[data-z=fit]").click()
    expect(card).to_be_visible()
    vp.locator("[data-z=back]").click()
    expect(card.locator("h3")).to_have_text(selected)
    vp.locator("#ctkgClear").click()
    expect(vp.locator("#ctkgFind")).to_have_value("")
    # Lọc theo chủ thể và loại cuộc: chỉ hiện đúng các cuộc được chọn.
    vp.locator("[data-close]").click()
    seg = lambda g, v: vp.locator(f'.ctkg-seg[data-g="{g}"] button[data-v="{v}"]').click()
    seg("chu", "ban_thuong_vu")
    expect(vp.locator(".ctkg-bar")).to_have_count(9)
    seg("loai", "giam_sat")
    expect(vp.locator(".ctkg-bar")).to_have_count(5)
    expect(vp.locator(".ctkg-bar.is-kiem_tra")).to_have_count(0)
    seg("chu", "all")
    expect(vp.locator(".ctkg-bar")).to_have_count(10)
    assert vp.locator(".ctkg-nmrow.is-empty").count() > 30
    shot(vp, "06-loc-giam-sat")
    seg("loai", "kiem_tra")
    expect(vp.locator(".ctkg-bar")).to_have_count(8)
    expect(vp.locator(".ctkg-bar.is-giam_sat")).to_have_count(0)
    seg("loai", "all")
    expect(vp.locator(".ctkg-bar")).to_have_count(23)
    # Kế hoạch tự kiểm tra, giám sát của tổ chức đảng trực thuộc.
    expect(vp.locator(".ctkg-mini-dv.is-thin")).to_have_count(3)
    expect(vp.locator(".ctkg-mini-dv.is-thin.is-cho")).to_have_count(1)
    expect(vp.locator(".ctkg-mini-dv.is-xong")).to_have_count(0)
    seg("chu", "don_vi")
    expect(vp.locator(".ctkg-bar")).to_have_count(0)
    expect(vp.locator(".ctkg-mini-dv:not(.is-thin)")).to_have_count(3)
    expect(vp.locator(".ctkg-dem")).not_to_have_count(0)
    shot(vp, "08-to-chuc-dang")
    seg("chu", "all")
    # Đối chiếu với Biểu thống kê.
    vp.locator("#ctkgDoiChieu").click()
    bang = vp.locator(".ctkg-dc-t")
    expect(bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới").locator("td").nth(3)).to_have_text("1")
    expect(bang.locator("tr", has_text="Kiểm tra theo Điều 30 Điều lệ Đảng").locator("td").nth(1)).to_have_text("1")
    dieu30 = bang.locator("tr", has_text="Kiểm tra theo Điều 30 Điều lệ Đảng")
    expect(dieu30.locator("td").nth(5)).to_have_text("1")
    expect(dieu30.locator("td").nth(7)).to_have_text("1")
    expect(bang.locator("tr", has_text="Không thuộc Biểu thống kê").locator("td").nth(0)).to_have_text("1")
    shot(vp, "09-doi-chieu")
    hop = vp.locator(".ctkg-dc-box")
    hop.locator("[data-ky]").select_option("3")
    kl = bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới")
    expect(kl.locator("td").nth(0)).to_have_text("0")
    expect(kl.locator("td").nth(3)).to_have_text("1")
    kl.locator("td").nth(3).locator("button").click()
    expect(hop.locator("[data-ct]")).to_contain_text("Kiểm tra việc thi hành kỷ luật trong Đảng")
    expect(hop.locator(".ctkg-dc-nop summary").last).to_contain_text("52 Chưa nộp")
    hop.locator("[data-ky]").select_option("5")
    expect(hop.locator(".ctkg-dc-nop summary").nth(2)).to_contain_text("1 Chờ xác nhận")
    shot(vp, "10-doi-chieu-thang")
    hop.get_by_role("button", name="Đóng").click()
    # Trùng lịch, khu phố chưa ghi tên, ký hiệu.
    expect(vp.locator("#ctkgTrung")).to_contain_text("Trùng lịch (")
    vp.locator("#ctkgTrung").click()
    vp.locator(".ctkg-dc-box .ctkg-ds button").first.click()
    expect(vp.locator("#ctkgCard")).to_contain_text("Đề nghị đối chiếu lịch")
    vp.locator("#ctkgCard [data-close]").click()
    expect(vp.locator("#ctkgThieuKp")).to_contain_text("cuộc chưa ghi đủ tên khu phố")
    vp.locator("#ctkgThieuKp").click()
    expect(vp.locator(".ctkg-dc-box")).to_contain_text("lượt khu phố chưa ghi tên")
    vp.locator(".ctkg-dc-box").get_by_role("button", name="Đóng").click()
    expect(vp.locator(".ctkg-unknown")).to_have_count(0)
    vp.locator('[data-z="ky"]').click()
    expect(vp.locator("#ctkgKy")).to_be_visible()
    shot(vp, "11-ky-hieu")
    vp.locator('[data-z="ky"]').click()
    # Cuộn xuống cuối: hàng tháng vẫn ở trên, không cuộn quá phần sơ đồ.
    box = vp.locator("#ctkgSvg").bounding_box()
    vp.mouse.move(box["x"] + 700, box["y"] + 400)
    for _ in range(12):
        vp.mouse.wheel(0, 2000)
    vp.wait_for_timeout(200)
    head = vp.locator(".ctkg-head .ctkg-mon-l").first.bounding_box()
    assert box["y"] <= head["y"] <= box["y"] + 40, head
    last = vp.locator(".ctkg-nmrow").last.bounding_box()
    assert box["y"] + box["height"] - 80 <= last["y"] + last["height"] <= box["y"] + box["height"], last
    for _ in range(6):
        vp.mouse.wheel(3000, 0)
    vp.wait_for_timeout(200)
    name = vp.locator(".ctkg-nmrow .ctkg-nm").first.bounding_box()
    assert box["x"] <= name["x"] <= box["x"] + 260, name
    shot(vp, "07-cuon-cuoi")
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
    expect(ph.locator("#ctkgFilters")).to_be_hidden()
    ph.locator("#ctkgToggle").click()
    ph.locator("[data-v=don_vi]").click()
    ph.locator("[data-v=giam_sat]").click()
    ph.locator("#ctkgToggle").click()
    scope = "Giám sát · Tổ chức đảng trực thuộc"
    expect(ph.locator("#ctkgScope")).to_contain_text(scope)
    expect(ph.locator("#ctkgToggle")).to_contain_text(scope)
    expect(ph.locator(".ctkg-row")).to_have_count(52)
    ph.locator("#ctkgHide").check()
    assert 0 < ph.locator(".ctkg-row").count() < 52
    ph.locator("#ctkgReset").click()
    expect(ph.locator(".ctkg-row")).to_have_count(52)
    expect(ph.locator("#ctkgScope")).to_be_hidden()
    for i, count in enumerate([2, 2, 0]):
        stat = ph.locator("#ctkgStats button").nth(i)
        expect(stat).to_contain_text(f"{count}/52")
        stat.click()
        expect(ph.locator("dialog .ctkg-ds button")).to_have_count(count)
        ph.get_by_role("dialog").get_by_role("button", name="Đóng").click()
    toast = ph.locator("#moduleToast")
    ph.evaluate("showModuleToast('Có tài khoản chờ phê duyệt','Một tài khoản đang chờ cấp quyền.')")
    expect(toast).to_be_hidden()
    ph.emulate_media(reduced_motion="reduce")
    assert ph.evaluate("getComputedStyle(document.querySelector('#ctkgSvg')).touchAction === 'none'")
    assert ph.evaluate("getComputedStyle(document.body).touchAction !== 'none'")
    assert "user-scalable=no" not in ph.locator('meta[name=viewport]').get_attribute('content')
    ph.select_option("#ctkgMonth", "5")
    svg = ph.locator("#ctkgSvg")
    svg.evaluate("e=>e.scrollIntoView({block:'center'})")
    center = """() => {
        const svg=document.querySelector('#ctkgSvg').getBoundingClientRect();
        const m=document.querySelector('.ctkg-head [data-month="5"]:not([style*="display:none"])');
        const r=[m,m.nextElementSibling].find(x=>x.getBoundingClientRect().width).getBoundingClientRect();
        return Math.abs(r.x+r.width/2-svg.x-svg.width/2)<2;
    }"""
    for mode in ["in","out"]:
        ph.locator(f"[data-z={mode}]").click()
        ph.wait_for_function(center)
    box = svg.bounding_box()
    x,y = box["x"]+box["width"]/2,box["y"]+box["height"]/2
    scale = "()=>document.querySelector('#ctkgWorld').getCTM().a"
    before = ph.evaluate(scale)
    viewport = ph.evaluate("visualViewport.scale")
    session = ph.context.new_cdp_session(ph)
    for dist in (30,50,80,100,0):
        session.send("Input.dispatchTouchEvent", {
            "type":"touchStart" if dist==30 else "touchMove" if dist else "touchEnd",
            "touchPoints":[{"x":x+sign*dist,"y":y,"id":sign+1} for sign in [-1,1]] if dist else []
        })
    ph.wait_for_function(f"({scale})() > {before}")
    assert ph.evaluate("visualViewport.scale")==viewport
    ph.locator("[data-z=fit]").click()
    expect(ph.locator("[data-z=back]")).to_be_hidden()
    ph.evaluate("showModuleToast('Đã lưu','Đã lưu thông tin.')")
    expect(toast).to_be_visible()
    ph.evaluate("switchPage('tasks');showModuleToast('Có tài khoản chờ phê duyệt','Một tài khoản đang chờ cấp quyền.')")
    expect(toast).to_be_visible()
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
