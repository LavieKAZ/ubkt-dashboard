"""Nghiệm thu Bảng theo dõi kiểm tra, giám sát năm 2027 trong nhóm Kiểm tra, giám sát và trang Đối chiếu Biểu thống kê.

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
SO_CUOC = """()=>document.querySelectorAll('#btdBang tr.btd-r[data-r^="c:"]').length"""


def run(browser, db):
    def rpc(request):
        db.stdin.write(json.dumps(request) + "\n")
        db.stdin.flush()
        return json.loads(db.stdout.readline())

    def open_page(role, width, height):
        context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh", has_touch=width < 640, is_mobile=width < 640)
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        context.expose_function("ctkgLocal", rpc)
        context.expose_function("tdnLocal", rpc)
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
        if width >= 1024:
            page.locator('.nav-item[data-nhom="kgs"]').click()
            page.locator('#navKgs [data-kgs="ct"]').click()
        else:
            page.evaluate("switchPage('chuong-trinh')")
        page.wait_for_selector("#btdBang tr.btd-r")
        return page

    def shot(page, name, full=False):
        page.evaluate("document.fonts.ready")
        page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
        page.screenshot(path=OUT / f"{name}.png", animations="disabled", full_page=full)

    # Văn phòng Đảng ủy: không thấy mục, không mở được trang.
    vp = open_page("vpdu", 1440, 900)
    vp.locator('.nav-item[data-nhom="kgs"]').click()
    expect(vp.locator('#navKgs [data-kgs="tq"]')).to_be_visible()
    expect(vp.locator('#navKgs [data-kgs="ct"]')).to_have_count(0)
    expect(vp.locator('#navKgs [data-kgs="bt"]')).to_have_count(0)
    vp.evaluate("switchPage('chuong-trinh')")
    expect(vp.locator("#page-chuong-trinh")).to_be_hidden()
    vp.evaluate("switchPage('doi-chieu')")
    expect(vp.locator("#page-doi-chieu")).to_be_hidden()
    assert vp.evaluate("window.canAccessPage('chuong-trinh')") is False
    assert vp.evaluate("window.canAccessPage('doi-chieu')") is False
    vp.context.close()

    # Quản trị: một bảng chung, cột Nội dung, Đối tượng, Thời gian, Tiến độ; thẻ chủ thể trên đầu bảng.
    ad = visit("admin")
    bang = ad.locator("#btdBang")
    expect(ad.locator("#pageTitle")).to_have_text("Bảng theo dõi kiểm tra, giám sát năm 2027")
    expect(ad.locator("#navKgs [data-kgs]")).to_have_count(3)
    expect(ad.locator('#navKgs [data-kgs="ct"]')).to_have_text("Bảng theo dõi")
    expect(ad.locator('#navKgs [data-kgs="td"]')).to_have_text("Thẩm định, đối chiếu")
    expect(ad.locator('#navKgs [data-kgs="ct"]')).to_have_class("kgs-mi on")
    expect(ad.locator("#navKgs [data-kgs-k]")).to_have_count(0)
    expect(ad.locator(".btd-bang thead th")).to_have_text(["Nội dung", "Đối tượng", "Thời gian", "Tiến độ", "Chi tiết"])
    assert ad.evaluate(SO_CUOC) == 23
    expect(ad.locator('#btdTabs [data-tab="tv"] .btd-dem')).to_have_text("9")
    expect(ad.locator("tr.btd-nhom").first).to_contain_text("Quý I năm 2027")
    expect(ad.locator("tr.btd-nhom").last).to_contain_text("Thường xuyên cả năm")
    expect(ad.locator("tr.btd-ct")).to_have_count(0)
    text = ad.locator("#page-chuong-trinh").inner_text()
    for abbr in ["UBKT", "BTV", "HĐND", "MTTQ", "THCS", "THPT", "TSTN", "TP.HCM", "KT-GS", "Th1 ", "chốt", "lưu vết"]:
        assert abbr not in text, abbr
    # Thứ tự đọc từ trái sang phải: các cột cùng một hàng, nội dung trước đối tượng, thời gian, tiến độ.
    xs = ad.evaluate("[...document.querySelectorAll('.btd-bang thead th')].map(e=>Math.round(e.getBoundingClientRect().left))")
    assert xs == sorted(xs), xs
    shot(ad, "01-bang-theo-doi")

    # Mở chi tiết ngay dưới dòng: ba ô Thông tin cuộc, Đối tượng, Tiến độ.
    dong = ad.locator("tr.btd-r", has_text="Kiểm tra việc thực hiện nhiệm vụ").first
    dong.locator("td.c-tg").click()
    ct = ad.locator("tr.btd-ct").first
    expect(ct.locator("h4")).to_have_text(["Thông tin cuộc", "Đối tượng và các lần kiểm tra, giám sát trước", "Tiến độ"])
    expect(ct).to_contain_text("Ủy ban Kiểm tra")
    expect(ct).to_contain_text("Trường Trung học phổ thông Ngô Quyền")
    expect(ct.locator(".btd-buoc li")).to_have_count(4)
    expect(ct.get_by_role("button", name="Cập nhật thông tin")).to_be_visible()
    shot(ad, "02-mo-chi-tiet")
    dong.locator("td.c-tg").click()
    expect(ad.locator("tr.btd-ct")).to_have_count(0)

    # Cập nhật cuộc của Ban Thường vụ: khung mở ngay dưới dòng (không có cửa sổ nổi), chia hai Đoàn, Tổ.
    ad.locator("tr.btd-r", has_text="Chỉnh trang, phát triển đô thị").first.locator("td.c-tg").click()
    ad.locator("tr.btd-ct").get_by_role("button", name="Cập nhật thông tin").click()
    expect(ad.locator("dialog")).to_have_count(0)
    k = ad.locator("tr.btd-sua form")
    expect(k.locator("h4")).to_have_text("Cập nhật thông tin cuộc kiểm tra, giám sát")
    expect(k.locator("h5")).to_have_text(["1Thông tin cuộc", "2Đối tượng", "3Tiến độ, kết quả"])
    expect(k.locator('select[name="chu_the"] option')).to_have_count(2)
    # Đoàn, Tổ số 1: 7 thành viên là Đoàn; thêm Khu phố 3 bằng ô tìm
    k.locator(".dg.is-mo [data-f=tv]").fill("7")
    expect(k.locator(".dg.is-mo .dg-ten")).to_have_text("Đoàn kiểm tra số 1")
    k.locator(".dg.is-mo [data-tim]").fill("khu pho 3")
    k.locator(".dg-goi button", has_text="Khu phố 3").first.click()
    expect(k.locator(".dg.is-mo .bs-chips button")).to_have_count(2)
    k.locator(".dg.is-mo [data-f=dv]").fill("3")
    k.locator(".dg.is-mo [data-f=cu]").fill("5")
    k.locator('select[name="den_thang"]').select_option("2")
    k.locator(".luu").click()
    expect(k.locator(".bs-loi")).to_have_text("Tháng kết thúc không được trước tháng bắt đầu.")
    k.locator('select[name="den_thang"]').select_option("5")
    k.locator(".luu").click()
    expect(k.locator(".bs-loi")).to_have_text("Đoàn kiểm tra số 1: số cấp ủy viên không được lớn hơn số đảng viên.")
    k.locator(".dg.is-mo [data-f=cu]").fill("2")
    k.locator(".dg.is-mo [data-f=cd]").fill("Bí thư, Phó Bí thư chi bộ")
    # Tổ kiểm tra số 2: 4 thành viên
    k.locator("[data-them-doan]").click()
    k.locator(".dg.is-mo [data-f=tv]").fill("4")
    expect(k.locator(".dg.is-mo .dg-ten")).to_have_text("Tổ kiểm tra số 2")
    k.locator(".dg.is-mo [data-f=dv]").fill("2")
    k.locator(".dg.is-mo [data-f=cu]").fill("1")
    k.locator(".dg.is-mo [data-tim]").fill("tram y te")
    k.locator(".dg-goi button", has_text="Trạm Y tế").first.click()
    expect(k.locator("[data-tong] b")).to_have_text(["2", "3", "5", "3"])
    expect(k.locator('select[name="ma_bieu"] option')).to_have_count(2)
    expect(k.locator('select[name="ma_bieu"]')).to_have_value("I_K30")
    k.locator('input[name="so_qd"]').fill("05-QĐ/ĐU")
    k.locator('input[name="ngay_qd"]').fill("31/02/2027")
    k.locator(".luu").click()
    expect(k.locator(".bs-loi")).to_have_text("Ngày quyết định không tồn tại. Đề nghị kiểm tra lại.")
    k.locator('input[name="ngay_qd"]').fill("02/03/2027")
    k.locator('input[name="so_tb"]').fill("09-TB/ĐU")
    k.locator('input[name="ngay_tb"]').fill("20/05/2027")
    k.locator('textarea[name="uu_diem"]').fill("Ban hành kế hoạch chỉnh trang đô thị kịp thời.")
    k.locator('textarea[name="han_che"]').fill("Chưa phân công theo dõi từng tuyến đường.")
    assert ad.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ad, "03-cap-nhat-cuoc")
    k.locator(".luu").click()
    expect(ad.locator("tr.btd-sua")).to_have_count(0)
    sua = ad.locator("tr.btd-r", has_text="Chỉnh trang, phát triển đô thị").first
    expect(sua.locator("td.c-tg")).to_have_text("Tháng 3–5")
    expect(sua.locator(".btd-tt")).to_have_text("Đã có thông báo kết luận")
    ct = ad.locator("tr.btd-ct").first
    expect(ct.locator(".btd-doan li")).to_have_count(2)
    expect(ct.locator(".btd-doan li").first).to_contain_text("Đoàn kiểm tra số 1")
    expect(ct.locator(".btd-doan li").first).to_contain_text("Khu phố 3")
    expect(ct.locator(".btd-doan li").nth(1)).to_contain_text("Tổ kiểm tra số 2")
    expect(ct).to_contain_text("Số 05-QĐ/ĐU, ngày 02/03/2027")
    expect(ct).to_contain_text("Kiểm tra theo Điều 30 Điều lệ Đảng")
    expect(ct).to_contain_text("5 đảng viên, trong đó 3 cấp ủy viên (Bí thư, Phó Bí thư chi bộ)")
    expect(ct.locator(".btd-kq")).to_contain_text("Ban hành kế hoạch chỉnh trang đô thị kịp thời.")
    expect(ct.locator(".btd-buoc li.is-xong")).to_have_count(3)

    # Thêm cuộc mới (khung mở trên đầu bảng) rồi xóa ngay tại khung.
    ad.locator("#btdThem").click()
    k = ad.locator("tr.btd-sua form")
    expect(k.locator("h4")).to_have_text("Thêm cuộc kiểm tra, giám sát")
    k.locator('input[name="ten"]').fill("Giám sát thử nghiệm")
    k.locator('select[name="chu_the"]').select_option("uy_ban_kiem_tra")
    k.locator('select[name="loai"]').select_option("giam_sat")
    k.locator('select[name="tu_thang"]').select_option("9")
    k.locator('select[name="den_thang"]').select_option("9")
    k.locator(".dg.is-mo [data-tim]").fill("Trạm Y tế")
    k.locator(".dg.is-mo [data-tim]").press("Enter")
    k.locator(".luu").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===24")
    moi = ad.locator("tr.btd-r", has_text="Giám sát thử nghiệm")
    expect(moi.locator("td.c-tg")).to_have_text("Tháng 9")
    expect(moi).to_have_attribute("aria-expanded", "true")
    moi.locator("xpath=following-sibling::tr[1]").get_by_role("button", name="Cập nhật thông tin").click()
    ad.locator("tr.btd-sua [data-xoa]").click()
    ad.locator("tr.btd-sua [data-xoa-ok]").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===23")

    # Xem thêm đối tượng: mở chi tiết, không đổi bộ lọc.
    ad.locator("tr.btd-r", has_text="Kiểm tra việc thực hiện nhiệm vụ").first.locator("[data-xem-them]").click()
    expect(ad.locator("tr.btd-r", has_text="Kiểm tra việc thực hiện nhiệm vụ").first).to_have_attribute("aria-expanded", "true")
    expect(ad.locator(".btd-nhan-loc")).to_have_count(0)
    ad.locator("tr.btd-r", has_text="Kiểm tra việc thực hiện nhiệm vụ").first.locator("td.c-tg").click()

    # Bấm tên đối tượng: bảng lọc theo đối tượng, có nhãn bỏ lọc.
    ad.locator("#btdBang .btd-chip", has_text="Văn phòng Đảng ủy").first.click()
    expect(ad.locator(".btd-nhan-loc")).to_be_visible()
    ad.locator("#btdTim").fill("zzzzz")
    expect(ad.locator("tr.btd-rong")).to_contain_text("Năm 2027 không có cuộc nào phù hợp với điều kiện đã chọn.")
    expect(ad.locator("#btdMoHet")).to_be_hidden()
    ad.locator("[data-bo-het]").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===23")
    expect(ad.locator(".btd-nhan-loc")).to_have_count(0)
    ad.locator("#btdBang .btd-chip", has_text="Văn phòng Đảng ủy").first.click()
    loc = ad.evaluate(SO_CUOC)
    assert 1 <= loc < 23, loc
    shot(ad, "04-loc-doi-tuong")
    ad.locator("[data-bo-dt]").click()
    ad.wait_for_function("(" + SO_CUOC + ")()===23")
    # Lọc đối tượng giữ nguyên thẻ chủ thể đang chọn; bỏ lọc thì trở về đúng số cuộc của chủ thể đó.
    ad.locator('#btdTabs [data-tab="ub"]').click()
    n_ub = ad.evaluate(SO_CUOC)
    ad.locator("#btdBang .btd-chip").first.click()
    expect(ad.locator('#btdTabs [data-tab="ub"]')).to_have_attribute("aria-selected", "true")
    ad.locator("[data-bo-dt]").click()
    assert ad.evaluate(SO_CUOC) == n_ub
    ad.locator('#btdTabs [data-tab="all"]').click()

    # Thẻ chủ thể, tìm kiếm, thời gian, mở chi tiết tất cả.
    ad.locator('#btdTabs [data-tab="tv"]').click()
    ad.wait_for_function("(" + SO_CUOC + ")()===9")
    ad.locator('#btdTabs [data-tab="all"]').click()
    ad.locator("#btdThang").select_option("4")
    expect(ad.locator("tr.btd-nhom", has_text="Thường xuyên cả năm")).to_have_count(0)
    expect(ad.locator("tr.btd-nhom", has_text="Quý III")).to_have_count(0)
    ad.locator("#btdThang").select_option("0")
    ad.locator("#btdTim").fill("chinh trang")
    ad.wait_for_function("(" + SO_CUOC + ")()===1")
    ad.locator("#btdTim").fill("")
    # Còn dòng đang mở thì nút chung là Thu gọn tất cả.
    expect(ad.locator("#btdMoHet")).to_have_text("Thu gọn tất cả")
    ad.locator("#btdMoHet").click()
    expect(ad.locator("tr.btd-ct")).to_have_count(0)
    ad.locator("#btdMoHet").click()
    expect(ad.locator("tr.btd-ct")).to_have_count(ad.locator("tr.btd-r").count())
    ad.locator("tr.btd-r td.c-tg").first.click()
    expect(ad.locator("#btdMoHet")).to_have_text("Thu gọn tất cả")
    ad.locator("#btdMoHet").click()
    expect(ad.locator("tr.btd-ct")).to_have_count(0)
    expect(ad.locator("#btdMoHet")).to_have_text("Mở chi tiết tất cả")
    ad.locator('#btdTabs [data-tab="cs"]').click()
    expect(ad.locator("#btdThem")).to_be_hidden()
    ad.locator('#btdTabs [data-tab="all"]').click()

    # Thẩm định, đối chiếu: Đối chiếu Biểu thống kê trong cùng mục.
    ad.locator('#navKgs [data-kgs="td"]').click()
    expect(ad.locator(".kgs-seg button")).to_have_text(["Thẩm định kết quả giám sát", "Đối chiếu Biểu thống kê"])
    expect(ad.locator('#navKgs [data-kgs="td"]')).to_have_class("kgs-mi on")
    ad.locator('.kgs-seg [data-kgs-td="bt"]').click()
    expect(ad.locator("#pageTitle")).to_have_text("Đối chiếu Biểu thống kê")
    expect(ad.locator('#navKgs [data-kgs="td"]')).to_have_class("kgs-mi on")
    bang = ad.locator("#page-doi-chieu .ctkg-dc-t")
    expect(bang.locator("tr", has_text="Kiểm tra việc thi hành kỷ luật của tổ chức đảng cấp dưới").locator("td").nth(3)).to_have_text("1")
    dieu30 = bang.locator("tr", has_text="Kiểm tra theo Điều 30 Điều lệ Đảng")
    # Cuộc chia 2 Đoàn, Tổ thì Biểu thống kê tính 2 cuộc.
    expect(dieu30.locator("td").nth(1)).to_have_text("2")
    expect(dieu30.locator("td").nth(5)).to_have_text("1")
    expect(dieu30.locator("td").nth(7)).to_have_text("1")
    expect(bang.locator("tr", has_text="Không thuộc Biểu thống kê").locator("td").nth(0)).to_have_text("1")
    hop = ad.locator("#page-doi-chieu")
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
    # Bấm cuộc trong bảng đối chiếu: mở Bảng theo dõi, cuộc được mở chi tiết.
    hop.locator(".ctkg-dc-t td button").first.click()
    ten = hop.locator("[data-ct] [data-mc2] b").first.inner_text()
    hop.locator("[data-ct] [data-mc2]").first.click()
    expect(ad.locator("#page-chuong-trinh")).to_be_visible()
    expect(ad.locator("tr.btd-r.is-mo").first).to_contain_text(ten)
    ad.context.close()

    # Ủy ban Kiểm tra: sửa phần của mình, không sửa phần Ban Thường vụ.
    ub = visit("ubkt")
    ub.locator("tr.btd-r", has_text="Phát triển khoa học").first.locator("td.c-tg").click()
    expect(ub.locator("tr.btd-ct").first).to_contain_text("Ban Thường vụ Đảng ủy")
    expect(ub.locator("tr.btd-ct").first.get_by_role("button", name="Cập nhật thông tin")).to_have_count(0)
    ub.locator("tr.btd-r", has_text="Chỉ thị số 15-CT/TU").first.locator("td.c-tg").click()
    expect(ub.locator("tr.btd-ct", has_text="Chỉ thị số 15-CT/TU").get_by_role("button", name="Cập nhật thông tin")).to_be_visible()
    ub.locator('#btdTabs [data-tab="ub"]').click()
    ub.locator("#btdThem").click()
    expect(ub.locator('tr.btd-sua select[name="chu_the"] option')).to_have_count(1)
    ub.locator("tr.btd-sua [data-huy]").click()
    expect(ub.locator("tr.btd-sua")).to_have_count(0)
    ub.context.close()

    # Điện thoại.
    ph = visit("admin", 390, 844)
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
    shot(ph, "09-dien-thoai")
    h = ph.evaluate("Math.round(document.querySelector('#btdBang .btd-chip').getBoundingClientRect().height)")
    assert h >= 40, h
    expect(ph.locator("tr.btd-r .btd-mui").first).to_be_visible()
    ph.locator("tr.btd-r td.c-tg").first.click()
    expect(ph.locator("tr.btd-ct")).to_have_count(1)
    assert ph.evaluate("document.documentElement.scrollWidth<=innerWidth")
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
    print("Đạt Bảng theo dõi kiểm tra, giám sát")


main()
