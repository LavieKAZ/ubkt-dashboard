"""Nghiệm thu Phiếu 27B bằng Playwright và dữ liệu mock cục bộ."""
import os
from pathlib import Path
from urllib.parse import quote

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
BASE = os.environ.get("CLIP_BASE", "http://127.0.0.1:8777/")
OUT = ROOT / "tools/demo/out/p27b"


def visit(browser, role, width, errors):
    context = browser.new_context(viewport={"width": width, "height": 900}, locale="vi-VN",
                                  timezone_id="Asia/Ho_Chi_Minh")
    context.route("**/*", lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    context.add_init_script(path=ROOT / "tools/demo/mock-supabase.js")
    page = context.new_page()
    page.set_default_timeout(6500)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(BASE + "?demo=" + quote(role) + "#tasks")
    page.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid tr[data-task-row]')")
    if role in ("vpdu","ubkt","admin"): page.evaluate("openGridTaskIntake()")
    return page


def shot(page, name):
    page.evaluate("document.fonts.ready")
    page.screenshot(path=OUT / (name + ".png"), animations="disabled")


def paste(control, text):
    control.focus()
    control.evaluate("""(el,text)=>{
      const data=new DataTransfer();
      data.setData("text/plain",text);
      el.dispatchEvent(new ClipboardEvent("paste",{bubbles:true,cancelable:true,clipboardData:data}));
    }""", text)


def run(browser):
    OUT.mkdir(parents=True, exist_ok=True)
    errors = []
    for fullscreen in (False, True):
        page = visit(browser, "vpdu", 1366, errors)
        page.evaluate("""()=>{
          const base=tasks[0];
          tasks.push(...Array.from({length: 215},(_,i)=>({...base,id:"visual-"+i,doc:"Mẫu "+(i+1)})));
          renderTaskListFull();
        }""")
        if fullscreen:
            page.evaluate("toggleTaskGridWorkmode()")
        rows = page.locator(".task-grid-records > tr")
        expect(rows).to_have_count(100)
        if fullscreen:
            assert page.locator(".task-sheet-appbar").bounding_box()["height"] <= 40
        grid=page.locator("#taskExcelGrid")
        head=grid.locator("thead")
        before=float(grid.evaluate("el=>parseFloat(el.style.getPropertyValue('--grid-sticky-header'))"))
        head.evaluate("el=>el.rows[1].cells[0].style.paddingTop='40px'")
        page.wait_for_function("""before => parseFloat(document.querySelector("#taskExcelGrid").style.getPropertyValue("--grid-sticky-header"))>before""",arg=before)
        head.evaluate("el=>el.rows[1].cells[0].style.paddingTop=''")
        for x,y in ((0,2000),(10000,2000),(300,1500)):
            grid.evaluate("(el,xy)=>el.scrollTo(...xy)",[x,y])
            page.wait_for_function("""()=>{
              const grid=document.querySelector('#taskExcelGrid'), row=grid.querySelector('.task-intake-entry');
              const top=grid.getBoundingClientRect().top+grid.querySelector('thead').offsetHeight;
              return ['doc','conclusion'].every(field=>{
                const box=row.querySelector('[data-intake-field="'+field+'"]').getBoundingClientRect();
                return box.top>=top-1&&document.elementFromPoint(box.left+8,box.top+8)?.closest('tr')===row;
              });
            }""")
            page.wait_for_function("""y=>{const el=document.querySelector("#taskExcelGrid");return Math.abs(el.scrollTop-y)<1 && el.classList.contains("is-scrolled");}""",arg=y)
            if x==300: assert grid.evaluate("el=>el.scrollLeft") == grid.evaluate("el=>Math.min(300,el.scrollWidth-el.clientWidth)")
        shot(page, "01-cuon-toan-man-hinh" if fullscreen else "07-cuon-che-do-thuong")
        page.context.close()

    page = visit(browser, "vpdu", 1920, errors)
    entry = page.locator(".task-intake-entry")
    expect(entry).to_be_visible()
    assert page.evaluate("canAddTasks()")
    doc = entry.get_by_role("textbox", name="Số văn bản")
    content = entry.get_by_role("textbox", name="Nội dung kết luận")
    date = entry.get_by_role("textbox", name="Thời hạn")
    lead = entry.get_by_role("textbox", name="Chủ trì")
    doc.fill("927-TB/ĐU")
    content.fill("Rà soát kế hoạch triển khai và tổng hợp tiến độ công tác.")
    date.focus()
    expect(entry.get_by_role("button", name="Chọn ngày…")).to_be_visible()
    assert entry.locator("td:nth-child(5) input").count()==1
    entry.get_by_role("button", name="Thường xuyên").click()
    lead.fill("Ban Xây dựng")
    expect(entry.get_by_role("button",name="Ban Xây dựng Đảng")).to_be_visible()
    shot(page,"02-goi-y-chu-tri")
    lead.press("ArrowDown")
    lead.press("Enter")
    expect(lead).to_have_value("Ban Xây dựng Đảng")
    doc.focus()
    for control in (content,lead,entry.get_by_role("textbox",name="Phối hợp"),date):
        page.keyboard.press("Tab")
        expect(control).to_be_focused()
    date.press("Enter")
    expect(content).to_have_value("")
    expect(doc).to_have_value("927-TB/ĐU")
    expect(content).to_be_focused()
    assert page.evaluate("tasks.find(task=>task.doc==='927-TB/ĐU').loaiNhiemVu")== "thuong_xuyen"
    assert entry.locator("td:nth-child(4) [data-intake-field]").count()==2

    paste(doc, "\tTổ chức quán triệt nội dung triển khai\tBan Xây dựng Đảng\t\t31/12\n"
               "\tTổ chức quán triệt nội dung triển khai\tUBND phường\t\t31/12\n"
               "\tTổ chức quán triệt nội dung triển khai\tMTTQ\t\t31/12\n"
               "\tTổng hợp kết quả báo cáo kỳ tiếp theo\tUBND phường\t\tTX")
    staged = page.locator(".task-intake-pending")
    expect(staged).to_have_count(2)
    expect(staged.first.locator(".is-highlighted")).to_have_count(2)
    assert page.evaluate("tasks.filter(task=>task.doc==='927-TB/ĐU').length")==1
    assert staged.first.locator("td:nth-child(4) .is-highlighted").count()==2
    assert staged.first.locator("td:nth-child(5) input").input_value()=="31/12"
    expect(staged.first.locator("td:nth-child(4)").get_by_role("button",name="Tách: mỗi đơn vị tự thực hiện")).to_be_visible()
    colors=staged.evaluate_all("(rows)=>rows.map(row=>getComputedStyle(row.cells[1]).backgroundColor)")
    assert len(set(colors))==1
    shot(page, "04-gop-cac-dong-excel")
    staged.first.get_by_role("button", name="Tách: mỗi đơn vị tự thực hiện").click()
    expect(staged).to_have_count(4)
    page.get_by_role("button",name="Bỏ các dòng chờ lưu").click()
    expect(staged).to_have_count(0)

    content.fill("Rà soát kế hoạch triển khai và tổng hợp tiến độ công tác.")
    date.fill("TX")
    lead.fill("UBND phường")
    lead.press("Control+Enter")
    warning=page.locator(".task-intake-duplicate")
    expect(warning.get_by_role("button",name="Mỗi đơn vị tự thực hiện")).to_be_visible()
    shot(page, "05-canh-bao-trung")
    warning.get_by_role("button",name="Thêm UBND phường làm phối hợp").press("Enter")
    expect(warning).to_have_count(0)
    assert page.evaluate("taskCoUnits(tasks.find(task=>task.doc==='927-TB/ĐU')).includes('UBND Phường')")

    paste(lead,"Ban Xây dựng Đảng, UBND phường")
    expect(lead).to_have_value("Ban Xây dựng Đảng")
    expect(entry.locator(".is-highlighted")).to_have_text("UBND phường")

    lead.press("Escape")
    expect(lead).to_have_value("")
    doc.press("Control+z")
    expect(lead).to_have_value("Ban Xây dựng Đảng")

    row=page.locator('tr[data-task-row]').filter(has=page.locator('td[data-task-id="demo-01"]'))
    core=row.locator('[data-grid-field="deadline"] input')
    core.fill("31/12/2027")
    core.press("Tab")
    reason=page.get_by_role("textbox",name="Lý do điều chỉnh")
    expect(reason).to_be_visible()
    expect(reason).to_be_focused()
    expect(page.locator(".task-core-adjust")).to_contain_text("31/12/2027")
    shot(page, "07-ly-do-dieu-chinh")
    reason.press("Escape")
    expect(reason).to_have_count(0)
    expect(core).not_to_have_value("31/12/2027")
    core.fill("31/12/2027")
    core.press("Tab")
    expect(reason).to_be_focused()
    reason.fill("Điều chỉnh theo lịch triển khai của đơn vị.")
    page.locator(".task-core-adjust").get_by_role("button",name="Lưu").click()
    clock=row.get_by_role("button",name="Lịch sử chỉnh sửa")
    expect(clock).to_be_visible()
    clock.click()
    change=page.locator(".task-progress-entry.is-core_change")
    expect(change).to_contain_text("Văn phòng Đảng ủy")
    expect(change).to_contain_text("Điều chỉnh theo lịch triển khai")
    expect(change).to_contain_text("31/12/2027")
    page.locator("#taskLogTabs [data-log-tab=\"core_change\"]").click()
    expect(page.locator("#taskLogHistory article")).to_have_count(1)
    page.locator("#taskLogTabs [data-log-tab=\"\"]").click()
    shot(page, "08-lich-su-chinh-sua")
    page.evaluate("""async () => {
      await writeTaskCoreChanges(tasks.find(task=>task.id==='demo-01'),
        {unit:'HĐND',loaiNhiemVu:'thuong_xuyen',deadline:'',_changeReason:'Điều chỉnh nhiều trường'});
      closeTaskLogModal(true);await openTaskLogModal('demo-01');
    }""")
    combined=page.locator(".task-progress-entry.is-core_change").filter(has_text="Điều chỉnh nhiều trường")
    expect(combined).to_have_count(1)
    expect(combined).to_contain_text("HĐND phường")
    expect(combined).to_contain_text("Thường xuyên")
    page.evaluate("closeTaskLogModal(true);Object.assign(tasks.find(t=>t.id==='demo-01'),{vpduAssessment:'Hoàn thành',loaiNhiemVu:'co_thoi_han',deadline:'2027-12-31'});renderTaskListFull()")
    expect(row.locator("td:first-child .task-core-lock")).to_have_count(1)
    expect(row.locator(".task-core-lock")).to_have_count(1)
    expect(row.locator("[data-core-locked]")).to_have_count(4)
    shot(page, "09-o-bi-khoa")
    page.context.close()

    page=visit(browser,"ubkt",1920,errors)
    page.evaluate("""async ()=>{
      const base={...tasks.find(task=>task.id==="demo-01"),doc:"928-TB/ĐU",result:"",latestProgressSummary:"",conclusion:"Tổ chức triển khai quán triệt theo kế hoạch chung.",vpduAssessment:"Chưa thẩm định",coUnits:[],coUnit:""};
      const examples=[{...base,id:"review-one",unit:"Ban Xây dựng Đảng"},{...base,id:"review-two",unit:"UBND Phường"}];
      const {error}=await getSupabaseClient().from("ubkt_tasks").insert(examples.map(data=>({id:data.id,data})));
      if(error)throw Error(error.message);
      tasks.push(...examples);
      renderTaskListFull();
    }""")
    page.locator("#taskGridUnitSelect").select_option("review-duplicates")
    expect(page.get_by_role("heading",name="Rà soát trùng chủ trì")).to_be_visible()
    expect(page.get_by_role("button",name="Gộp thành phối hợp").first).to_be_visible()
    review=page.locator(".task-duplicate-review")
    card=review.locator("section").filter(has_text="928-TB/ĐU")
    expect(card.get_by_role("radio")).to_have_count(2)
    expect(card.get_by_role("button",name="Gộp thành phối hợp")).to_be_disabled()
    card.get_by_role("radio").first.check()
    expect(card.get_by_role("button",name="Gộp thành phối hợp")).to_be_enabled()
    jump=card.get_by_role("button",name="Dòng ",exact=False).first
    ordinal=jump.inner_text().split()[-1]
    jump.click()
    expect(page.locator(".task-duplicate-target .task-row-open")).to_have_text(ordinal)
    for width in (1366,1920):
        page.set_viewport_size({"width":width,"height":900})
        shot(page, f"10-ra-soat-trung-chu-tri-{width}")
    group_count=review.locator("section").count()
    card.get_by_role("button",name="Gộp thành phối hợp").click()
    expect(card).to_have_count(0)
    expect(review.locator("section")).to_have_count(group_count-1)
    assert page.evaluate("tasks.some(t=>t.id.startsWith('review-')&&t.mergedInto)")
    for width in (1280,1440):
        page.set_viewport_size({"width":width,"height":900})
        if width==1280:
            page.locator("#taskIntakeDetails").get_by_role("button",name="Đóng").click()
        assert page.locator(".task-sheet-app-actions").evaluate("node=>node.scrollWidth<=node.clientWidth+1")

    page.evaluate("switchPage('dashboard')")
    expect(page.locator("#dovKpis .dov-kpi").first).to_be_visible()
    page.evaluate("switchPage('tasks');switchProgressLedger(true)")
    expect(page.locator("#progressLedgerTable")).to_be_visible()
    page.context.close()

    unit=visit(browser,"unit:UBND phường",1280,errors)
    expect(unit.locator(".task-intake-entry")).to_have_count(0)
    expect(unit.locator(".task-grid-records tr").first).to_be_visible()
    unit.context.close()
    assert not errors, errors
    print("Đạt Phiếu 27B: căn cột, cuộn dọc/ngang, Excel, lý do, dòng thời gian, khóa và rà soát.")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(args=["--lang=vi-VN"])
        try:
            run(browser)
        finally:
            browser.close()
