"""Nghiệm thu nhóm Kiểm tra, giám sát: các trang con và bộ lọc nằm trên thanh điều hướng chính.

Chạy với máy chủ tĩnh ở cổng 8777. Các hàm tdn_* chạy thật trên PostgreSQL trong bộ nhớ (PGlite) qua cầu nối,
nên quyền theo tài khoản đơn vị (quản trị, Ủy ban Kiểm tra, Văn phòng Đảng ủy, Mặt trận, đơn vị chính quyền) được kiểm đúng như trên máy chủ.
"""
import json
import re
import os
import subprocess
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P41_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p41"
OUT.mkdir(parents=True, exist_ok=True)
for old in OUT.glob("*.png"):
    old.unlink()
errors = []


def run(browser, db):
    def rpc(request):
        db.stdin.write(json.dumps(request) + "\n")
        db.stdin.flush()
        return json.loads(db.stdout.readline())

    def open_page(role, width=1440, height=900):
        context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh", has_touch=width < 640, is_mobile=width < 640)
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        context.expose_function("tdnLocal", rpc)
        context.expose_function("ctkgLocal", rpc)
        context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
        page = context.new_page()
        page.set_default_timeout(8000)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(BASE + "?demo=" + role + "#tasks")
        page.wait_for_function("window.uxTasksLoaded && typeof switchPage==='function'")
        if width >= 1024:
            page.locator('.nav-item[data-nhom="kgs"]').click()
        else:
            page.evaluate("switchPage('theo-doi')")
        page.wait_for_selector("#navKgs [data-kgs-k], #navKgs [data-kgs-dtn]", state="attached")
        return page

    def shot(page, name, full=False):
        page.evaluate("document.fonts.ready")
        page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
        page.screenshot(path=OUT / f"{name}.png", animations="disabled", full_page=full)

    def no_abbr(page):
        text = page.locator("#page-theo-doi").inner_text()
        for abbr in ["UBKT", "BTV", "HĐND", "MTTQ", "THCS", "THPT", "TNHH", "KT-GS", "chốt", "lưu vết", "undefined", "null"]:
            assert abbr not in text, abbr

    # Quản trị: tổng quan 6 thẻ biểu đồ; đủ 6 nhóm chủ thể; tiêu đề trang.
    ad = open_page("admin")
    expect(ad.locator("#pageTitle")).to_have_text("Tổng quan kiểm tra, giám sát")
    expect(ad.locator('.nav-item[data-nhom="kgs"]')).to_have_class(re.compile("active"))
    expect(ad.locator("#navKgs [data-kgs]")).to_have_count(3)
    expect(ad.locator(".tdn-the")).to_have_count(6)
    expect(ad.locator("#navKgs [data-kgs-k]")).to_have_count(7)
    no_abbr(ad)
    shot(ad, "01-tong-quan")
    # Lịch qua các năm: cuộc từ chương trình năm sau và cuộc nhập theo phiếu cùng hiện; bấm cuộc hiện chi tiết tại chỗ, có thẻ tóm tắt.
    ad.evaluate("kgsMoTrang('lich')")
    # Thống kê từ 01/7/2025: các năm 2025, 2026 và 2027 (dự kiến).
    expect(ad.locator(".tdn-lich .cot")).to_have_count(3)
    ad.locator(".tdn-thc").first.click()
    expect(ad.locator("#tdnPhai .tdn-ben.chon")).to_be_visible()
    assert ad.locator("#tdnPhai .tdn-ben").count() >= 3
    no_abbr(ad)
    shot(ad, "02-lich")
    # Theo đối tượng: 52 tổ chức đảng và 11 cơ quan, đơn vị chính quyền; lọc Mặt trận chỉ còn chính quyền.
    ad.evaluate("kgsMoTrang('dt')")
    expect(ad.locator("#tdnChinh tr.d")).to_have_count(63)
    ad.locator('#navKgs [data-kgs-k="mt"]').click()
    expect(ad.locator("#tdnChinh tr.d")).to_have_count(11)
    ad.locator('#navKgs [data-kgs-k=""]').click()
    ad.locator("#tdnChuY").check()
    assert ad.locator("#tdnChinh tr.d").count() < 63
    shot(ad, "03-doi-tuong")
    ad.context.close()

    # Ủy ban Kiểm tra: cuộc trong chương trình năm sau chỉ xem tại trang theo dõi, cập nhật tại Bảng theo dõi.
    ub = open_page("ubkt")
    ub.evaluate("kgsMoTrang('lich')")
    ub.locator(".tdn-lich .cot").last.locator(".tdn-thc").first.click()
    expect(ub.locator("#tdnPhai")).to_contain_text("Kết quả")
    expect(ub.locator("#tdnPhai [data-sua]")).to_have_count(0)
    ub.locator("#tdnPhai [data-mo-ct]").click()
    expect(ub.locator("#page-chuong-trinh")).to_be_visible()
    expect(ub.locator("tr.btd-r.is-mo")).to_have_count(1)
    expect(ub.locator('#navKgs [data-kgs="ct"]')).to_have_class(re.compile("on"))
    expect(ub.locator("tr.btd-ct")).to_contain_text("Tiến độ")
    shot(ub, "08-chuong-trinh")
    # Năm 2026: Ủy ban Kiểm tra thẩm định cuộc của Mặt trận, đối chiếu tên đối tượng do Mặt trận ghi với danh mục.
    nam = ub.evaluate("window.__tdnState.raw.nam_hien_tai")
    ub.locator("#btdNamP").select_option(str(nam))
    dongMT = ub.locator("tr.btd-r", has_text="quy chế dân chủ ở cơ sở").first
    expect(dongMT.locator(".btd-tt")).to_have_text("Chờ Ủy ban Kiểm tra thẩm định")
    expect(dongMT.locator(".c-dt")).to_contain_text("Ủy ban nhân dân phường")
    dongMT.locator("td.c-tg").click()
    ub.locator("tr.btd-ct [data-td-ubkt]").click()
    td = ub.locator("tr.btd-sua form")
    expect(td.locator("h4")).to_have_text("Thẩm định kết quả giám sát")
    expect(td.locator(".tdo-chon")).to_have_count(3)
    expect(td.locator('[data-kq="dat"]')).to_be_disabled()
    td.locator('[data-kq="tra"]').click()
    expect(td.locator(".bs-loi")).to_have_text("Ghi lý do trả lại.")
    for i in range(3):
        sel = td.locator(".tdo-chon").nth(i)
        if sel.input_value() == "__":
            sel.select_option("")
    expect(td.locator("[data-con]")).to_have_text("Đã đối chiếu đủ đối tượng")
    shot(ub, "10-tham-dinh-doi-chieu")
    td.locator('[data-kq="dat"]').click()
    expect(ub.locator("tr.btd-sua")).to_have_count(0)
    expect(ub.locator("tr.btd-r", has_text="quy chế dân chủ ở cơ sở").first.locator(".btd-tt")).to_have_text("Ủy ban Kiểm tra thẩm định đạt")
    # Thời gian đầu Ủy ban Kiểm tra nhập thay Hội đồng nhân dân: khung nhập ghi tên đối tượng tự do.
    ub.locator('#btdTabs [data-tab="hd"]').click()
    ub.locator("#btdThem").click()
    k = ub.locator("tr.btd-sua form")
    expect(k.locator('select[name="chu"] option')).to_have_count(3)
    expect(k.locator(".dg.is-mo .bs-o span").last).to_have_text("Tên đối tượng")
    ub.locator("tr.btd-sua [data-huy]").click()
    ub.locator('#btdTabs [data-tab="all"]').click()
    ub.locator("#btdNamP").select_option("2027")
    expect(ub.locator("#pageTitle")).to_have_text("Bảng theo dõi kiểm tra, giám sát năm 2027")
    # Lọc theo đối tượng: cuộc năm sau đứng trước, các năm trước thu gọn ở cuối bảng.
    ub.locator("#btdBang .btd-chip", has_text="Văn phòng Đảng ủy").first.click()
    expect(ub.locator("tr.btd-nhom").last).to_contain_text("Các năm trước")
    expect(ub.locator("tr.btd-r.is-ls")).to_have_count(0)
    ub.locator("[data-ls-mo]").click()
    expect(ub.locator("tr.btd-r.is-ls")).not_to_have_count(0)
    ub.locator("[data-bo-dt]").click()
    ub.evaluate("kgsMoTrang('bt')")
    expect(ub.locator("#page-doi-chieu .ctkg-dc-t")).to_be_visible()
    expect(ub.locator("#pageTitle")).to_have_text("Đối chiếu Biểu thống kê")
    shot(ub, "09-doi-chieu")
    ub.context.close()

    # Văn phòng Đảng ủy: chỉ thấy chương trình của mình, không có nhóm khác, không có thẩm định.
    vp = open_page("vpdu")
    expect(vp.locator("#navKgs [data-kgs-k]")).to_have_count(1)
    expect(vp.locator('#navKgs [data-kgs="td"]')).to_have_count(0)
    expect(vp.locator('#navKgs [data-kgs="ct"]')).to_have_count(0)
    expect(vp.locator('#navKgs [data-kgs="bt"]')).to_have_count(0)
    expect(vp.locator("#navKgs [data-kgs]")).to_have_count(2)
    vp.evaluate("kgsMoTrang('lich')")
    expect(vp.locator(".tdn-thc")).to_have_count(1)
    no_abbr(vp)
    vp.context.close()

    # Mặt trận: giao diện đồng bộ với Ủy ban Kiểm tra (Tổng quan, Bảng theo dõi, Thẩm định); ghi tên đối tượng tự do rồi gửi Ủy ban Kiểm tra.
    mt = open_page("unit:Ủy ban MTTQ phường")
    expect(mt.locator("#navKgs [data-kgs]")).to_have_text(["Tổng quan", "Bảng theo dõi", "Thẩm định kết quả giám sát"])
    mt.locator("[data-them]").click()
    expect(mt.locator("#pageTitle")).to_have_text("Bảng theo dõi kiểm tra, giám sát")
    k = mt.locator("tr.btd-sua form")
    expect(k.locator('select[name="chu"] option')).to_have_count(4)
    k.locator('select[name="lv"]').select_option("hanh_chinh_cong")
    k.locator('select[name="tu"]').select_option("11"); k.locator('select[name="den"]').select_option("11")
    k.locator('select[name="lvb"]').select_option("Kế hoạch"); k.locator('input[name="so"]').fill("20-KH/MTTQ-BTT")
    k.locator('select[name="cq"]').select_option("Ủy ban nhân dân phường"); k.locator('textarea[name="trich"]').fill("giám sát việc giải quyết thủ tục hành chính")
    k.locator(".dg.is-mo [data-tim]").fill("Bộ phận tiếp nhận hồ sơ")
    k.locator(".dg.is-mo [data-tim]").press("Enter")
    k.locator('[data-gui="1"]').click()
    expect(k.locator(".bs-loi")).to_contain_text("nhập số thành viên")
    k.locator(".dg.is-mo [data-f=tv]").fill("5")
    expect(k.locator(".dg.is-mo .dg-ten")).to_have_text("Tổ giám sát số 1")
    shot(mt, "11-mat-tran-them-cuoc")
    k.locator('[data-gui="1"]').click()
    moiMT = mt.locator("tr.btd-r", has_text="20-KH/MTTQ-BTT").first
    expect(moiMT.locator(".btd-tt")).to_have_text("Chờ Ủy ban Kiểm tra thẩm định")
    expect(moiMT.locator(".c-dt")).to_contain_text("Bộ phận tiếp nhận hồ sơ")
    assert mt.evaluate("document.documentElement.scrollWidth<=innerWidth")
    mt.evaluate("kgsMoTrang('td')")
    mt.locator("#tdnChinh tr.d").first.click()
    mt.locator('[data-td="tra"]').click()
    expect(mt.locator("#tdnYkLoi")).to_have_text("Ghi lý do trả lại.")
    shot(mt, "06-tham-dinh")
    mt.locator('[data-td="dat"]').click()
    expect(mt.locator("#tdnChinh")).to_contain_text("Đạt")
    mt.context.close()

    # Trạm Y tế (chính quyền): không có nút thêm cuộc, chỉ thấy cuộc mình là đối tượng.
    ty = open_page("unit:Trạm Y tế")
    expect(ty.locator("[data-them]")).to_be_hidden()
    ty.context.close()

    # Điện thoại: trang con và bộ lọc nằm trong menu của hệ thống; không tràn ngang.
    ph = open_page("admin", 390, 844)
    ph.evaluate("toggleSidebar(true)")
    expect(ph.locator("#navKgs")).to_be_visible()
    expect(ph.locator('#navKgs [data-kgs="ct"]')).to_have_text("Bảng theo dõi")
    ph.evaluate("kgsMoTrang('lich')")
    expect(ph.locator(".tdn-lich")).to_be_visible()
    assert ph.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    shot(ph, "07-dien-thoai")
    ph.context.close()


def main():
    env = {**os.environ, "PGLITE_MODULE": os.environ.get("PGLITE_MODULE", "/home/claude/pgtest/node_modules/@electric-sql/pglite/dist/index.js"),
           "KTGS_TEST_PACKAGE": os.environ.get("KTGS_TEST_PACKAGE", "/home/claude/pgtest/package.json")}
    db = subprocess.Popen(["node", str(ROOT / "supabase/tests/theo-doi-nhieu-nam.pglite.mjs"), "--bridge"], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True, env=env, cwd=ROOT)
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
    print("Đạt theo dõi kiểm tra, giám sát qua các năm")


main()
