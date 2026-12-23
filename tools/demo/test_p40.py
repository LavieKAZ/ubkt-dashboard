"""Nghiệm thu lịch năm chương trình kiểm tra, giám sát năm 2027.

Chạy với máy chủ tĩnh ở cổng 8777. Các hàm ctkg_* chạy thật trên PostgreSQL trong bộ nhớ (PGlite) qua cầu nối,
nên quyền của quản trị, Ủy ban Kiểm tra, Văn phòng Đảng ủy được kiểm đúng như trên máy chủ.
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
for old in OUT.glob("*.png"):
    old.unlink()
errors = []
SO_CUOC = "()=>new Set([...document.querySelectorAll('#ctkgLich [data-c],#ctkgTx [data-c]')].map(e=>e.dataset.c)).size"


def run(browser, db):
    def rpc(request):
        db.stdin.write(json.dumps(request) + "\n")
        db.stdin.flush()
        return json.loads(db.stdout.readline())

    def open_page(role, width, height):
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
        return page

    def visit(role, width=1440, height=900):
        page = open_page(role, width, height)
        nav = page.locator('.nav-item[data-page="chuong-trinh"]')
        expect(nav).not_to_have_attribute("hidden", "")
        if width >= 1024:
            nav.click()
        else:
            page.evaluate("switchPage('chuong-trinh')")
        page.wait_for_selector("#ctkgLich .ctkg-the")
        return page

    def shot(page, name, full=False):
        page.evaluate("document.fonts.ready")
        page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
        page.screenshot(path=OUT / f"{name}.png", animations="disabled", full_page=full)

    # Văn phòng Đảng ủy: không thấy mục, không mở được trang.
    vp = open_page("vpdu", 1440, 900)
    expect(vp.locator('.nav-item[data-page="chuong-trinh"]')).to_be_hidden()
    vp.evaluate("switchPage('chuong-trinh')")
    expect(vp.locator("#page-chuong-trinh")).to_be_hidden()
    assert vp.evaluate("window.canAccessPage('chuong-trinh')") is False
    vp.context.close()

    # Quản trị: lịch năm đủ 12 tháng, không ô nào rớt lẻ.
    ad = visit("admin")
    ben = ad.locator("#ctkgBen")
    expect(ad.locator("#pageTitle")).to_have_text("Chương trình kiểm tra, giám sát năm 2027")
    expect(ad.locator(".ctkg-thang")).to_have_count(12)
    expect(ad.locator(".ctkg-dv-hang")).to_have_count(52)
    assert ad.evaluate(SO_CUOC) == 23
    rows = ad.evaluate("[...document.querySelectorAll('.ctkg-thang')].map(e=>Math.round(e.getBoundingClientRect().top))")
    tops = sorted(set(rows))
    assert all(rows.count(t) == len(rows) // len(tops) for t in tops), rows
    expect(ad.locator("#ctkgSvg")).to_have_count(0)
    expect(ad.locator(".ctkg-card")).to_have_count(0)
    text = ad.locator("#page-chuong-trinh").inner_text()
    for abbr in ["UBKT", "BTV", "HĐND", "MTTQ", "THCS", "THPT", "TSTN", "TP.HCM", "KT-GS", "Th1 ", "chốt", "lưu vết"]:
        assert abbr not in text, abbr
    expect(ben).to_contain_text("năm 2027")
    shot(ad, "01-lich-nam")
    shot(ad, "01b-ca-trang", full=True)

    # Bấm cuộc của Ủy ban Kiểm tra: khung bên phải hiện chi tiết, các đơn vị là đối tượng được tô trong bảng.
    ad.locator('#ctkgLich .ctkg-the[aria-label^="Kiểm tra: Kiểm tra việc thực hiện nhiệm vụ"]').first.click()
    expect(ben).to_contain_text("Ủy ban Kiểm tra")
    expect(ben).to_contain_text("Trường Trung học phổ thông Ngô Quyền")
    expect(ben.locator(".ctkg-buoc li")).to_have_count(4)
    expect(ad.locator(".ctkg-dv-hang.is-lien")).to_have_count(13)
    expect(ben.locator("[data-edit]")).to_be_visible()
    shot(ad, "02-chon-cuoc")
    ben.locator("[data-back]").click()
    expect(ben).to_contain_text("Các cuộc trong tháng")

    # Sửa cuộc của Ban Thường vụ: đổi đối tượng, thời gian, quyết định, số đảng viên.
    ad.locator('#ctkgLich .ctkg-the[aria-label^="Kiểm tra: Chỉnh trang, phát triển đô thị"]').first.click()
    ben.locator("[data-edit]").click()
    dialog = ad.locator("dialog.ctkg-dialog")
    expect(dialog.locator('select[name="chu_the"] option')).to_have_count(2)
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
    dialog.locator('input[name="dv_so"]').fill("-2")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog.locator("[role=alert]")).to_have_text("Số đảng viên là đối tượng phải là số không âm.")
    dialog.locator('input[name="dv_so"]').fill("5")
    dialog.locator('input[name="dv_chuc_danh"]').fill("Bí thư, Phó Bí thư chi bộ")
    shot(ad, "03-sua-cuoc")
    dialog.get_by_role("button", name="Lưu").click()
    expect(dialog).to_have_count(0)
    expect(ben).to_contain_text("Khu phố 3")
    expect(ben).to_contain_text("Tháng 3–5")
    expect(ben).to_contain_text("Số 05-QĐ/ĐU, ngày 02/03/2027")
    expect(ben).to_contain_text("Kiểm tra theo Điều 30 Điều lệ Đảng")
    expect(ben).to_contain_text("5 đảng viên (Bí thư, Phó Bí thư chi bộ)")
    expect(ad.locator(".ctkg-dv-hang.is-lien")).to_have_count(2)
    expect(ad.locator('#ctkgLich .ctkg-the[aria-label^="Kiểm tra: Chỉnh trang"]')).to_have_count(3)
    expect(ad.locator('#ctkgLich .ctkg-the[aria-label^="Kiểm tra: Chỉnh trang"] .ctkg-tt.is-dang')).to_have_count(3)
    expect(ad.locator('.ctkg-thang[aria-label="Tháng 5"] .ctkg-thang-tom')).to_contain_text("đảng viên")

    # Thêm cuộc mới rồi xóa.
    ad.locator("#ctkgAdd").click()
    dialog.locator('input[name="ten"]').fill("Giám sát thử nghiệm")
    dialog.locator('select[name="chu_the"]').select_option("uy_ban_kiem_tra")
    dialog.locator('select[name="loai"]').select_option("giam_sat")
    dialog.locator('select[name="tu_thang"]').select_option("9")
    dialog.locator('select[name="den_thang"]').select_option("9")
    dialog.get_by_label("Trạm Y tế", exact=True).check()
    dialog.get_by_role("button", name="Lưu").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===24")
    expect(ben).to_contain_text("Giám sát thử nghiệm")
    expect(ad.locator('.ctkg-thang[aria-label="Tháng 9"]')).to_contain_text("Giám sát thử nghiệm")
    ben.locator("[data-edit]").click()
    dialog.locator("[data-del]").click()
    ad.locator("dialog").last.get_by_role("button", name="Xóa cuộc").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===23")

    # Tìm đơn vị: thời gian và chủ thể các cuộc đơn vị sẽ nhận, mở cuộc rồi quay lại đơn vị.
    ad.locator("#ctkgFind").fill("ngo quyen")
    ad.locator("#ctkgHits button").first.click()
    expect(ben).to_contain_text("Đảng bộ trực thuộc")
    expect(ben).to_contain_text("Kế hoạch kiểm tra, giám sát")
    expect(ben.locator(".ctkg-ben-ds .ctkg-the")).to_have_count(3)
    expect(ad.locator(".ctkg-dv-hang.is-chon")).to_have_count(1)
    expect(ad.locator("#ctkgLich .ctkg-the.is-lien")).not_to_have_count(0)
    shot(ad, "04-chon-don-vi")
    selected = ben.locator("h3").inner_text()
    expect(ad.locator("#ctkgFind")).to_have_value(selected)
    for i in range(3):
        ben.locator(".ctkg-ben-ds .ctkg-the").nth(i).click()
        expect(ad.locator("#ctkgLich .ctkg-the.is-chon")).not_to_have_count(0)
        ben.get_by_role("button", name="← Quay lại đơn vị").click()
        expect(ben.locator("h3")).to_have_text(selected)
    ad.locator("#ctkgClear").click()
    expect(ad.locator("#ctkgFind")).to_have_value("")

    # Bấm tháng: số cuộc, tổ chức đảng, đảng viên của tháng.
    ad.locator('.ctkg-thang[aria-label="Tháng 4"] .ctkg-thang-h').click()
    expect(ben.locator("h3")).to_have_text("Tháng 4 năm 2027")
    expect(ben.locator(".ctkg-o-so")).to_have_count(4)
    expect(ad.locator('.ctkg-thang[aria-label="Tháng 4"]')).to_have_class("ctkg-thang is-chon")
    expect(ben).to_contain_text("Số liệu kiểm tra, giám sát tháng 4")
    shot(ad, "05-thang-4")

    # Lọc theo chủ thể và loại cuộc.
    seg = lambda g, v: ad.locator(f'.ctkg-seg[data-g="{g}"] button[data-v="{v}"]').click()
    seg("chu", "ban_thuong_vu")
    ad.wait_for_function("(" + SO_CUOC + ")()===9")
    seg("loai", "giam_sat")
    ad.wait_for_function("(" + SO_CUOC + ")()===5")
    expect(ad.locator("#ctkgLich .ctkg-the.is-kiem_tra")).to_have_count(0)
    seg("chu", "all")
    ad.wait_for_function("(" + SO_CUOC + ")()===10")
    assert ad.locator(".ctkg-dv-hang.is-trong").count() > 30
    shot(ad, "06-loc-giam-sat")
    seg("loai", "kiem_tra")
    ad.wait_for_function("(" + SO_CUOC + ")()===8")
    expect(ad.locator("#ctkgLich .ctkg-the.is-giam_sat")).to_have_count(0)
    seg("loai", "all")
    ad.wait_for_function("(" + SO_CUOC + ")()===23")
    # Kế hoạch tự kiểm tra, giám sát của tổ chức đảng trực thuộc.
    expect(ad.locator(".ctkg-thang-dv")).not_to_have_count(0)
    seg("chu", "don_vi")
    ad.wait_for_function("(" + SO_CUOC + ")()===0")
    expect(ad.locator("#ctkgLich .ctkg-the.is-dv")).not_to_have_count(0)
    expect(ad.locator(".cg-cham.is-dv.is-cho")).not_to_have_count(0)
    shot(ad, "07-to-chuc-dang")
    seg("chu", "all")

    # Đối chiếu với Biểu thống kê.
    ad.locator("#ctkgDoiChieu").click()
    bang = ad.locator(".ctkg-dc-t")
    expect(bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới").locator("td").nth(3)).to_have_text("1")
    expect(bang.locator("tr", has_text="Kiểm tra theo Điều 30 Điều lệ Đảng").locator("td").nth(1)).to_have_text("1")
    dieu30 = bang.locator("tr", has_text="Kiểm tra theo Điều 30 Điều lệ Đảng")
    expect(dieu30.locator("td").nth(5)).to_have_text("1")
    expect(dieu30.locator("td").nth(7)).to_have_text("1")
    expect(bang.locator("tr", has_text="Không thuộc Biểu thống kê").locator("td").nth(0)).to_have_text("1")
    hop = ad.locator(".ctkg-dc-box")
    hop.locator("[data-ky]").select_option("3")
    kl = bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới")
    expect(kl.locator("td").nth(0)).to_have_text("0")
    expect(kl.locator("td").nth(3)).to_have_text("1")
    kl.locator("td").nth(3).locator("button").click()
    expect(hop.locator("[data-ct]")).to_contain_text("Kiểm tra việc thi hành kỷ luật trong Đảng")
    expect(hop.locator(".ctkg-dc-nop summary").last).to_contain_text("52 Chưa nộp")
    hop.locator("[data-ky]").select_option("5")
    expect(hop.locator(".ctkg-dc-nop summary").nth(2)).to_contain_text("1 Chờ xác nhận")
    shot(ad, "08-doi-chieu")
    hop.get_by_role("button", name="Đóng").click()

    # Trùng lịch, khu phố chưa ghi tên.
    expect(ad.locator("#ctkgTrung")).to_contain_text("Trùng lịch (")
    ad.locator("#ctkgTrung").click()
    ad.locator(".ctkg-dc-box .ctkg-ds button").first.click()
    expect(ben).to_contain_text("Đề nghị đối chiếu lịch")
    expect(ad.locator(".ctkg-dc-box")).to_have_count(0)
    expect(ad.locator("#ctkgThieuKp")).to_contain_text("cuộc chưa ghi đủ tên khu phố")
    ad.locator("#ctkgThieuKp").click()
    expect(ad.locator(".ctkg-dc-box")).to_contain_text("lượt khu phố chưa ghi tên")
    ad.locator(".ctkg-dc-box [data-mc2]").first.click()
    expect(ben.locator("[data-edit]")).to_be_visible()
    expect(ad.locator(".ctkg-thang-trung")).not_to_have_count(0)
    ad.context.close()

    # Ủy ban Kiểm tra: sửa phần của mình, không sửa phần Ban Thường vụ.
    ub = visit("ubkt")
    ub.locator('#ctkgLich .ctkg-the[aria-label^="Kiểm tra: Phát triển khoa học"]').first.click()
    expect(ub.locator("#ctkgBen h3")).to_contain_text("Phát triển khoa học")
    expect(ub.locator("#ctkgBen [data-edit]")).to_have_count(0)
    ub.locator('#ctkgLich .ctkg-the[aria-label^="Giám sát: Chỉ thị số 15-CT/TU"]').first.click()
    expect(ub.locator("#ctkgBen [data-edit]")).to_be_visible()
    ub.locator("#ctkgAdd").click()
    expect(ub.locator('dialog.ctkg-dialog select[name="chu_the"] option')).to_have_count(1)
    ub.locator("dialog.ctkg-dialog [data-cancel]").click()
    ub.context.close()

    # Điện thoại.
    ph = visit("admin", 390, 844)
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ph, "09-dien-thoai")
    expect(ph.locator("#ctkgFilters")).to_be_hidden()
    ph.locator("#ctkgToggle").click()
    ph.locator("[data-v=don_vi]").click()
    ph.locator("[data-v=giam_sat]").click()
    ph.locator("#ctkgToggle").click()
    scope = "Giám sát · Tổ chức đảng trực thuộc"
    expect(ph.locator("#ctkgScope")).to_contain_text(scope)
    expect(ph.locator("#ctkgToggle")).to_contain_text(scope)
    expect(ph.locator(".ctkg-dv-hang")).to_have_count(52)
    ph.locator("#ctkgHide").check()
    assert 0 < ph.locator(".ctkg-dv-hang").count() < 52
    ph.locator("#ctkgReset").click()
    ph.locator("#ctkgHide").uncheck()
    expect(ph.locator(".ctkg-dv-hang")).to_have_count(52)
    expect(ph.locator("#ctkgScope")).to_be_hidden()
    for i, count in enumerate([2, 2, 0]):
        stat = ph.locator("#ctkgStats button").nth(i)
        expect(stat).to_contain_text(f"{count}/52")
        stat.click()
        expect(ph.locator("dialog .ctkg-ds button")).to_have_count(count)
        ph.get_by_role("dialog").get_by_role("button", name="Đóng").click()
    ph.locator('#ctkgLich .ctkg-the').first.click()
    ph.wait_for_function("Math.abs(document.querySelector('#ctkgBen').getBoundingClientRect().top)<120")
    shot(ph, "10-dien-thoai-chi-tiet")
    toast = ph.locator("#moduleToast")
    ph.evaluate("showModuleToast('Có tài khoản chờ phê duyệt','Một tài khoản đang chờ cấp quyền.')")
    expect(toast).to_be_hidden()
    assert "user-scalable=no" not in ph.locator('meta[name=viewport]').get_attribute('content')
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
    print("Đạt lịch năm chương trình kiểm tra, giám sát")


main()
