"""Nghiệm thu Phiếu 30: màn hình cập nhật kết quả của đơn vị.

Bộ kiểm thử dùng fixture/mock cục bộ, không gọi Supabase thật. Ảnh tương ứng
với các trạng thái desktop, modal, mobile và VPĐU được ghi vào tools/demo/out/p30.
"""
import os
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P30_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p30"


def visit(browser, role, width, errors):
    context = browser.new_context(
        viewport={"width": width, "height": 900},
        locale="vi-VN",
        timezone_id="Asia/Ho_Chi_Minh",
    )
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
    page.goto(BASE + "?demo=" + quote(role) + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid')")
    assert "task-grid" in (page.locator("body").get_attribute("class") or "")
    return page


def shot(page, name, full_page=True):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / f"{name}.png", full_page=full_page, animations="disabled")


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []

    unit = visit(browser, "unit:UBND phường", 1366, errors)
    expect(unit.get_by_role("heading", name="Nhiệm vụ của UBND Phường")).to_be_visible()
    expect(unit.locator(".unit-kpi")).to_have_count(5)
    expect(unit.locator(".unit-report-button").first).to_be_visible()
    expect(unit.locator(".task-grid-letter-row")).to_have_count(0)
    shot(unit, "01-viec-can-lam-1366")
    unit.locator('.unit-kpi[data-filter="unit_week"]').click()
    expect(unit.locator(".unit-kpi[aria-pressed='true']")).to_have_count(1)
    shot(unit, "02-loc-chua-bao-cao-1366")

    unit.locator(".unit-report-button").first.click()
    expect(unit.locator("#taskProgressLogForm")).to_be_visible()
    expect(unit.locator("#taskLogPeriodSummary")).to_contain_text("Tuần")
    shot(unit, "03-bao-cao-mot-cham")
    unit.locator("#taskLogState").select_option(label="Đề nghị kết thúc")
    expect(unit.locator(".is-evidence-required")).to_be_visible()
    expect(unit.locator(".task-required-mark")).to_have_count(2)
    shot(unit, "04-dau-bat-buoc")
    unit.locator("#taskLogContent").fill("Đã cập nhật tiến độ trong tuần.")
    unit.locator("#taskProgressLogForm").get_by_role("button", name="Lưu").click()
    expect(unit.locator(".module-toast")).to_contain_text("Đã gửi báo cáo tiến độ")
    shot(unit, "05-luu-cap-nhat-va-toast")

    unit.locator("#taskProgressLogForm").get_by_role("button", name="Hủy").click()
    unit.locator(".unit-extension-button").first.click()
    expect(unit.locator("[data-extension-current]")).to_contain_text("Hạn hiện tại")
    shot(unit, "06-gia-han-han-hien-tai")
    unit.locator("[data-extension-date]").fill("01/12/2026")
    unit.locator("[data-extension-date]").blur()
    expect(unit.locator("[data-extension-error]")).to_have_text("Hạn mới phải sau hạn hiện tại")
    shot(unit, "07-gia-han-bao-loi")
    unit.context.close()

    mobile = visit(browser, "unit:UBND phường", 390, errors)
    expect(mobile.locator(".unit-task-cards")).to_be_visible()
    expect(mobile.locator(".unit-task-card").first.get_by_role("button", name="Báo cáo")).to_be_visible()
    shot(mobile, "08-the-dien-thoai-dau-trang")
    mobile.evaluate("window.scrollTo(0, document.body.scrollHeight)")
    shot(mobile, "09-the-dien-thoai-cuon")
    mobile.locator(".unit-card-primary").first.click()
    expect(mobile.locator("#taskProgressLogForm")).to_be_visible()
    mobile.set_viewport_size({"width": 390, "height": 500})
    shot(mobile, "10-phieu-bao-cao-ban-phim-390", full_page=False)
    mobile.context.close()

    partner = visit(browser, "unit:HĐND", 1280, errors)
    expect(partner.get_by_role("heading", name="Nhiệm vụ của HĐND")).to_be_visible()
    expect(partner.locator(".unit-partner-badge").first).to_be_visible()
    expect(partner.get_by_role("button", name="Gửi ý kiến").first).to_be_visible()
    shot(partner, "11-phoi-hop-hdnd")
    partner.context.close()

    vpdu = visit(browser, "vpdu", 1366, errors)
    expect(vpdu.get_by_role("heading", name="Danh sách nhiệm vụ")).to_be_visible()
    expect(vpdu.locator(".task-grid-letter-row")).to_be_visible()
    shot(vpdu, "12-vpdu-doi-chieu-1366")
    vpdu.context.close()

    complete = visit(browser, "unit:UBND phường", 1366, errors)
    complete.evaluate("""()=>{
        tasks.filter(t=>taskUnit(t)===currentProfile.unit_name).forEach(t=>{
          t.latestProgressAt='2026-12-15T02:00:00Z';
          t.latestProgressUnit=currentProfile.unit_name;
          t.vpduAssessment='Hoàn thành';
        });
        gridState.unitFilter='';
        renderTaskListFull();
    }""")
    expect(complete.locator(".unit-week-complete")).to_be_visible()
    shot(complete, "13-da-cap-nhat-du")
    complete.context.close()

    assert not errors, errors
    print("Đạt Phiếu 30: 13 ảnh, desktop/mobile, báo cáo, minh chứng, gia hạn, phối hợp và VPĐU.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
