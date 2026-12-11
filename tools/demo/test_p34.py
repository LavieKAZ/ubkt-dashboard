"""Nghiệm thu theo dõi thực hiện Nghị quyết, chương trình, kế hoạch theo phân tầng và kỳ hội nghị Ban Chấp hành.

VPĐU/UBKT: tổng quan, phân tầng, bảng màu theo kỳ, hệ thống văn bản (kể cả thông báo kết luận), thêm văn bản và chỉ tiêu,
nhắc tổng hợp, thẩm định kỳ, trả lại, kết thúc kỳ đánh giá, mở kỳ mới. Đơn vị: báo cáo ban hành văn bản triển khai, cập nhật,
báo cáo kết quả kỳ, báo cáo lại, ý kiến phối hợp, giao diện điện thoại. Dùng fixture/mock cục bộ.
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


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # ---------- VPĐU: tổng quan ----------
    admin = visit(browser, "vpdu", 1366, errors)
    expect(admin.locator(".nq-hero h3")).to_have_text("Theo dõi thực hiện Nghị quyết, chương trình, kế hoạch")
    expect(admin.locator(".nq-ky-banner")).to_contain_text("Hội nghị Ban Chấp hành Đảng bộ phường quý IV/2026")
    for label, value in [("Văn bản theo dõi", "7"), ("Nhiệm vụ, chỉ tiêu", "8"), ("Đã gửi báo cáo kỳ", "3/8"),
                         ("Chờ thẩm định", "3"), ("Chậm, chưa thực hiện", "1"), ("Văn bản triển khai chưa ban hành", "2")]:
        expect(kpi(admin, label)).to_have_text(value)
    expect(admin.locator(".nq-tier[data-tier=trung_uong] b")).to_have_text("3")
    expect(admin.locator(".nq-tier[data-tier=thanh_uy] b")).to_have_text("2")
    expect(admin.locator(".nq-tier[data-tier=dang_uy_phuong] b")).to_have_text("2")
    expect(admin.locator(".nq-tier.is-tb")).to_contain_text("Thông báo kết luận")
    expect(admin.locator(".nq-heat tbody tr")).to_have_count(4)
    expect(admin.locator(".nq-heat tbody tr", has_text="Ủy ban nhân dân phường").locator("td").last).to_contain_text("75%")
    shot(admin, "01-tong-quan-phan-tang")

    # Nhắc tổng hợp.
    admin.get_by_role("button", name="Nhắc đơn vị báo cáo").click()
    remind = admin.locator("#nqFormDialog")
    expect(remind.locator(".nq-remind thead")).to_contain_text("chưa gửi báo cáo kỳ")
    expect(remind.locator(".nq-remind tbody tr", has_text="Ủy ban Kiểm tra Đảng ủy").locator("td").nth(2)).to_have_text("1")
    shot(admin, "02-nhac-tong-hop", full_page=False)
    remind.get_by_role("button", name="Gửi nhắc").click()
    toast(admin, "Đã nhắc")

    # ---------- Hệ thống văn bản ----------
    admin.locator(".nq-tier[data-tier=dang_uy_phuong]").click()
    expect(admin.locator(".nq-tabs [data-view=cay]")).to_have_attribute("aria-selected", "true")
    admin.get_by_role("button", name="Mở rộng tất cả").click()
    expect(admin.locator("#nq-row-CTR15-2 .nq-target")).to_contain_text("Đạt 99 % · 99%")
    expect(admin.locator("#nq-vb-vb-tu19 > .nq-node-row .nq-build")).to_have_text("Đã ban hành văn bản triển khai")
    expect(admin.locator("#nq-vb-vb-tw05 > .nq-node-row .nq-build")).to_contain_text("quá hạn")
    expect(admin.locator("#nq-vb-tb .nq-tb").first).to_contain_text("TB/ĐU")
    admin.locator("#nqSearch").fill("sổ tay")
    expect(admin.locator(".nq-tree > .nq-node")).to_have_count(1)
    admin.locator("#nqSearch").fill("")
    shot(admin, "03-he-thong-van-ban")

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
    shot(admin, "04-them-van-ban", full_page=False)
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    node = admin.locator(".nq-node", has=admin.locator(".nq-loai", has_text="Nghị quyết số 06-NQ/TW")).first
    expect(node.locator(".nq-build").first).to_contain_text("Ban Xây dựng Đảng chủ trì xây dựng văn bản triển khai · hạn 31/01/2027")
    node.locator(".nq-node-actions").first.get_by_role("button", name="Thêm văn bản triển khai").click()
    expect(form.locator("[name=cap]")).to_have_value("thanh_uy")
    form.locator("[name=cap]").select_option("trung_uong")
    form.locator("[name=loai]").select_option("ket_luan")
    form.locator("[name=so_hieu]").fill("224-KL/TW")
    form.locator("[name=ngay]").fill("08/12/2025")
    form.locator("[name=trich_yeu]").fill("Kết luận số 224-KL/TW ngày 08/12/2025 của Bộ Chính trị tiếp tục thực hiện Nghị quyết số 06-NQ/TW")
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    kl = admin.locator(".nq-node", has=admin.locator(".nq-loai", has_text="Kết luận số 224-KL/TW")).first
    kl.locator(".nq-node-actions").first.get_by_role("button", name="Thêm nhiệm vụ").click()
    form.locator("[name=loai]").select_option("chi_tieu")
    form.locator("[name=noi_dung]").fill("Tỷ lệ khu phố có quy chế quản lý kiến trúc đô thị")
    form.get_by_role("button", name="Lưu").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chỉ tiêu phải có mục tiêu bằng số.")
    form.locator("[name=muc_tieu]").fill("100")
    form.locator("[name=don_vi_tinh]").fill("%")
    form.locator("[name=han]").fill("31/12/2027")
    form.locator("[name=don_vi_chu_tri]").select_option("UBND Phường")
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    expect(admin.locator(".nq-item", has_text="Tỷ lệ khu phố có quy chế quản lý kiến trúc đô thị")).to_contain_text("Chỉ tiêu: 100 %")

    # ---------- Thẩm định kỳ ----------
    admin.locator(".nq-tabs [data-view=tham-dinh]").click()
    for label, value in [("Chưa gửi báo cáo kỳ", "5"), ("Trả lại", "1"), ("Chờ thẩm định", "3")]:
        expect(kpi(admin, label)).to_have_text(value)
    admin.locator("#nq-td-CTR15-2").get_by_role("button", name="Trả lại").click()
    form.get_by_role("button", name="Trả lại").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa nhập lý do trả lại.")
    form.locator("[name=ghi_chu]").fill("Bổ sung số đảng viên chưa sử dụng và lý do.")
    form.get_by_role("button", name="Trả lại").click()
    expect(kpi(admin, "Trả lại")).to_have_text("2")
    admin.get_by_role("button", name="Lấy mức tự đánh giá cho nhiệm vụ chờ thẩm định").click()
    expect(admin.locator("[data-td-muc='NQN26-1']")).to_have_value("cham")
    admin.get_by_role("button", name="Lưu thẩm định (2)").click()
    toast(admin, "Cần nhận xét")
    admin.locator("[data-td-nx='NQN26-1']").fill("Còn 06 quần chúng đang hoàn thiện hồ sơ; đề nghị đẩy nhanh trong tháng 12.")
    shot(admin, "05-tham-dinh-ky")
    admin.get_by_role("button", name="Lưu thẩm định (2)").click()
    toast(admin, "Đã lưu thẩm định")
    expect(kpi(admin, "Chờ thẩm định")).to_have_text("0")
    expect(kpi(admin, "Chậm tiến độ")).to_have_text("1")
    admin.locator(".nq-kpi[data-filter='cham']").click()
    expect(admin.locator(".nq-review tbody tr")).to_have_count(1)
    admin.get_by_role("button", name="Bỏ lọc").click()
    admin.get_by_role("button", name="Kết thúc kỳ đánh giá").click()
    expect(form).to_contain_text("chưa thẩm định")
    form.get_by_role("button", name="Kết thúc kỳ đánh giá").click()
    toast(admin, "Đã kết thúc kỳ đánh giá")
    expect(admin.get_by_role("button", name="In kết quả thẩm định")).to_be_visible()
    expect(admin.locator("[data-td-muc]")).to_have_count(0)

    # ---------- Kỳ hội nghị ----------
    admin.locator(".nq-tabs [data-view=ky]").click()
    expect(admin.locator(".nq-ky tbody tr").first).to_contain_text("Đã kết thúc")
    admin.get_by_role("button", name="Mở kỳ đánh giá mới").click()
    expect(form.locator("[name=ten]")).to_have_value(re.compile(r"Hội nghị Ban Chấp hành Đảng bộ phường quý IV/2026"))
    form.locator("[name=ten]").fill("Hội nghị Ban Chấp hành Đảng bộ phường quý I/2027")
    form.locator("[name=tu_ngay]").fill("01/01/2027")
    form.locator("[name=den_ngay]").fill("31/03/2027")
    form.locator("[name=han_bao_cao]").fill("20/03/2027")
    form.locator("[name=ngay_hoi_nghi]").fill("30/02/2027")
    form.get_by_role("button", name="Mở kỳ").click()
    expect(form.locator(".nq-form-error")).to_have_text("Ngày hội nghị không hợp lệ.")
    form.locator("[name=ngay_hoi_nghi]").fill("28/03/2027")
    form.get_by_role("button", name="Mở kỳ").click()
    toast(admin, "Đã mở kỳ đánh giá")
    expect(admin.locator(".nq-ky tbody tr", has_text="quý I/2027")).to_contain_text("Đang nhận báo cáo")
    expect(admin.get_by_role("button", name="Mở kỳ đánh giá mới")).to_be_disabled()
    shot(admin, "06-ky-hoi-nghi", full_page=False)
    admin.context.close()

    # ---------- Đơn vị chủ trì: UBND phường ----------
    unit = visit(browser, "unit:UBND phường", 1366, errors)
    expect(unit.locator(".nq-hero h3")).to_have_text("Nghị quyết, chương trình, kế hoạch đơn vị thực hiện")
    for label, value in [("Nhiệm vụ được giao", "5"), ("Đã gửi báo cáo kỳ", "1/4"), ("Chưa gửi báo cáo kỳ", "2"),
                         ("Bị trả lại", "1"), ("Văn bản phải ban hành", "1"), ("Kết quả thẩm định gần nhất", "75%")]:
        expect(kpi(unit, label)).to_have_text(value)
    expect(unit.locator(".nav-item[data-page='resolutions'] .nq-nav-badge")).to_have_text("4")
    expect(unit.locator("#nq-item-CTR15-3 .nq-return")).to_contain_text("Bổ sung số lượt cán bộ")
    expect(unit.locator("#nq-item-CTR15-1")).to_contain_text("Ý kiến phối hợp – Ủy ban MTTQ Việt Nam phường")
    expect(unit.locator("#nq-item-CTR15-2")).to_contain_text("Kết quả của đơn vị chủ trì – Văn phòng Đảng ủy")
    expect(unit.locator("text=NQN26-1")).to_have_count(0)
    shot(unit, "07-don-vi-chu-tri")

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
    expect(form.locator(".nq-file-name")).to_have_text("Kế hoạch 18.pdf")
    shot(unit, "08-bao-cao-ban-hanh", full_page=False)
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form).to_be_hidden()
    expect(card).to_contain_text("Kế hoạch số 18-KH/ĐU ngày 10/12/2026")
    expect(kpi(unit, "Văn bản phải ban hành")).to_have_text("0")

    # Báo cáo kết quả kỳ, dùng nội dung đã có.
    unit.locator("#nq-item-NQ01-1").get_by_role("button", name="Gửi báo cáo kỳ").click()
    expect(form.locator("h3")).to_have_text("Báo cáo kết quả · Hội nghị Ban Chấp hành Đảng bộ phường quý IV/2026")
    form.get_by_role("button", name="Gửi báo cáo", exact=True).click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa chọn mức tự đánh giá.")
    form.get_by_role("button", name="Dùng nội dung chuyển từ Google Sheets").click()
    expect(form.locator("[name=ket_qua]")).to_have_value(re.compile(r"^Ủy ban nhân dân phường đã ban hành Quyết định số 66"))
    expect(form.locator("[name=tu_danh_gia]")).to_have_value("dung_tien_do")
    form.locator("[name=tep]").set_input_files({"name": "Báo cáo quý IV.pdf", "mimeType": "application/pdf", "buffer": PDF})
    shot(unit, "09-bao-cao-chot-ky", full_page=False)
    form.get_by_role("button", name="Gửi báo cáo", exact=True).click()
    expect(form).to_be_hidden()
    expect(unit.locator("#nq-item-NQ01-1")).to_contain_text("Đã gửi báo cáo kỳ")
    expect(unit.locator("#nq-item-NQ01-1 .nq-link")).to_have_text("Báo cáo quý IV.pdf")
    # Báo cáo lại nội dung bị trả lại.
    unit.locator("#nq-item-CTR15-3").get_by_role("button", name="Gửi lại báo cáo kỳ").click()
    expect(form.locator(".nq-return")).to_contain_text("Bổ sung số lượt cán bộ")
    form.locator("[name=tu_danh_gia]").select_option("hoan_thanh")
    form.locator("[name=ket_qua]").fill("Tổ chức 03 lớp bồi dưỡng kỹ năng số cho 670 lượt cán bộ; 799/799 cán bộ hoàn thành Bình dân học vụ số.")
    form.get_by_role("button", name="Gửi báo cáo", exact=True).click()
    expect(form).to_be_hidden()
    expect(kpi(unit, "Bị trả lại")).to_have_text("0")
    expect(kpi(unit, "Chưa gửi báo cáo kỳ")).to_have_text("1")
    # Ý kiến phối hợp: không nhập số liệu chỉ tiêu.
    unit.locator("#nq-item-CTR15-2").get_by_role("button", name="Gửi ý kiến phối hợp").click()
    expect(form.locator("[name=so_lieu]")).to_have_count(0)
    expect(form.locator(".nq-form-context")).to_contain_text("Kết quả của đơn vị chủ trì")
    form.locator("[name=tu_danh_gia]").select_option("dung_tien_do")
    form.locator("[name=ket_qua]").fill("Hướng dẫn cán bộ, công chức là đảng viên cài đặt Sổ tay đảng viên điện tử.")
    form.get_by_role("button", name="Gửi cập nhật").click()
    expect(form).to_be_hidden()
    unit.locator(".nq-kpi[data-filter='missing']").click()
    expect(unit.locator(".nq-unit-item")).to_have_count(1)
    expect(unit.locator(".nav-item[data-page='resolutions'] .nq-nav-badge")).to_have_text("1")
    unit.context.close()

    # ---------- Ban Xây dựng Đảng trên điện thoại: chỉ tiêu phải có số liệu ----------
    xdd = visit(browser, "unit:Ban Xây dựng Đảng", 390, errors, 844)
    expect(kpi(xdd, "Nhiệm vụ được giao")).to_have_text("2")
    expect(xdd.locator("#nq-item-NQ10-1 .nq-role")).to_have_text("Phối hợp")
    xdd.locator("#nq-item-NQN26-1").get_by_role("button", name="Gửi báo cáo bổ sung").click()
    form = xdd.locator("#nqFormDialog")
    form.locator("[name=tu_danh_gia]").select_option("dung_tien_do")
    form.locator("[name=ket_qua]").fill("Đã kết nạp 28 đảng viên; 02 hồ sơ đang thẩm định.")
    form.get_by_role("button", name="Gửi báo cáo", exact=True).click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa nhập số liệu đạt được.")
    form.locator("[name=so_lieu]").fill("28")
    form.get_by_role("button", name="Gửi báo cáo", exact=True).click()
    expect(form).to_be_hidden()
    expect(xdd.locator("#nq-item-NQN26-1 .nq-target")).to_contain_text("Đạt 28 đảng viên · 93%")
    shot(xdd, "10-dien-thoai-don-vi")
    width = xdd.evaluate("document.documentElement.scrollWidth")
    assert width <= 392, width
    xdd.context.close()
    assert not errors, errors


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
print("Đạt theo dõi lãnh đạo, chỉ đạo: tổng quan phân tầng, bảng màu theo kỳ, nhắc tổng hợp, hệ thống văn bản và thông báo kết luận, thêm văn bản/kết luận/chỉ tiêu, thẩm định kỳ, trả lại, kết thúc kỳ đánh giá, mở kỳ mới; đơn vị báo cáo ban hành, báo cáo kết quả kỳ, báo cáo lại, ý kiến phối hợp, chỉ tiêu trên điện thoại.")
