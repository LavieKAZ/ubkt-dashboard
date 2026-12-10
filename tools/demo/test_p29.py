"""Nghiệm thu Phiếu 29 bằng Playwright trên bản VITE_DEMO=1."""
import os
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P29_BASE", "http://127.0.0.1:5199/bao-cao-ktgs/")
OUT = ROOT / "tools/demo/out/p29"
WIDTHS = (390, 1024, 1280, 1366, 1920)


def open_page(browser, width, hash_value="ubkt", errors=None):
    context = browser.new_context(viewport={"width": width, "height": 900}, locale="vi-VN",
                                  timezone_id="Asia/Ho_Chi_Minh")
    page = context.new_page()
    page.set_default_timeout(8000)
    if errors is not None:
        page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(BASE + "?demo=1#" + quote(hash_value))
    page.wait_for_load_state("networkidle")
    demo = page.get_by_role("button", name="Vào bảng điều hành UBKT (demo)")
    if demo.count():
        demo.click()
        page.wait_for_load_state("networkidle")
        if hash_value == "ubkt":
            page.get_by_role("button", name="Danh sách đơn vị").click()
            page.wait_for_timeout(500)
        else:
            page.evaluate("h => { location.hash = h }", hash_value)
            page.wait_for_timeout(600)
    return page


def shot(page, name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / f"{name}.png", full_page=False, animations="disabled")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(headless=True)
        for width in WIDTHS:
            page = open_page(browser, width, errors=errors)
            page.wait_for_selector(".board")
            shot(page, f"01-danh-sach-{width}")
            page.get_by_role("button", name="Chờ thẩm định").click()
            expect(page.locator(".filter-count")).to_be_visible()
            shot(page, f"02-cho-tham-dinh-{width}")
            page.context.close()

        page = open_page(browser, 1366, errors=errors)
        row = page.locator("tbody tr.clickable").first
        row.click()
        page.wait_for_selector(".review-panel")
        page.mouse.wheel(0, 800)
        expect(page.locator(".review-panel")).to_be_visible()
        shot(page, "03-tham-dinh-co-loi-cuon-800")
        page.get_by_role("button", name="Trả lại đơn vị").click()
        expect(page.get_by_role("alert", name="")).to_contain_text("Cần nhập nhận định")
        shot(page, "05-bao-thieu-nhan-dinh")
        page.context.close()

        page = open_page(browser, 1366, errors=errors)
        rows = page.locator("tbody tr.clickable")
        rows.nth(min(1, rows.count() - 1)).click()
        page.wait_for_selector(".review-panel")
        expect(page.locator(".review-empty").or_(page.locator(".findings"))).to_be_visible()
        shot(page, "04-tham-dinh-khong-loi")
        page.context.close()

        page = open_page(browser, 1366, errors=errors)
        page.get_by_role("button", name="Tổng hợp nhắc nhở").click()
        page.wait_for_selector(".missing-group")
        shot(page, "06-nhac-nho-thu-gon")
        page.locator(".missing-group summary").first.click()
        shot(page, "06-nhac-nho-mo-nhom")
        page.get_by_role("button", name="Quy tắc và căn cứ").click()
        page.wait_for_selector(".rule-card")
        shot(page, "07-quy-tac-can-cu")
        page.context.close()

        page = open_page(browser, 390, "", errors)
        page.wait_for_selector(".public-main")
        shot(page, "08-nop-bao-cao-390")
        page.context.close()
        browser.close()
    if errors:
        raise AssertionError("Console/page errors: " + " | ".join(errors))
    print(f"Đạt demo Phiếu 29: {len(list(OUT.glob('*.png')))} ảnh tại {OUT}")


if __name__ == "__main__":
    main()
