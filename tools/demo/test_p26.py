"""Nghiệm thu Phiếu 26B trên máy chủ cục bộ cổng 8777."""
import os
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("CLIP_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "docs/ux/p26"


def run(browser):
    errors = []
    OUT.mkdir(parents=True, exist_ok=True)
    def visit(role, tab="tasks"):
        context = browser.new_context(viewport={"width":1920,"height":1080},locale="vi-VN",
                                      timezone_id="Asia/Ho_Chi_Minh",device_scale_factor=1)
        context.route("**/*",lambda r:r.continue_() if r.request.url.startswith(BASE) else r.abort())
        context.add_init_script(path=ROOT/"tools/demo/mock-supabase.js")
        page=context.new_page()
        page.set_default_timeout(8000)
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(BASE+"?demo="+quote(role)+"#"+tab)
        page.wait_for_function("window.uxTasksLoaded")
        return page

    def shot(page,name):
        page.evaluate("document.fonts.ready")
        page.screenshot(path=OUT/(name+".png"))

    def choose(host):
        host.get_by_role("button",name="Đơn vị phối hợp").click()
        host.get_by_role("checkbox",name="UBND phường",exact=True).check()
        host.get_by_role("checkbox",name="Ủy ban MTTQ phường",exact=True).check()

    vpdu=visit("vpdu")
    vpdu.evaluate("openTaskModal()")
    vpdu.locator("#inDoc").fill("930-TB/ĐU")
    vpdu.locator("#inConclusion").fill("Đối chiếu kết quả phối hợp của các đơn vị.")
    vpdu.locator("#inUnit").select_option("Ban Xây dựng Đảng")
    vpdu.locator("#inTaskProgressType").select_option("thuong_xuyen")
    choose(vpdu.locator("#inPartners"))
    search=vpdu.locator("#inPartners input[type=search]")
    search.fill("HĐND")
    search.press("ArrowDown")
    vpdu.locator("#inPartners").get_by_role("checkbox",name="HĐND phường").press("Enter")
    vpdu.locator("#inPartners").get_by_role("button",name="Bỏ HĐND phường").click()
    assert vpdu.locator("#inPartners .partner-picker-panel").is_visible()
    search.fill("")
    shot(vpdu,"01-o-phoi-hop")
    search.press("Escape")
    vpdu.get_by_role("button",name="Lưu nhiệm vụ",exact=True).click()
    vpdu.locator("#taskModal").wait_for(state="hidden")
    vpdu.evaluate("hideModuleToast();openBulkTaskModal()")
    vpdu.locator("#bulkTaskDoc").fill("930-TB/ĐU")
    row=vpdu.locator("#bulkTaskTableBody tr").first
    row.locator('[data-field="conclusion"]').fill("Đối chiếu kết quả phối hợp của các đơn vị.")
    row.locator('[data-field="loaiNhiemVu"]').select_option("thuong_xuyen")
    row.locator('[data-field="unit"]').select_option("Ban Xây dựng Đảng")
    choose(row.locator(".bulk-task-partners"))
    vpdu.locator("#bulkTaskDuplicate").get_by_role("button",name="Tiếp tục thêm nhiệm vụ").click()
    vpdu.wait_for_function("bulkApprovedDoc===norm(bulkTaskDoc.value)")
    assert row.locator(".partner-picker-toggle").inner_text()=="2 đơn vị"
    shot(vpdu,"02-nhap-nhieu-phoi-hop")
    vpdu.locator("#bulkTaskSave").click()
    vpdu.locator("#bulkTaskModal").wait_for(state="hidden")
    saved=vpdu.evaluate("""async () => (await getSupabaseClient().from('ubkt_tasks').select('data')).data
      .map(row=>row.data).filter(task=>task.doc==='930-TB/ĐU')""")
    assert len(saved)==2
    excluded={"id","order","sourceResolution","sourceTable","time","createdAt","updatedAt"}
    def clean(record):
        if isinstance(record,dict):return {key:clean(value) for key,value in record.items() if key not in excluded}
        if isinstance(record,list):return [clean(value) for value in record]
        return record
    assert clean(saved[0])==clean(saved[1]),saved
    assert saved[0]["coUnits"]==["MTTQ","UBND Phường"]
    vpdu.context.close()

    ubkt=visit("ubkt")
    ubkt.evaluate("openTaskGridView({taskId:'demo-01'})")
    button=ubkt.locator('[data-task-roles="demo-01"]')
    button.scroll_into_view_if_needed()
    assert "Ủy ban MTTQ phường" in button.inner_text()
    shot(ubkt,"03-cot-don-vi")
    button.click()
    dialog=ubkt.get_by_role("dialog",name="Sửa vai trò đơn vị")
    dialog.locator('[name="lead"]').select_option("UBND Phường")
    assert dialog.locator(".task-role-chip").count()==1
    assert "Ủy ban MTTQ phường" in dialog.locator(".task-role-chip").inner_text()
    shot(ubkt,"04-sua-vai-tro")
    dialog.get_by_role("button",name="Lưu",exact=True).click()
    dialog.wait_for(state="hidden")
    assert ubkt.evaluate("tasks.find(t=>t.id==='demo-01').coUnits").count("UBND Phường")==0
    ubkt.evaluate("hideModuleToast();openTaskLogModal('demo-03')")
    ubkt.locator("#taskLogHistory article").first.wait_for()
    assert "Phối hợp:" in ubkt.locator("#taskLogChips").inner_text()
    shot(ubkt,"05-nhat-ky-vai-tro")
    ubkt.evaluate("closeTaskLogModal(true);switchPage('dashboard')")
    row=ubkt.locator(".dov-unit-row",has=ubkt.locator(".dov-unit-name[data-unit='UBND Phường']")).first
    row.scroll_into_view_if_needed()
    partner=row.locator(".dov-unit-partners")
    assert int(partner.locator("b").inner_text())>0
    shot(ubkt,"06-tien-do-cot-phoi-hop")
    partner.click()
    assert ubkt.evaluate("""[...document.querySelectorAll('#taskExcelGrid tbody tr')].every(tr=>{
      const id=tr.querySelector('td').dataset.taskId;
      return taskCoUnits(tasks.find(t=>String(t.id)===id)).includes('UBND Phường');
    })""")
    ubkt.context.close()

    unit=visit("unit:UBND phường")
    unit.evaluate("openTaskGridView({taskId:'demo-01'});openTaskLogModal('demo-01')")
    unit.locator("#taskLogHistory article").first.wait_for()
    assert unit.locator("#taskLogPrimary").inner_text()=="+ Ý kiến phối hợp"
    assert unit.locator("#taskLogHistory .is-phoi_hop .task-role-chip").inner_text()=="Phối hợp"
    assert not unit.locator('[data-task-roles="demo-01"]').count()
    assert not unit.locator('td[data-task-id="demo-01"][data-grid-field="deadline"] button').count()
    shot(unit,"07-don-vi-phoi-hop")
    unit.context.close()
    assert not errors,errors
    print("Đạt Phiếu 26B: hai đường nhập, đổi chủ trì, quyền đơn vị, nhật ký, số liệu và bảy ảnh.")


if __name__=="__main__":
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
