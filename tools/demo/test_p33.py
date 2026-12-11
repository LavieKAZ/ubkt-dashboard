"""Nghiệm thu kho lưu trữ R2: gửi minh chứng qua cổng lưu trữ, mở lại tệp, chặn tệp quá cỡ.

Cổng lưu trữ được giả lập bằng Playwright; không gọi Cloudflare hay Supabase thật.
"""
import hashlib
import json
import os
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("P33_BASE", "http://127.0.0.1:8777/")
STORE = "https://kho.test"
OUT = ROOT / "tools/demo/out/p33"
PDF = b"%PDF-1.4\n% minh chung\n"
# Trình duyệt chạy ngầm không có trình xem PDF nên phần mở lại trả về ảnh PNG 1x1.
PNG = bytes.fromhex("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8cfc0f01f0005000201f7c4a4c60000000049454e44ae426082")


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors, calls = [], []
    context = browser.new_context(viewport={"width": 1366, "height": 900}, locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())

    def store(route):
        req = route.request
        calls.append((req.method, req.url, dict(req.headers), req.post_data_buffer))
        cors = {"Access-Control-Allow-Origin": BASE.rstrip("/"), "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, POST"}
        if req.method == "OPTIONS":
            return route.fulfill(status=204, headers=cors)
        if req.method == "POST":
            return route.fulfill(status=200, headers=cors, content_type="application/json",
                                 body=json.dumps({"path": f"r2:minh-chung/{req.headers['x-task-id']}/u/1-Ke-hoach.pdf"}))
        return route.fulfill(status=200, headers=cors, content_type="image/png", body=PNG)

    context.route(STORE + "/**", store)
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    context.add_init_script(f"window.UBKT_LUU_TRU_URL={json.dumps(STORE + '/')};")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" and "kho.test" not in m.text else None)
    page.goto(BASE + "?demo=" + quote("unit:UBND phường") + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid')")

    page.locator(".unit-report-button").first.click()
    expect(page.locator("#taskProgressLogForm")).to_be_visible()
    # Tệp quá 25 MB bị chặn ngay khi chọn.
    page.locator("#taskLogEvidenceFile").set_input_files({"name": "lon.pdf", "mimeType": "application/pdf", "buffer": b"0" * (25 * 1024 * 1024 + 1)})
    expect(page.locator(".module-toast").last).to_contain_text("Tệp vượt quá 25 MB")
    expect(page.locator("#taskLogFileLabel")).to_have_text("Chọn tệp hoặc kéo thả vào đây")

    page.locator("#taskLogEvidenceFile").set_input_files({"name": "Kế hoạch.pdf", "mimeType": "application/pdf", "buffer": PDF})
    page.locator("#taskLogState").select_option("dang_thuc_hien")
    page.locator("#taskLogContent").fill("Đã triển khai, gửi kèm kế hoạch.")
    page.locator("#taskProgressLogForm button[type=submit]").click()
    expect(page.locator(".progress-evidence").first).to_be_visible()
    post = [c for c in calls if c[0] == "POST"]
    assert len(post) == 1, calls
    _, url, headers, body = post[0]
    assert url == STORE + "/minh-chung", url
    assert headers["authorization"] == "Bearer demo-local-only"
    assert headers["x-file-name"] == quote("Kế hoạch.pdf"), headers["x-file-name"]
    assert headers["x-content-sha256"] == hashlib.sha256(PDF).hexdigest()
    assert body == PDF
    path = page.evaluate("(()=>{const s=[...document.querySelectorAll('.progress-evidence')].map(b=>b.dataset.logId);return s[0]})()")
    assert path, "chưa có mục minh chứng"
    page.screenshot(path=OUT / "01-da-gui-minh-chung.png", animations="disabled")

    with context.expect_page() as opened:
        page.locator(".progress-evidence").first.click()
    view = opened.value
    view.wait_for_url(lambda u: u.startswith("blob:"), wait_until="commit")
    view.screenshot(path=OUT / "02-mo-minh-chung.png")
    gets = [c for c in calls if c[0] == "GET"]
    assert gets and "path=r2%3Aminh-chung%2F" in gets[-1][1], gets
    assert gets[-1][2]["authorization"] == "Bearer demo-local-only"
    assert not errors, errors
    context.close()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch()
    try:
        run(browser)
    finally:
        browser.close()
print("Đạt kho lưu trữ: chặn tệp quá 25 MB, gửi tệp kèm mã kiểm tra và phiên đăng nhập, mở lại tệp qua cổng lưu trữ.")
