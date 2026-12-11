"""Nghiệm thu theo dõi thực hiện Nghị quyết trên hệ thống (VPĐU, UBKT và đơn vị).

Dùng fixture/mock cục bộ, không gọi Supabase thật. Ảnh ghi vào tools/demo/out/p34.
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
    return page.locator(".nq-kpi", has_text=label).locator("b")


def shot(page, name, full_page=True):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / f"{name}.png", full_page=full_page, animations="disabled")


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    # 1. VPĐU: tổng quan tháng 12/2026.
    admin = visit(browser, "vpdu", 1366, errors)
    expect(admin.locator(".nq-hero h3")).to_have_text("Theo dõi thực hiện Nghị quyết")
    expect(admin.locator("#nqKy")).to_have_value("2026-12")
    for label, value in [("Nghị quyết theo dõi", "3"), ("Nội dung thực hiện", "6"), ("Đã báo cáo", "1"), ("Hoàn thành", "1"),
                         ("Chưa báo cáo", "3"), ("Trả lại", "1"), ("Chưa giao đơn vị", "1"),
                         ("Chương trình, kế hoạch chưa ban hành", "2")]:
        expect(kpi(admin, label)).to_have_text(value)
    ubnd = admin.locator("tr[data-unit='UBND Phường']")
    expect(ubnd.locator("td")).to_have_text(["3", "1", "0", "2", "1", "1"])
    expect(admin.locator(".nq-card")).to_have_count(3)
    expect(admin.locator(".nq-card", has_text="57-NQ/TW").locator(".nq-card-ctr")).to_contain_text("Chương trình hành động số 15-CTr/ĐU ngày 20/11/2026")
    expect(admin.locator(".nq-card", has_text="05-NQ/TW").locator(".nq-card-ctr")).to_contain_text("Quá hạn ban hành")
    expect(admin.locator(".nq-card", has_text="68-NQ/TW").locator(".nq-card-ctr")).to_contain_text("Ủy ban nhân dân phường chủ trì xây dựng · hạn 31/12/2026")
    shot(admin, "01-vpdu-tong-quan")

    # Lọc theo đơn vị và theo trạng thái.
    ubnd.click()
    expect(admin.locator(".nq-card")).to_have_count(2)
    admin.get_by_role("button", name="Bỏ lọc: Ủy ban nhân dân phường").click()
    admin.locator(".nq-kpi[data-filter='unassigned']").click()
    expect(admin.locator(".nq-card")).to_have_count(1)
    admin.locator(".nq-kpi[data-filter='ctr']").click()
    expect(admin.locator(".nq-card")).to_have_count(2)
    admin.locator(".nq-kpi[data-filter='ctr']").click()

    # 2. Chi tiết NQ 57: giao đơn vị, trả lại, lịch sử.
    admin.locator(".nq-card", has_text="57-NQ/TW").click()
    dialog = admin.locator("#nqDocDialog")
    expect(dialog).to_be_visible()
    expect(dialog.locator("tbody tr")).to_have_count(4)
    expect(dialog.locator(".nq-dialog-ctr")).to_contain_text("Đơn vị chủ trì xây dựng: Văn phòng Đảng ủy")
    expect(dialog.locator("#nq-row-NQ01-3 .nq-partner")).to_contain_text("Ý kiến phối hợp – Ủy ban nhân dân phường")
    expect(dialog.locator("#nq-row-NQ01-2 .nq-return")).to_contain_text("Bổ sung kết quả tháng 12")
    shot(admin, "02-chi-tiet-nghi-quyet", full_page=False)
    dialog.locator("#nq-row-NQ01-4").get_by_role("button", name="Giao đơn vị").click()
    form = admin.locator("#nqFormDialog")
    form.locator("[name=don_vi_chu_tri]").select_option("UBKT")
    form.locator("[name=phoi_hop][value='UBKT']").check()
    form.locator("[name=phoi_hop][value='VPĐU']").check()
    shot(admin, "03-giao-don-vi", full_page=False)
    form.get_by_role("button", name="Lưu").click()
    expect(form).to_be_hidden()
    expect(dialog.locator("#nq-row-NQ01-4")).to_contain_text("Ủy ban Kiểm tra Đảng ủy")
    expect(dialog.locator("#nq-row-NQ01-4")).to_contain_text("Phối hợp: Văn phòng Đảng ủy")
    expect(dialog.locator("#nq-row-NQ01-4")).not_to_contain_text("Phối hợp: Ủy ban Kiểm tra")

    dialog.locator("#nq-row-NQ01-3").get_by_role("button", name="Trả lại").click()
    form.get_by_role("button", name="Trả lại").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa nhập lý do trả lại.")
    form.locator("[name=ghi_chu]").fill("Đề nghị bổ sung tỷ lệ văn bản điện tử của khối chính quyền.")
    form.get_by_role("button", name="Trả lại").click()
    expect(dialog.locator("#nq-row-NQ01-3 .nq-return")).to_contain_text("Đề nghị bổ sung tỷ lệ")
    dialog.locator("#nq-row-NQ01-1").get_by_role("button", name="Lịch sử").click()
    expect(admin.locator("#nqHistoryDialog article")).to_have_count(1)
    expect(admin.locator("#nqHistoryDialog")).to_contain_text("Chuyển từ Google Sheets")
    admin.locator("#nqHistoryDialog .nq-close").click()
    dialog.locator(".nq-close").click()
    expect(kpi(admin, "Trả lại")).to_have_text("2")
    expect(kpi(admin, "Chưa giao đơn vị")).to_have_text("0")

    # Nhắc đơn vị, xem kỳ tháng trước.
    admin.get_by_role("button", name="Nhắc đơn vị báo cáo", exact=True).first.click()
    remind = admin.locator("#nqFormDialog")
    expect(remind.locator(".nq-remind thead")).to_contain_text("Nghị quyết chưa báo cáo tháng")
    ubkt_row = remind.locator(".nq-remind tbody tr", has_text="Ủy ban Kiểm tra Đảng ủy")
    expect(ubkt_row.locator("td")).to_have_text(["—", "2", "1"])
    shot(admin, "07-nhac-tong-hop", full_page=False)
    remind.get_by_role("button", name="Gửi nhắc").click()
    expect(admin.locator(".module-toast").last).to_contain_text("Đã nhắc")
    admin.locator("#nqKy").select_option("2026-11")
    expect(kpi(admin, "Đã báo cáo")).to_have_text("1")
    admin.locator(".nq-card", has_text="57-NQ/TW").click()
    expect(dialog.locator("#nq-row-NQ01-1")).to_contain_text("Quyết định số 66/QĐ-UBND")
    dialog.locator(".nq-close").click()

    # Thêm Nghị quyết mới.
    admin.locator("#nqKy").select_option("2026-12")
    admin.evaluate("document.querySelectorAll('.module-toast').forEach(t=>t.remove())")
    admin.get_by_role("button", name="Thêm Nghị quyết").click()
    form.locator("[name=so_hieu]").fill("06-NQ/TW")
    form.get_by_role("button", name="Lưu").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa nhập tên Nghị quyết.")
    form.locator("[name=ten]").fill("Nghị quyết số 06-NQ/TW ngày 24/01/2022 của Bộ Chính trị về quy hoạch, xây dựng, quản lý và phát triển bền vững đô thị Việt Nam")
    form.locator("[name=van_ban_trien_khai]").fill("Kết luận số 224-KL/TW ngày 08/12/2025 của Bộ Chính trị")
    form.locator("[name=ctr_don_vi]").select_option("Ban Xây dựng Đảng")
    form.locator("[name=ctr_han]").fill("15/01/2027")
    form.get_by_role("button", name="Lưu").click()
    expect(dialog).to_be_visible()
    expect(dialog).to_contain_text("Kết luận số 224-KL/TW")
    expect(dialog.locator(".nq-dialog-ctr")).to_contain_text("Ban Xây dựng Đảng chủ trì xây dựng · hạn 15/01/2027")
    dialog.get_by_role("button", name="Thêm nội dung").click()
    expect(form.locator("[name=id]")).to_have_value("06NQTW-1")
    form.locator("[name=noi_dung]").fill("1. Quy hoạch, xây dựng, quản lý đô thị bền vững trên địa bàn phường")
    form.locator("[name=don_vi_chu_tri]").select_option("UBND Phường")
    form.get_by_role("button", name="Lưu").click()
    expect(dialog.locator("tbody tr")).to_have_count(1)
    dialog.locator(".nq-close").click()
    expect(kpi(admin, "Nghị quyết theo dõi")).to_have_text("4")
    admin.context.close()

    # 3. Đơn vị chủ trì (UBND phường): báo cáo, dùng nội dung tháng trước, báo cáo lại khi bị trả lại.
    unit = visit(browser, "unit:UBND phường", 1366, errors)
    expect(unit.locator(".nq-hero h3")).to_have_text("Nghị quyết đơn vị thực hiện")
    expect(kpi(unit, "Nội dung được giao")).to_have_text("4")
    expect(kpi(unit, "Chưa báo cáo")).to_have_text("2")
    expect(kpi(unit, "Bị trả lại")).to_have_text("1")
    expect(kpi(unit, "Chương trình, kế hoạch chưa ban hành")).to_have_text("1")
    expect(unit.locator(".nav-item[data-page='resolutions'] .nq-nav-badge")).to_have_text("4")
    expect(unit.locator("#nq-item-NQ01-3")).to_contain_text("Báo cáo của đơn vị chủ trì – Văn phòng Đảng ủy")
    expect(unit.locator("#nq-item-NQ01-3 .nq-role")).to_have_text("Phối hợp")
    expect(unit.locator("#nq-item-NQ01-2")).to_contain_text("Bổ sung kết quả tháng 12")
    expect(unit.locator(".nq-unit-item")).to_have_count(4)
    expect(unit.locator("text=NQ10-1")).to_have_count(0)
    shot(unit, "04-don-vi-chu-tri")
    unit.locator(".nq-kpi[data-filter='missing']").click()
    expect(unit.locator(".nq-unit-item")).to_have_count(2)
    unit.get_by_role("button", name="Xem tất cả nội dung").click()
    # Chương trình hành động / kế hoạch được giao xây dựng.
    ctr = unit.locator(".nq-unit-doc", has_text="68-NQ/TW").locator(".nq-ctr")
    expect(ctr).to_contain_text("Chưa ban hành")
    ctr.get_by_role("button", name="Báo cáo ban hành").click()
    form = unit.locator("#nqFormDialog")
    form.locator("[name=ctr_so_hieu]").fill("18-KH/ĐU")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa chọn loại văn bản.")
    form.locator("[name=ctr_loai]").select_option("ke_hoach_thuc_hien")
    form.locator("[name=ctr_ngay]").fill("31/02/2026")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form.locator(".nq-form-error")).to_have_text("Ngày ban hành không hợp lệ.")
    form.locator("[name=ctr_ngay]").fill("10/12/2026")
    form.locator("[name=ctr_trich_yeu]").fill("Kế hoạch thực hiện Nghị quyết số 68-NQ/TW về phát triển kinh tế tư nhân")
    form.locator("[name=tep]").set_input_files({"name": "Kế hoạch 18.pdf", "mimeType": "application/pdf", "buffer": PDF})
    expect(form.locator(".nq-file-name")).to_have_text("Kế hoạch 18.pdf")
    shot(unit, "08-bao-cao-ban-hanh", full_page=False)
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form).to_be_hidden()
    expect(ctr).to_contain_text("Kế hoạch thực hiện số 18-KH/ĐU ngày 10/12/2026")
    expect(ctr.get_by_role("button", name="Kế hoạch 18.pdf")).to_be_visible()
    expect(kpi(unit, "Chương trình, kế hoạch chưa ban hành")).to_have_text("0")
    unit.locator("#nq-item-NQ01-1").get_by_role("button", name="Báo cáo").click()
    form = unit.locator("#nqFormDialog")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form.locator(".nq-form-error")).to_have_text("Chưa chọn tình trạng.")
    form.get_by_role("button", name="Dùng nội dung tháng 11/2026").click()
    expect(form.locator("[name=ket_qua]")).to_have_value(re.compile(r"^Ủy ban nhân dân phường đã ban hành Quyết định số 66/QĐ-UBND"))
    expect(form.locator("[name=trang_thai]")).to_have_value("dang_thuc_hien")
    form.locator("[name=tep]").set_input_files({"name": "Báo cáo tháng 12.pdf", "mimeType": "application/pdf", "buffer": PDF})
    shot(unit, "05-phieu-bao-cao", full_page=False)
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form).to_be_hidden()
    expect(unit.locator("#nq-item-NQ01-1 .nq-link")).to_have_text("Báo cáo tháng 12.pdf")
    expect(unit.locator("#nq-item-NQ01-1").get_by_role("button", name="Bổ sung")).to_be_visible()
    unit.locator("#nq-item-NQ01-2").get_by_role("button", name="Báo cáo lại").click()
    expect(form.locator(".nq-return")).to_contain_text("Bổ sung kết quả tháng 12")
    form.locator("[name=trang_thai]").select_option("hoan_thanh")
    form.locator("[name=ket_qua]").fill("Đã cắt giảm thời gian giải quyết 10 thủ tục hành chính, tổng thời gian cắt giảm 30 ngày.")
    form.get_by_role("button", name="Gửi báo cáo").click()
    expect(form).to_be_hidden()
    expect(kpi(unit, "Đã báo cáo")).to_have_text("3")
    expect(kpi(unit, "Bị trả lại")).to_have_text("0")
    expect(unit.locator(".nav-item[data-page='resolutions'] .nq-nav-badge")).to_have_text("1")
    unit.locator("#nqKy").select_option("2026-11")
    expect(unit.locator(".nq-unit-item .nq-report-button")).to_have_count(0)
    unit.context.close()

    # 4. Đơn vị phối hợp, giao diện điện thoại.
    mttq = visit(browser, "unit:MTTQ", 390, errors, 844)
    expect(mttq.locator(".nq-unit-item")).to_have_count(2)
    expect(mttq.locator(".nq-role").first).to_have_text("Phối hợp")
    mttq.locator("#nq-item-NQ01-1").get_by_role("button", name="Báo cáo").click()
    expect(mttq.locator("#nqFormDialog h3")).to_have_text("Ý kiến phối hợp · Tháng 12/2026")
    expect(mttq.locator("#nqFormDialog .nq-file-button")).to_have_text("Chọn tệp")
    mttq.locator("#nqFormDialog [name=trang_thai]").select_option("dang_thuc_hien")
    mttq.locator("#nqFormDialog [name=ket_qua]").fill("Tuyên truyền đến 05 khu phố.")
    mttq.locator("#nqFormDialog").get_by_role("button", name="Gửi báo cáo").click()
    expect(mttq.locator("#nq-item-NQ01-1 .nq-chip")).to_have_text("Đang thực hiện")
    shot(mttq, "06-dien-thoai-phoi-hop")
    width = mttq.evaluate("document.documentElement.scrollWidth")
    assert width <= 392, width
    mttq.context.close()
    assert not errors, errors


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
print("Đạt theo dõi Nghị quyết: tổng quan tháng, lọc đơn vị/trạng thái, giao đơn vị, trả lại có lý do, lịch sử, nhắc báo cáo, kỳ trước, thêm Nghị quyết và nội dung, đơn vị chủ trì báo cáo kèm minh chứng, báo cáo lại, đơn vị phối hợp trên điện thoại.")
