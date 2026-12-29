"""Nghiệm thu Phiếu 28: nguồn Chỉ đạo TTĐU và intake theo khung mở rộng."""
import os
from pathlib import Path
from urllib.parse import quote
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[2]; BASE=os.environ.get("CLIP_BASE","http://127.0.0.1:8777/"); OUT=ROOT/"tools/demo/out/p28"

def visit(browser, role="vpdu", width=1366):
    ctx=browser.new_context(viewport={"width":width,"height":900},locale="vi-VN",timezone_id="Asia/Ho_Chi_Minh")
    ctx.route("**/*",lambda route: route.continue_() if route.request.url.startswith(BASE) else route.abort())
    ctx.add_init_script(path=ROOT/"tools/demo/mock-supabase.js")
    page=ctx.new_page(); page.set_default_timeout(7000); page.goto(BASE+"?demo="+quote(role)+"#tasks")
    page.wait_for_function("window.uxTasksLoaded && !!document.querySelector('#taskExcelGrid')")
    return page

def shot(page,name):
    page.evaluate("document.fonts.ready"); page.screenshot(path=OUT/(name+".png"),animations="disabled")

def paste(control,text):
    control.focus(); control.evaluate("""(el,text)=>{const data=new DataTransfer();data.setData('text/plain',text);el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));}""",text)

def run(browser):
    OUT.mkdir(parents=True,exist_ok=True)
    page=visit(browser); page.evaluate("""()=>{tasks.push({id:'p28-demo',doc:'12-CV/ĐU',group:'Ý kiến chỉ đạo của TTĐU',coQuanBanHanh:'Đảng ủy phường',ngayVanBan:'2026-12-08',soDen:'88',trichYeu:'Triển khai nhiệm vụ quý IV',nguoiChiDao:'bi_thu',ngayButPhe:'2026-12-09',conclusion:'Rà soát và báo cáo kết quả trước ngày 20/12.',unit:'Ban Xây dựng Đảng',coUnits:['UBND Phường'],deadline:'2026-12-20'});renderTaskListFull();}""")
    expect(page.locator(".task-source-toggle",has_text="Chỉ đạo của Thường trực Đảng ủy")).to_be_visible(); shot(page,"01-nguon-toggle")
    page.get_by_role("button",name="Chỉ đạo của Thường trực Đảng ủy",exact=False).first.click(); expect(page.locator(".task-directive-doc")).to_be_visible(); shot(page,"02-luoi-chi-dao")
    page.evaluate("toggleTaskGridToolbar()"); page.locator("#taskCenterSearch").fill("Đảng ủy phường"); expect(page.locator(".task-grid-records tr")).to_have_count(1); shot(page,"03-tim-kiem-truong-nguon")
    page.locator("#taskCenterSearch").fill(""); page.evaluate("toggleTaskGridToolbar()")
    page.locator("button[onclick='openGridTaskIntake()']:visible").first.click(); entry=page.locator(".task-intake-entry"); expect(entry.get_by_role("textbox",name="Số, ký hiệu văn bản đến")).to_be_visible(); shot(page,"04-intake-khung")
    entry.get_by_role("textbox",name="Số, ký hiệu văn bản đến").fill("13-CV/ĐU"); entry.get_by_role("textbox",name="Cơ quan ban hành").fill("Đảng ủy phường"); entry.get_by_role("textbox",name="Trích yếu").fill("Đôn đốc thực hiện"); entry.get_by_role("textbox",name="Người chỉ đạo").click(); expect(entry.locator(".task-director-menu")).to_be_visible(); shot(page,"05-goi-y-nguoi-chi-dao")
    entry.get_by_role("textbox",name="Người chỉ đạo").fill("bt"); entry.get_by_role("textbox",name="Ngày bút phê").fill("2026-12-09"); entry.get_by_role("textbox",name="Ý kiến chỉ đạo").fill("Tổng hợp tiến độ"); entry.get_by_role("textbox",name="Chủ trì").fill("Ban Xây dựng"); entry.get_by_role("textbox",name="Thời hạn").fill("31/12"); shot(page,"06-dien-chi-dao")
    paste(entry.get_by_role("textbox",name="Số, ký hiệu văn bản đến"),"14-CV/ĐU\tUBND phường\tVề rà soát hồ sơ\tct\t08/12/2026\tGiao Ban Xây dựng Đảng tham mưu\tBan Xây dựng Đảng\tMTTQ\t31/12\n14-CV/ĐU\tUBND phường\tVề rà soát hồ sơ\ttt\t08/12/2026\tBáo cáo kết quả về Thường trực\tVăn phòng Đảng ủy\t\ttx")
    expect(page.locator(".task-intake-pending")).to_have_count(2); shot(page,"07-dan-excel")
    entry.get_by_role("button",name="Mở chi tiết dòng").click(); expect(page.locator("#taskIntakeDetails")).to_contain_text("Ngày bút phê"); shot(page,"08-chi-tiet")
    page.evaluate("setTaskGridSource('all')"); shot(page,"09-tat-ca-nguon")
    page.set_viewport_size({"width":390,"height":844}); shot(page,"10-mobile")
    page.context.close(); print("Đạt demo Phiếu 28: 10 ảnh nghiệm thu tại",OUT)

if __name__=="__main__":
    with sync_playwright() as p:
        with p.chromium.launch(headless=True) as browser: run(browser)
