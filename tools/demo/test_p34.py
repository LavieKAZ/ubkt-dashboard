"""Nghiệm thu theo dõi thực hiện Nghị quyết, chương trình, kế hoạch theo phân tầng; thẩm định theo kỳ quý, năm, nhiệm kỳ.

Nhiệm vụ thực hiện Nghị quyết là nhiệm vụ của Tab Nhiệm vụ (nguồn "Nghị quyết"): đơn vị cập nhật tiến độ, nhật ký như nhiệm vụ
thông thường. VPĐU/UBKT: tổng quan phân tầng, hệ thống văn bản, thêm văn bản và chỉ tiêu, giao đơn vị, nhắc tổng hợp,
thẩm định kỳ quý, kỳ năm dựa trên kết quả các quý, kỳ thẩm định. Đơn vị: báo cáo ban hành văn bản triển khai, cập nhật tiến độ
qua nhật ký, giao diện điện thoại. Dùng fixture/mock cục bộ.
"""
import os
import re
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P34_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p34"
PDF = (ROOT / "tools/demo/minh-chung-mau.pdf").read_bytes()


def visit(browser, role, width, errors, height=900):
    context = browser.new_context(viewport={"width": width, "height": height}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.goto(BASE + "?demo=" + quote(role) + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && typeof switchPage==='function'")
    page.evaluate("switchPage('resolutions')")
    page.wait_for_selector("#page-resolutions .nq-hero")
    return page


def kpi(page, label):
    return page.locator(".nq-kpi", has=page.locator("span", has_text=re.compile("^" + re.escape(label) + "$"))).locator("b")


def shot(page, name, full_page=True):
    page.evaluate("document.fonts.ready")
    page.evaluate("document.getElementById('moduleToast')?.classList.remove('show')")
    page.screenshot(path=OUT / f"{name}.png", full_page=full_page, animations="disabled")


def toast(page, text):
    expect(page.locator(".module-toast").last).to_contain_text(text)


def close_log(page):
    page.keyboard.press("Escape")
    expect(page.locator("#taskLogModal.open")).to_have_count(0)


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # ---------- VPĐU: tổng quan ----------
    admin = visit(browser, "vpdu", 1366, errors)
    expect(admin.locator(".nq-hero h3")).to_have_text("Theo dõi thực hiện Nghị quyết, chương trình, kế hoạch")
    expect(admin.locator(".nq-ky-banner")).to_have_count(2)
    expect(admin.locator(".nq-ky-banner").first).to_contain_text("Hội nghị Ban Chấp hành Đảng bộ phường quý IV/2026")
    expect(admin.locator(".nq-ky-banner").last).to_contain_text("Năm 2026")
    for label, value in [("Văn bản theo dõi", "7"), ("Nhiệm vụ, chỉ tiêu", "8"), ("Chưa giao đơn vị", "0"), ("Đã báo cáo trong kỳ", "5/8"),
                         ("Chậm, chưa thực hiện", "1"), ("Văn bản triển khai chưa ban hành", "2")]:
        expect(kpi(admin, label)).to_have_text(value)
    expect(admin.locator(".nq-tier")).to_have_count(3)
    expect(admin.locator(".nq-tier[data-tier=trung_uong] b")).to_have_text("3")
    expect(admin.locator("#page-resolutions")).not_to_contain_text("Thông báo kết luận")
    expect(admin.locator("#page-resolutions")).not_to_contain_text("Google Sheets")
    expect(admin.locator(".nq-heat tbody tr")).to_have_count(4)
    shot(admin, "01-tong-quan-phan-tang")

    # Nhắc tổng hợp: tách nhiệm vụ kết luận, chỉ đạo và nhiệm vụ Nghị quyết.
    admin.locator(".nq-hero [data-action=remind]").click()
    remind = admin.locator("#nqFormDialog")
    expect(remind.locator(".nq-remind thead")).to_contain_text("Nhiệm vụ thực hiện Nghị quyết chưa báo cáo tuần")
    shot(admin, "02-nhac-tong-hop", full_page=False)
    remind.get_by_role("button", name="Gửi nhắc").click()
    toast(admin, "Đã nhắc")

    # ---------- Hệ thống văn bản ----------
    admin.locator(".nq-tier[data-tier=dang_uy_phuong]").click()
    expect(admin.locator(".nq-tabs [data-view=cay]")).to_have_attribute("aria-selected", "true")
    admin.get_by_role("button", name="Mở rộng tất cả").click()
    expect(admin.locator("#nq-vb-tb")).to_have_count(0)
    expect(admin.locator("#nq-row-CTR15-2 .nq-target")).to_contain_text("Chỉ tiêu: 100 %")
    expect(admin.locator("#nq-vb-vb-tu19 > .nq-node-row .nq-build")).to_have_text("Đã ban hành văn bản triển khai")
    expect(admin.locator("#nq-vb-vb-tw05 > .nq-node-row .nq-build")).to_contain_text("quá hạn")
    admin.locator("#nqSearch").fill("sổ tay")
    expect(admin.locator(".nq-tree > .nq-node")).to_have_count(1)
    admin.locator("#nqSearch").fill("")
    shot(admin, "03-he-thong-van-ban")
    # Nhật ký tiến độ dùng chung hộp nhật ký của Tab Nhiệm vụ.
    admin.locator("#nq-row-CTR15-1").get_by_role("button", name="Nhật ký tiến độ").click()
    expect(admin.locator("#taskLogModal.open")).to_be_visible()
    shot(admin, "04-nhat-ky-chung", full_page=False)
    close_log(admin)

    # Thêm văn bản Trung ương, văn bản triển khai và chỉ tiêu.
    admin.get_by_role("button", name="Thêm văn bản", exact=True).click()
    form = admin.locator("#nqFormDialog")
    form.locator("[name=loai]").select_option("nghi_quyet")
    form.locator("[name=so_hieu]").fill("06-NQ/TW")
    form.locator("[name=ngay]").fill("24/01/2022")
    form.locator("[name=co_quan]").fill("Bộ Chính trị")
    form.get_by_role("button", name="Lưu").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa nhập trích yếu.")
    form.locator("[name=trich_yeu]").fill("Nghị quyết số 06-NQ/TW ngày 24/01/2022 của Bộ Chính trị về quy hoạch, xây dựng, quản lý và phát triển bền vững đô thị Việt Nam")
    form.locator("[name=nhom]").fill("11 Nghị quyết")
    form.locator("[name=don_vi_xay_dung]").select_option("Ban Xây dựng Đảng")
    form.locator("[name=han_xay_dung]").fill("31/01/2027")
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    node = admin.locator(".nq-node", has=admin.locator(".nq-loai", has_text="Nghị quyết số 06-NQ/TW")).first
    expect(node.locator(".nq-build").first).to_contain_text("Ban Xây dựng Đảng chủ trì xây dựng văn bản triển khai · hạn 31/01/2027")
    node.locator(".nq-node-actions").first.get_by_role("button", name="Thêm nhiệm vụ").click()
    form.locator("[name=loai]").select_option("chi_tieu")
    form.locator("[name=noi_dung]").fill("Tỷ lệ khu phố có quy chế quản lý kiến trúc đô thị")
    form.get_by_role("button", name="Lưu").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chỉ tiêu phải có mục tiêu bằng số.")
    form.locator("[name=muc_tieu]").fill("100")
    form.locator("[name=don_vi_tinh]").fill("%")
    form.locator("[name=han]").fill("31/12/2027")
    shot(admin, "05-them-chi-tieu", full_page=False)
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    toast(admin, "Chưa giao đơn vị")
    row = admin.locator(".nq-item", has_text="Tỷ lệ khu phố có quy chế quản lý kiến trúc đô thị")
    expect(row).to_contain_text("Chưa giao đơn vị chủ trì")
    expect(kpi(admin, "Chưa giao đơn vị")).to_have_count(0)  # chỉ hiện ở Tổng quan
    row.get_by_role("button", name="Giao đơn vị").click()
    form.locator("[name=don_vi_chu_tri]").select_option("UBND Phường")
    form.locator("[name=phoi_hop][value='MTTQ']").check()
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    expect(row).to_contain_text("Ủy ban nhân dân phường · Phối hợp: Ủy ban Mặt trận Tổ quốc Việt Nam phường")

    # Nhiệm vụ mới có ngay ở Tab Nhiệm vụ, nguồn "Nghị quyết".
    admin.evaluate("switchPage('tasks')")
    admin.evaluate("setTaskGridSource('resolution')")
    expect(admin.locator("#taskSourceSwitcher")).to_contain_text("Nghị quyết · 9")
    expect(admin.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Nghị quyết")
    expect(admin.locator(".task-grid-records").locator("xpath=..").locator("thead")).to_contain_text("Nội dung nhiệm vụ")
    expect(admin.locator("tbody.task-grid-records", has_text="Tỷ lệ khu phố có quy chế quản lý kiến trúc đô thị")).to_have_count(1)
    expect(admin.locator("tbody.task-grid-records")).to_contain_text("Nghị quyết số 06-NQ/TW ngày 24/01/2022 của Bộ Chính trị")
    shot(admin, "06-tab-nhiem-vu-nghi-quyet", full_page=False)
    admin.locator("#page-tasks [data-task-creator]:visible").first.click()
    toast(admin, "Chọn văn bản trong Hệ thống văn bản")
    expect(admin.locator(".nq-tabs [data-view=cay]")).to_have_attribute("aria-selected", "true")
    admin.evaluate("setTaskGridSource('conclusion')")

    # Tổng quan theo nguồn "Nghị quyết": thống kê riêng, kể cả nhiệm vụ thường xuyên; bấm đơn vị mở đúng nguồn.
    admin.evaluate("switchPage('dashboard')")
    admin.evaluate("setDashboardSource('resolution')")
    expect(admin.locator("#dovOverall [aria-label^='Tổng nhiệm vụ: 9']")).to_have_count(1)
    expect(admin.locator(".dov-unit-name[data-unit='Chưa giao đơn vị']")).to_have_count(0)
    week = admin.locator(".dov-unit-row", has=admin.locator(".dov-unit-name[data-unit='UBND Phường']")).locator(".dov-unit-num", has_text="Báo cáo tuần").locator("b")
    total_ubnd = admin.evaluate("tasks.filter(t=>t.ldVanBanId&&t.unit==='UBND Phường'&&!['Hoàn thành','Tạm dừng','Không hoàn thành'].includes(taskFinalAssessment(t))&&t.tinhTrangThucHien!=='de_nghi_ket_thuc').length")
    expect(week).to_have_text(re.compile(r"^\d+/" + str(total_ubnd) + "$"))
    shot(admin, "06b-tong-quan-nghi-quyet", full_page=False)
    admin.locator(".dov-unit-name[data-unit='UBND Phường']").click()
    expect(admin.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Nghị quyết")
    rows = admin.locator(".task-grid-records > tr")
    expect(rows.first).to_be_visible()
    assert admin.evaluate("[...document.querySelectorAll('.task-grid-records > tr')].length") == admin.evaluate("tasks.filter(t=>t.ldVanBanId&&t.unit==='UBND Phường'&&!t.mergedInto).length")
    expect(admin.locator(".task-sheet-tab.is-active")).to_contain_text("Ủy ban nhân dân phường")
    # Nhiệm vụ chưa giao đơn vị có thẻ riêng.
    admin.evaluate("tasks.find(t=>t.id==='CTR15-3').unit='';setTaskGridSheet('all');")
    expect(admin.locator(".task-sheet-tab", has_text="Chưa giao đơn vị")).to_contain_text("1")
    admin.locator(".task-sheet-tab", has_text="Chưa giao đơn vị").click()
    expect(admin.locator(".task-grid-records > tr")).to_have_count(1)
    admin.evaluate("tasks.find(t=>t.id==='CTR15-3').unit='UBND Phường';setTaskGridSheet('all');setTaskGridSource('conclusion');setDashboardSource('all');switchPage('resolutions')")

    # ---------- Thẩm định kỳ quý ----------
    admin.locator(".nq-tabs [data-view=tham-dinh]").click()
    expect(admin.locator("#nqKySel")).to_have_value("ky-q4")
    for label, value in [("Chưa báo cáo trong kỳ", "4"), ("Chờ thẩm định", "5")]:
        expect(kpi(admin, label)).to_have_text(value)
    expect(admin.locator(".nq-review thead")).to_contain_text("Tiến độ báo cáo trong kỳ")
    admin.get_by_role("button", name="Lấy mức tự đánh giá cho nhiệm vụ đã báo cáo").click()
    dirty = admin.locator(".nq-review tbody tr.is-dirty").count()
    assert dirty >= 3, dirty
    admin.get_by_role("button", name=f"Lưu thẩm định ({dirty})").click()
    toast(admin, "Cần nhận xét")
    for el in admin.locator("[data-td-muc]").all():
        if el.input_value() in ("cham", "chua_thuc_hien"):
            admin.locator(f"[data-td-nx='{el.get_attribute('data-td-muc')}']").fill("Chậm so với kế hoạch; đề nghị đẩy nhanh trong tháng 12.")
    shot(admin, "07-tham-dinh-quy")
    admin.get_by_role("button", name=f"Lưu thẩm định ({dirty})").click()
    toast(admin, "Đã lưu thẩm định")
    expect(kpi(admin, "Chờ thẩm định")).to_have_text("0")
    admin.get_by_role("button", name="Kết thúc kỳ thẩm định").click()
    expect(form).to_contain_text("chưa thẩm định")
    form.get_by_role("button", name="Kết thúc kỳ thẩm định").click()
    toast(admin, "Đã kết thúc kỳ thẩm định")
    expect(admin.get_by_role("button", name="In kết quả thẩm định")).to_be_visible()
    expect(admin.locator("[data-td-muc]")).to_have_count(0)

    # ---------- Thẩm định kỳ năm: dựa trên kết quả các quý ----------
    admin.locator("#nqKySel").select_option("ky-2026")
    expect(admin.locator(".nq-review thead")).to_contain_text("Kết quả thẩm định các quý")
    expect(admin.locator(".nq-note-line")).to_contain_text("Thẩm định trên cơ sở kết quả thẩm định 3 kỳ quý")
    expect(admin.locator("#nq-td-CTR15-1 .nq-quarters")).to_contain_text("quý III/2026")
    admin.get_by_role("button", name="Lấy mức thẩm định quý gần nhất").click()
    expect(admin.locator("[data-td-muc='CTR15-1']")).not_to_have_value("")
    shot(admin, "08-tham-dinh-nam")
    for el in admin.locator("[data-td-muc]").all():
        if el.input_value() in ("cham", "chua_thuc_hien"):
            admin.locator(f"[data-td-nx='{el.get_attribute('data-td-muc')}']").fill("Còn chậm so với chỉ tiêu năm.")
    admin.locator("[data-action='save-td']").click()
    toast(admin, "Đã lưu thẩm định")

    # ---------- Kỳ thẩm định ----------
    admin.locator(".nq-tabs [data-view=ky]").click()
    expect(admin.locator(".nq-ky tbody tr", has_text="Năm 2026")).to_contain_text("Năm")
    admin.get_by_role("button", name="Mở kỳ thẩm định").click()
    expect(form.locator("[name=loai_ky]")).to_have_value("quy")
    form.locator("[name=ten]").fill("Hội nghị Ban Chấp hành Đảng bộ phường quý I/2027")
    form.locator("[name=tu_ngay]").fill("01/01/2027")
    form.locator("[name=den_ngay]").fill("31/03/2027")
    form.locator("[name=han_bao_cao]").fill("20/03/2027")
    form.locator("[name=ngay_hoi_nghi]").fill("30/02/2027")
    form.get_by_role("button", name="Mở kỳ").click()
    expect(form.locator(".nq-form-error")).to_have_text("Ngày hội nghị không hợp lệ.")
    form.locator("[name=ngay_hoi_nghi]").fill("28/03/2027")
    form.get_by_role("button", name="Mở kỳ").click()
    toast(admin, "Đã mở kỳ thẩm định")
    # Năm đang mở thì không mở thêm kỳ năm; nhiệm kỳ mở được.
    admin.get_by_role("button", name="Mở kỳ thẩm định").click()
    form.locator("[name=loai_ky]").select_option("nam")
    expect(form.locator(".nq-ky-quy")).to_be_hidden()
    form.get_by_role("button", name="Mở kỳ").click()
    expect(form.locator(".nq-form-error")).to_contain_text("Đang có kỳ năm đang thực hiện")
    form.locator("[name=loai_ky]").select_option("nhiem_ky")
    expect(form.locator("[name=ten]")).to_have_value("Nhiệm kỳ 2025 – 2030")
    shot(admin, "09-mo-ky-nhiem-ky", full_page=False)
    form.get_by_role("button", name="Mở kỳ").click()
    toast(admin, "Đã mở kỳ thẩm định")
    expect(admin.locator(".nq-ky tbody tr", has_text="Nhiệm kỳ 2025 – 2030")).to_contain_text("Đang thực hiện")
    expect(admin.locator(".nq-ky-banner")).to_have_count(3)
    shot(admin, "10-ky-tham-dinh", full_page=False)
    admin.context.close()

    # ---------- Đơn vị chủ trì: UBND phường ----------
    unit = visit(browser, "unit:UBND phường", 1366, errors)
    expect(unit.locator(".nq-hero h3")).to_have_text("Nghị quyết, chương trình, kế hoạch đơn vị thực hiện")
    for label, value in [("Nhiệm vụ được giao", "5"), ("Đã báo cáo trong kỳ", "2/4"), ("Chưa báo cáo trong kỳ", "2"),
                         ("Văn bản phải ban hành", "1"), ("Kết quả thẩm định gần nhất", "75%")]:
        expect(kpi(unit, label)).to_have_text(value)
    expect(unit.locator(".nav-item[data-page='resolutions'] .nq-nav-badge")).to_have_text("3")
    expect(unit.locator("#nq-item-CTR15-1")).to_contain_text("Ý kiến phối hợp")
    expect(unit.locator("text=NQN26-1")).to_have_count(0)
    shot(unit, "11-don-vi-chu-tri")

    # Báo cáo ban hành văn bản triển khai.
    card = unit.locator(".nq-build-card")
    card.get_by_role("button", name="Báo cáo ban hành").click()
    form = unit.locator("#nqFormDialog")
    form.locator("[name=so_hieu]").fill("18-KH/ĐU")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa chọn loại văn bản.")
    form.locator("[name=loai]").select_option("ke_hoach")
    form.locator("[name=ngay]").fill("31/02/2026")
    form.locator("[name=trich_yeu]").fill("Kế hoạch của Ban Thường vụ Đảng ủy phường thực hiện Kế hoạch số 10-KH/TU về phát triển kinh tế tư nhân")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form.locator(".nq-form-error")).to_have_text("Ngày ban hành không hợp lệ.")
    form.locator("[name=ngay]").fill("10/12/2026")
    form.locator("[name=tep]").set_input_files({"name": "Kế hoạch 18.pdf", "mimeType": "application/pdf", "buffer": PDF})
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form).to_be_hidden()
    expect(card).to_contain_text("Kế hoạch số 18-KH/ĐU ngày 10/12/2026")
    expect(kpi(unit, "Văn bản phải ban hành")).to_have_text("0")

    # Tab Theo dõi Nghị quyết của đơn vị chỉ để xem: báo cáo tại Tab Nhiệm vụ, mở đúng nhiệm vụ.
    expect(unit.locator(".nq-unit-item").get_by_role("button", name="Cập nhật tiến độ")).to_have_count(0)
    expect(kpi(unit, "Chưa báo cáo trong kỳ").locator("xpath=..")).to_contain_text("quý IV/2026 · 01/10/2026–31/12/2026")
    missing = unit.locator(".nq-unit-item", has=unit.locator(".nq-chip.is-missing")).first
    item_id = missing.get_attribute("id").removeprefix("nq-item-")
    missing.get_by_role("button", name="Báo cáo tại Tab Nhiệm vụ").click()
    expect(unit.locator("#page-tasks")).to_be_visible()
    expect(unit.locator("#taskSourceSwitcher .task-source-toggle.is-active")).to_contain_text("Nghị quyết")
    unit.locator(f"button[onclick*=\"openTaskLogModal('{item_id}',null,true)\"]:visible").first.click()
    expect(unit.locator("#taskLogModal.open")).to_be_visible()
    unit.locator("#taskLogState").select_option("dang_thuc_hien")
    unit.locator("#taskLogContent").fill("Đã triển khai đến các khu phố; tổ chức 02 hội nghị quán triệt.")
    shot(unit, "12-cap-nhat-tien-do", full_page=False)
    unit.locator("#taskProgressLogForm button[type=submit]").click()
    expect(unit.locator("tbody.task-grid-records")).to_contain_text("Đã triển khai đến các khu phố", timeout=8000)
    if unit.locator("#taskLogModal.open").count():
        close_log(unit)
    expect(unit.locator("#taskSourceSwitcher")).to_contain_text("Nghị quyết · 5")
    unit.evaluate("switchPage('resolutions')")
    expect(unit.locator(f"#nq-item-{item_id} .nq-chip.is-wait")).to_have_text("Đã báo cáo trong kỳ", timeout=8000)
    expect(kpi(unit, "Chưa báo cáo trong kỳ")).to_have_text("1")
    expect(unit.locator(f"#nq-item-{item_id}")).to_contain_text("Đã triển khai đến các khu phố")
    unit.evaluate("switchPage('tasks')")
    shot(unit, "13-don-vi-tab-nhiem-vu", full_page=False)
    unit.context.close()

    # ---------- Điện thoại ----------
    mobile = visit(browser, "unit:Ban Xây dựng Đảng", 390, errors, height=844)
    expect(mobile.locator(".nq-unit-item").first).to_be_visible()
    width = mobile.evaluate("document.documentElement.scrollWidth")
    assert width <= 392, width
    shot(mobile, "14-dien-thoai")
    mobile.context.close()

    bad = [e for e in errors if "favicon" not in e]
    assert not bad, bad


with sync_playwright() as p:
    browser = p.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
print("Đạt theo dõi lãnh đạo, chỉ đạo: tổng quan phân tầng không còn tầng thông báo kết luận, không còn đồng bộ Google Sheets, nhắc tổng hợp tách nhiệm vụ Nghị quyết, hệ thống văn bản, nhật ký tiến độ dùng chung, thêm văn bản và chỉ tiêu, giao đơn vị, nguồn Nghị quyết ở Tab Nhiệm vụ, thẩm định kỳ quý, kỳ năm dựa trên kết quả các quý, kỳ nhiệm kỳ; đơn vị báo cáo ban hành, cập nhật tiến độ qua nhật ký, giao diện điện thoại.")
