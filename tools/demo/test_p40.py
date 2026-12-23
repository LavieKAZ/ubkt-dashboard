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
        page.wait_for_selector("#page-chuong-trinh .ctkg-thang")
        return page

    def shot(page, name):
        page.evaluate("document.fonts.ready")
        page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
        page.screenshot(path=OUT / f"{name}.png", animations="disabled")

    # Văn phòng Đảng ủy: xem theo tháng, theo tổ chức đảng; chỉ sửa được phần Ban Thường vụ.
    vp = visit("vpdu")
    expect(vp.locator("#pageTitle")).to_have_text("Chương trình kiểm tra, giám sát năm 2027")
    expect(vp.locator("#ctkgSvg")).to_have_count(0)
    expect(vp.locator("#ctkgAdd")).to_be_visible()
    view = vp.locator("#ctkgView")
    # Cả năm: bảng 12 tháng.
    vp.locator('[data-th="nam"]').first.click()
    expect(view.locator(".ctkg-bang tbody tr")).to_have_count(12)
    thang4 = view.locator(".ctkg-bang tbody tr").nth(3)
    expect(thang4.locator("td").nth(0)).to_have_text("3")
    expect(thang4.locator("td").nth(1)).to_have_text("1")
    text = vp.locator("#page-chuong-trinh").inner_text()
    for abbr in ["UBKT", "BTV", "HĐND", "MTTQ", "THCS", "THPT", "TSTN", "TP.HCM", "KT-GS"]:
        assert abbr not in text, abbr
    shot(vp, "01-ca-nam")
    # Tháng 4: số cuộc, tổ chức đảng, đảng viên; danh sách theo chủ thể.
    thang4.locator("th button").click()
    tong = view.locator(".ctkg-tong .ctkg-o")
    expect(tong.nth(0)).to_contain_text("3")
    expect(tong.nth(0)).to_contain_text("Cuộc kiểm tra")
    expect(tong.nth(1)).to_contain_text("Cuộc giám sát")
    expect(view.locator(".ctkg-tong")).to_contain_text("Tổ chức đảng là đối tượng")
    expect(view.locator(".ctkg-tong")).to_contain_text("Đảng viên là đối tượng")
    expect(view.locator(".ctkg-nhom").nth(0).locator(".ctkg-cuoc")).to_have_count(2)
    expect(view.locator(".ctkg-nhom").nth(1).locator(".ctkg-cuoc")).to_have_count(2)
    expect(view.locator(".ctkg-dvt li")).to_have_count(2)
    shot(vp, "02-thang-4")
    # Cuộc của Ủy ban Kiểm tra: mở ngay tại dòng, không có nút sửa.
    kl = view.locator('.ctkg-cuoc:has-text("Kiểm tra việc thi hành kỷ luật trong Đảng")')
    kl.locator(":scope > summary").click()
    expect(kl.locator(":scope > .ctkg-ct")).to_be_visible()
    expect(kl.locator("[data-edit]")).to_have_count(0)
    expect(vp.locator("#ctkgCard")).to_have_count(0)
    # Sửa cuộc của Ban Thường vụ: đối tượng, quyết định, số đảng viên.
    ct = view.locator('.ctkg-cuoc:has-text("Chỉnh trang, phát triển đô thị")')
    ct.locator(":scope > summary").click()
    ct.locator("[data-edit]").click()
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
    dialog.locator('input[name="so_qd"]').fill("05-QĐ/ĐU")
    dialog.locator('input[name="ngay_qd"]').fill("31/02/2027")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog.locator("[role=alert]")).to_have_text("Ngày quyết định không tồn tại. Đề nghị kiểm tra lại.")
    dialog.locator('input[name="ngay_qd"]').fill("02/03/2027")
    dialog.locator('input[name="dv_so"]').fill("3")
    dialog.locator('input[name="dv_chuc_danh"]').fill("Bí thư, Phó Bí thư chi bộ")
    shot(vp, "03-sua-cuoc")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog).to_have_count(0)
    expect(vp.locator('.ctkg-thang [data-th="3"]')).to_have_attribute("aria-pressed", "true")
    mo = view.locator('.ctkg-cuoc[open]:has-text("Chỉnh trang, phát triển đô thị")')
    expect(mo).to_contain_text("Đã có quyết định số 05-QĐ/ĐU, ngày 02/03/2027")
    expect(mo).to_contain_text("3 đảng viên (Bí thư, Phó Bí thư chi bộ)")
    expect(mo).to_contain_text("Khu phố 3")
    expect(view.locator(".ctkg-tong")).to_contain_text("3")
    # Thêm cuộc mới rồi xóa.
    vp.locator("#ctkgAdd").click()
    dialog.locator('input[name="ten"]').fill("Giám sát thử nghiệm")
    dialog.locator('select[name="loai"]').select_option("giam_sat")
    dialog.locator('select[name="tu_thang"]').select_option("9")
    dialog.locator('select[name="den_thang"]').select_option("9")
    dialog.get_by_label("Trạm Y tế", exact=True).check()
    dialog.get_by_role("button", name="Lưu").click()
    them = view.locator('.ctkg-cuoc[open]:has-text("Giám sát thử nghiệm")')
    expect(them).to_have_count(1)
    expect(vp.locator('.ctkg-thang [data-th="9"]')).to_have_attribute("aria-pressed", "true")
    them.locator("[data-edit]").click()
    dialog.locator("[data-del]").click()
    vp.locator("dialog").last.get_by_role("button", name="Xóa cuộc").click()
    expect(view.locator('.ctkg-cuoc:has-text("Giám sát thử nghiệm")')).to_have_count(0)
    # Theo tổ chức đảng: thời gian, chủ thể; tìm không dấu.
    vp.locator('.ctkg-seg[data-g="xem"] button[data-v="don_vi"]').click()
    expect(view.locator(".ctkg-dv")).to_have_count(52)
    vp.locator("#ctkgFind").fill("ngo quyen")
    expect(view.locator(".ctkg-dv:visible")).to_have_count(1)
    nq = view.locator(".ctkg-dv:visible")
    expect(nq.locator(".ctkg-dvc")).to_have_count(3)
    expect(nq.locator(":scope > summary")).to_contain_text("Tháng 1 đến tháng 2")
    expect(nq.locator(":scope > summary")).to_contain_text("Ủy ban Kiểm tra")
    nq.locator(":scope > summary").click()
    expect(nq.locator(":scope > .ctkg-ct")).to_contain_text("Kế hoạch của đơn vị")
    shot(vp, "04-theo-to-chuc-dang")
    vp.locator("#ctkgFind").fill("")
    vp.locator("#ctkgChiCo").check()
    co = view.locator(".ctkg-dv:visible").count()
    assert 10 < co < 52, co
    vp.locator("#ctkgChiCo").uncheck()
    # Lọc theo chủ thể, loại cuộc (xem theo tháng 4).
    vp.locator('.ctkg-seg[data-g="xem"] button[data-v="thang"]').click()
    vp.locator('.ctkg-thang [data-th="4"]').click()
    seg = lambda g, v: vp.locator(f'.ctkg-seg[data-g="{g}"] button[data-v="{v}"]').click()
    seg("chu", "ban_thuong_vu")
    expect(view.locator(".ctkg-nhom h3")).to_have_count(1)
    seg("loai", "giam_sat")
    expect(view.locator(".ctkg-cuoc:not(.is-thuong_xuyen)")).to_have_count(0)
    seg("chu", "all")
    expect(view.locator(".ctkg-cuoc.is-giam_sat")).to_have_count(1)
    seg("chu", "don_vi")
    expect(view.locator(".ctkg-tong")).to_contain_text("Nội dung giám sát của tổ chức đảng trực thuộc")
    expect(view.locator(".ctkg-dvt li")).to_have_count(1)
    shot(vp, "05-loc-to-chuc-dang")
    vp.locator("#ctkgReset").click()
    expect(view.locator(".ctkg-cuoc:not(.is-thuong_xuyen)")).to_have_count(4)
    # Đối chiếu với Biểu thống kê.
    vp.locator("#ctkgDoiChieu").click()
    bang = vp.locator(".ctkg-dc-t")
    hop = vp.locator(".ctkg-dc-box")
    hop.locator("[data-ky]").select_option("nam")
    expect(bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới").locator("td").nth(3)).to_have_text("1")
    expect(bang.locator("tr", has_text="Không thuộc Biểu thống kê").locator("td").nth(0)).to_have_text("1")
    hop.locator("[data-ky]").select_option("3")
    kl3 = bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới")
    expect(kl3.locator("td").nth(0)).to_have_text("0")
    kl3.locator("td").nth(3).locator("button").click()
    expect(hop.locator("[data-ct]")).to_contain_text("Kiểm tra việc thi hành kỷ luật trong Đảng")
    hop.locator("[data-ct] [data-mc2]").first.click()
    expect(view.locator('.ctkg-cuoc[open]:has-text("Kiểm tra việc thi hành kỷ luật trong Đảng")')).to_have_count(1)
    expect(vp.locator('.ctkg-thang [data-th="4"]')).to_have_attribute("aria-pressed", "true")
    # Trùng lịch, khu phố chưa ghi tên: mở đúng đơn vị, cuộc ngay tại chỗ.
    vp.locator("#ctkgTrung").click()
    vp.locator(".ctkg-dc-box .ctkg-ds button").first.click()
    expect(view.locator(".ctkg-dv[open]")).to_contain_text("Đề nghị đối chiếu lịch")
    vp.locator("#ctkgThieuKp").click()
    expect(vp.locator(".ctkg-dc-box")).to_contain_text("lượt khu phố chưa ghi tên")
    vp.locator(".ctkg-dc-box .ctkg-ds button").first.click()
    expect(view.locator(".ctkg-cuoc[open]")).to_have_count(1)
    vp.context.close()

    # Ủy ban Kiểm tra: sửa phần của mình, không sửa phần Ban Thường vụ.
    ub = visit("ubkt")
    ub.locator('.ctkg-thang [data-th="4"]').click()
    v2 = ub.locator("#ctkgView")
    kh = v2.locator('.ctkg-cuoc:has-text("Phát triển khoa học")')
    kh.locator(":scope > summary").click()
    expect(kh.locator("[data-edit]")).to_have_count(0)
    c15 = v2.locator('.ctkg-cuoc:has-text("Chỉ thị số 15-CT/TU")')
    c15.locator(":scope > summary").click()
    expect(c15.locator("[data-edit]")).to_be_visible()
    ub.context.close()

    # Điện thoại.
    ph = visit("vpdu", 390, 844)
    ph.locator('.ctkg-thang [data-th="4"]').click()
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ph, "06-dien-thoai")
    ph.locator('.ctkg-seg[data-g="xem"] button[data-v="don_vi"]').click()
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ph, "07-dien-thoai-to-chuc-dang")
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
