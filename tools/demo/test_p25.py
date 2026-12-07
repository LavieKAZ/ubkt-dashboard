"""Nghiệm thu Phiếu 25. Chạy máy chủ cục bộ 8777 trước khi gọi tệp này."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("CLIP_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "docs" / "ux" / "p25"
EXCLUDED = {"id", "order", "sourceResolution", "sourceTable", "createdAt", "updatedAt", "time"}
UNIT = "Ban Xây dựng Đảng"


def comparable(value):
    if isinstance(value, dict):
        return {key: comparable(item) for key, item in value.items() if key not in EXCLUDED}
    if isinstance(value, list):
        return [comparable(item) for item in value]
    return value


def run(browser):
    errors = []
    OUT.mkdir(parents=True, exist_ok=True)

    def visit(mode=None):
        context = browser.new_context(viewport={"width": 1920, "height": 1080},
                                      device_scale_factor=1, locale="vi-VN",
                                      timezone_id="Asia/Ho_Chi_Minh")
        context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
        if mode:
            context.add_init_script(path=ROOT / "tools" / "demo" / "mock-supabase.js")
        page = context.new_page()
        page.set_default_timeout(9000)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" and "net::ERR_FAILED" not in message.text and "net::ERR_BLOCKED_BY_CLIENT" not in message.text else None)
        page.goto(BASE + (f"?demo={mode}#tasks" if mode else ""))
        if mode:
            page.wait_for_function("window.uxTasksLoaded")
        return page

    page = visit("vpdu")
    q = page.locator

    def shot(filename):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=OUT / (filename + ".png"))

    page.get_by_role("button", name="Thêm nhiệm vụ").click()
    shot("01-chon-cach-nhap")
    page.get_by_role("button", name="Nhập nhiều nhiệm vụ cùng văn bản").click()
    q("#bulkTaskDoc").wait_for()
    assert q("#bulkTaskTableBody tr").count() == 3
    shot("02-nhap-nhieu-trong")
    q("#bulkTaskTableBody tr").nth(0).locator('[data-field="loaiNhiemVu"]').select_option("thuong_xuyen")
    q("#bulkTaskTableBody tr").nth(1).locator('[data-field="loaiNhiemVu"]').select_option("co_thoi_han")
    assert q("#bulkTaskSave").inner_text()=="Lưu 2 nhiệm vụ"
    q("#bulkTaskSave").click()
    assert q("#bulkTaskDoc").evaluate("el => el === document.activeElement")
    assert q('#bulkTaskTableBody tr').first.locator('[data-field="deadline"]').is_disabled()
    assert q("#bulkTaskTableBody .has-error").count()==2
    shot("03-nhap-nhieu-loi")
    q("#bulkTaskDoc").fill("905-TB/ĐU")
    q("#bulkTaskDoc").press("Tab")
    q("#bulkTaskDuplicate").wait_for()
    shot("04-nhap-nhieu-trung")
    q("#bulkTaskDuplicate").get_by_role("button",name="Quay lại chỉnh sửa").click()
    q("#bulkTaskDoc").fill("924-TB/ĐU")
    q("#bulkTaskTable").evaluate("""table => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain","Dòng mẫu\\tCó thời hạn\\t31/02/2026\\tĐơn vị không có");
      table.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,clipboardData}));
    }""")
    assert q("#bulk-deadline-1-error").inner_text()=="Thời hạn không hợp lệ."
    assert q("#bulk-unit-1-error").inner_text()=="Chưa chọn đơn vị thực hiện."
    page.evaluate("closeBulkTaskModal()")

    for kind, document, deadline in [("co_thoi_han", "925-TB/ĐU", "29/12/2026"), ("thuong_xuyen", "926-TB/ĐU", "")]:
        body = "Tổng hợp hồ sơ phục vụ kiểm tra."
        page.evaluate("openTaskModal()")
        q("#inDoc").fill(document)
        q("#inConclusion").fill(body)
        q("#inUnit").select_option(UNIT)
        q("#inTaskProgressType").select_option(kind)
        if deadline:
            q("#inDeadline").fill(deadline)
        page.get_by_role("button",name="Lưu nhiệm vụ",exact=True).click()
        q("#taskModal").wait_for(state="hidden")

        page.evaluate("openBulkTaskModal()")
        q("#bulkTaskDoc").fill(document)
        row=q("#bulkTaskTableBody tr").first
        row.locator('[data-field="conclusion"]').fill(body)
        row.locator('[data-field="loaiNhiemVu"]').select_option(kind)
        row.locator('[data-field="unit"]').select_option(UNIT)
        if deadline:
            row.locator('[data-field="deadline"]').fill(deadline)
        q("#bulkTaskDuplicate").get_by_role("button",name="Tiếp tục thêm nhiệm vụ").click()
        assert q("#bulkTaskSave").inner_text()=="Lưu 1 nhiệm vụ"
        q("#bulkTaskSave").click()
        q("#bulkTaskModal").wait_for(state="hidden")
        assert q("#taskExcelGrid tr.bulk-task-saved").count()==1
        saved=page.evaluate("""async doc => {
          const response=await getSupabaseClient().from('ubkt_tasks').select('data');
          return response.data.map(row=>row.data).filter(task=>task.doc===doc);
        }""",document)
        assert len(saved)==2 and comparable(saved[0])==comparable(saved[1]), saved
        for task in saved:
            assert task["loaiNhiemVu"]==kind and task["canRaSoatLoai"] is False
            assert task["tinhTrangThucHien"]=="chua_trien_khai"
            assert task["deadline"]==("2026-12-29" if deadline else "")

    page.evaluate("hideModuleToast();openTaskGridView()")
    q('#taskExcelGrid .grid-result-meta').filter(has_text="Kết quả đã ghi nhận").first.wait_for()
    assert q("#taskExcelGrid .grid-result-empty").count()
    assert q('#taskExcelGrid [data-task-id="demo-03"] .grid-result-meta').filter(has_text="12/2026").count()
    q("#taskExcelGrid").evaluate("el => el.scrollTop = 0")
    page.wait_for_timeout(250)
    shot("05-cot-F")
    q('#taskExcelGrid button[data-task-id="demo-legacy-1"]').click()
    q("#taskLogHistory .progress-legacy-result").wait_for()
    assert q("#taskLogHistory article").count()==1
    assert q("#taskLogHistory .progress-legacy-result button").count()==0
    assert q("#taskLogMetrics b").nth(0).inner_text()=="0"
    assert q("#taskLogMetrics b").nth(1).inner_text()=="13 ngày"
    shot("06-nhat-ky-ket-qua-cu")
    page.evaluate("closeTaskLogModal(true);openTaskLogModal('demo-03')")
    q("#taskLogHistory .progress-legacy-result").wait_for()
    assert q("#taskLogHistory article").count()>1
    assert "Kết quả đã ghi nhận" in q("#taskLogHistory article").last.inner_text()
    q("#taskLogScroll").evaluate("el => el.scrollTop = el.scrollHeight")
    shot("07-nhat-ky-ca-hai")
    q("#taskLogFilter").select_option("legacy_result")
    assert q("#taskLogHistory article").count()==1
    page.evaluate("closeTaskLogModal(true);openTaskLogModal('demo-legacy-3')")
    q("#taskLogHistory .progress-legacy-result").wait_for()
    assert q("#taskLogHistory .progress-legacy-result time").inner_text()=="—"
    page.evaluate("closeTaskLogModal(true);openBulkTaskModal()")
    q("#bulkTaskDoc").fill("927-TB/ĐU")
    page.evaluate("""parseBulkTaskPaste('Một\\tCó thời hạn\\t29/12/2026\\tBan Xây dựng Đảng\\nHai\\tThường xuyên\\t30/12/2026\\tVPĐU')""")
    assert q("#bulkTaskSave").inner_text()=="Lưu 2 nhiệm vụ"
    q("#bulkTaskSave").click()
    q("#bulkTaskModal").wait_for(state="hidden")
    q("#moduleToastTitle").get_by_text("Đã lưu 2 nhiệm vụ của văn bản 927-TB/ĐU.",exact=True).wait_for()
    assert page.evaluate("tasks.filter(task=>task.doc==='927-TB/ĐU').length")==2
    page.context.close()

    admin=visit("ubkt")
    admin.locator("#taskExcelGrid table").wait_for()
    admin.evaluate("switchPage('dashboard')")
    admin.locator("#dovKpis .dov-kpi").first.wait_for()
    admin.context.close()
    plain=visit()
    plain.locator("#loginUser").wait_for()
    plain.context.close()
    assert not errors, errors
    print("Đạt: dữ liệu hai đường nhập giống nhau, có hạn và thường xuyên; Excel, trùng, Nhật ký, ba màn hình khói và bảy ảnh.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
