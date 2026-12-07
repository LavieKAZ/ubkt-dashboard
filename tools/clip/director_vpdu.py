"""Quay trạng thái giao diện (bộ demo phiếu 23) để dựng 2 clip hướng dẫn VPĐU.
Mỗi ảnh lưu kèm tọa độ phần tử cần trỏ chuột, khoanh vùng."""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

KIT = Path(__file__).resolve().parent
OUT = Path(os.environ.get("CLIP_WORK", KIT / "work")) / "shots"; OUT.mkdir(parents=True, exist_ok=True)
META = json.load(open(OUT / "meta.json", encoding="utf-8")) if (OUT / "meta.json").exists() else {}
BASE = os.environ.get("CLIP_BASE", "http://localhost:8777/")
MOCK = str(KIT.parent / "demo" / "mock-supabase.js")

def bbox(pg, sel=None, text=None, within=None, nth=0):
    js = """([sel,text,within,nth])=>{
      let root=within?document.querySelector(within):document;
      if(!root) return null;
      let els=sel?[...root.querySelectorAll(sel)]:[...root.querySelectorAll('button,a,summary,label,span,b,div,td,th,p,h3,h4,li,time,select,input,textarea,strong')];
      els=els.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).visibility!=='hidden'});
      if(text) els=els.filter(e=>(e.innerText||e.value||'').trim()===text||(e.innerText||'').trim().startsWith(text));
      if(text&&!sel){ // phần tử nhỏ nhất chứa chữ
        els.sort((a,b)=>{const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect();return ra.width*ra.height-rb.width*rb.height});
      }
      const e=els[nth]; if(!e) return null;
      const r=e.getBoundingClientRect(); return [r.x,r.y,r.width,r.height].map(v=>Math.round(v));
    }"""
    return pg.evaluate(js, [sel, text, within, nth])

def lbox(pg, sel):
    try:
        loc = pg.locator(sel).first
        if loc.count() == 0: return None
        b = loc.bounding_box()
        return [round(b["x"]), round(b["y"]), round(b["width"]), round(b["height"])] if b else None
    except Exception:
        return None

class Dir:
    def __init__(self, pg): self.pg = pg
    def shot(self, name, boxes=None):
        self.pg.wait_for_timeout(350)
        self.pg.screenshot(path=str(OUT / f"{name}.jpg"), type="jpeg", quality=92)
        META[name] = {"boxes": {k: v for k, v in (boxes or {}).items()}}
        return name
    def type_frames(self, name, selector, text, step=1, boxes=None, clear=True):
        el = self.pg.locator(selector)
        el.click()
        if clear: el.fill("")
        frames = []
        self.shot(f"{name}_000", boxes); frames.append(f"{name}_000")
        i = 0; n = 1
        while i < len(text):
            chunk = text[i:i+step]; i += step
            self.pg.keyboard.type(chunk)
            self.pg.wait_for_timeout(30)
            fn = f"{name}_{n:03d}"; n += 1
            self.pg.screenshot(path=str(OUT / f"{fn}.jpg"), type="jpeg", quality=92)
            META[fn] = {"boxes": boxes or {}}
            frames.append(fn)
        META[name] = {"frames": frames, "boxes": boxes or {}}
        return frames

def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--lang=vi-VN"])
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1,
                            locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
        ctx.add_init_script(path=MOCK)
        pg = ctx.new_page(); d = Dir(pg)
        pg.add_style_tag  # noqa
        # ---------------- CLIP 1 ----------------
        pg.goto(BASE + "?demo=login"); pg.wait_for_timeout(2500)
        lb = {"user": bbox(pg, "#loginUser"), "pass": bbox(pg, "#loginPass"), "submit": bbox(pg, "#loginSubmit")}
        d.shot("c1_login0", lb)
        d.type_frames("c1_user", "#loginUser", "vpdu@tanmy.vn", step=1, boxes=lb)
        d.type_frames("c1_pass", "#loginPass", "matkhau2026", step=1, boxes=lb, clear=True)
        pg.click("#loginSubmit"); pg.wait_for_timeout(2500)
        d.shot("c1_dash", {"nav_tasks": bbox(pg, "#sidebar .nav-item[data-page=tasks]") or bbox(pg, text="Nhiệm vụ", within="#sidebar")})
        pg.evaluate("switchPage('tasks')"); pg.wait_for_timeout(1500)
        d.shot("c1_tasks", {"add": lbox(pg, "button:has-text('Thêm nhiệm vụ') >> visible=true")})
        pg.click("button:has-text('Thêm nhiệm vụ') >> visible=true"); pg.wait_for_timeout(900)
        d.shot("c1_chooser", {"single": bbox(pg, text="Nhập một nhiệm vụ")})
        pg.click("text=Nhập một nhiệm vụ"); pg.wait_for_timeout(1000)
        fb = lambda: {k: bbox(pg, "#" + v) for k, v in dict(doc="inDoc", type="inTaskProgressType", deadline="inDeadline",
                    concl="inConclusion", unit="inUnit", result="inResult").items()} | {
                    "save": bbox(pg, "#taskModal button", text="Lưu nhiệm vụ"),
                    "savemore": bbox(pg, "#taskModal button", text="Lưu và thêm nhiệm vụ cùng văn bản"),
                    "modal": bbox(pg, "#taskModal .pm-modal-card") or bbox(pg, "#taskModal > div"),
                    "result_label": bbox(pg, "label[for=inResult]")}
        d.shot("c1_form0", fb())
        d.type_frames("c1_doc", "#inDoc", "901-TB/ĐU", step=1, boxes=fb())
        pg.select_option("#inTaskProgressType", "co_thoi_han"); pg.dispatch_event("#inTaskProgressType", "change")
        d.shot("c1_type_co", fb())
        d.type_frames("c1_dl", "#inDeadline", "31/12/2026", step=1, boxes=fb())
        pg.select_option("#inTaskProgressType", "thuong_xuyen"); pg.dispatch_event("#inTaskProgressType", "change")
        d.shot("c1_type_tx", fb())
        pg.select_option("#inTaskProgressType", "co_thoi_han"); pg.dispatch_event("#inTaskProgressType", "change")
        pg.fill("#inDeadline", "31/12/2026")
        d.shot("c1_type_back", fb())
        concl = ("Tổ chức hội nghị quán triệt kết luận của Ban Thường vụ Đảng ủy về công tác kiểm tra, "
                 "giám sát năm 2027; báo cáo kết quả về Văn phòng Đảng ủy.")
        d.type_frames("c1_concl", "#inConclusion", concl, step=3, boxes=fb())
        pg.select_option("#inUnit", "Ban Xây dựng Đảng"); pg.dispatch_event("#inUnit", "change")
        d.shot("c1_unit", fb())
        pg.click("#taskModal button:has-text('Lưu và thêm nhiệm vụ cùng văn bản')"); pg.wait_for_timeout(1200)
        dupb = fb() | {"dup": bbox(pg, "#dupWarning"), "dup_continue": bbox(pg, "#dupWarning button", text="Tiếp tục thêm nhiệm vụ")}
        d.shot("c1_dup", dupb)
        pg.click("#dupWarning button:has-text('Tiếp tục thêm nhiệm vụ')"); pg.wait_for_timeout(1500)
        d.shot("c1_savedmore", fb())
        pg.click("#taskModal button:has-text('Đóng')"); pg.wait_for_timeout(900)
        # lọc cột Số văn bản = 901
        pg.click("th.col-doc details.task-grid-filter > summary"); pg.wait_for_timeout(300)
        pg.fill("th.col-doc .task-grid-filter-popover input", "901"); pg.keyboard.press("Enter"); pg.wait_for_timeout(900)
        pg.keyboard.press("Escape"); pg.mouse.click(1000, 120); pg.wait_for_timeout(500)
        newrow = pg.evaluate("""()=>{const td=[...document.querySelectorAll('td')].find(t=>t.innerText.includes('Tổ chức hội nghị quán triệt'));if(!td)return null;const r=td.closest('tr').getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)}""")
        d.shot("c1_table", {"newrow": newrow})
        pg.evaluate("switchPage('dashboard')"); pg.wait_for_timeout(1500)
        d.shot("c1_dash_after", {"cards": bbox(pg, text="Tổng nhiệm vụ")})
        pg.evaluate("switchPage('tasks')"); pg.wait_for_timeout(800)
        pg.click("button:has-text('Thêm nhiệm vụ') >> visible=true"); pg.wait_for_timeout(700)
        pg.click("text=Nhập một nhiệm vụ"); pg.wait_for_timeout(800)
        pg.click("#taskModal button:has-text('Lưu nhiệm vụ')"); pg.wait_for_timeout(700)
        d.shot("c1_errors", fb())
        pg.click("#taskModal button:has-text('Đóng')"); pg.wait_for_timeout(500)

        # ---------------- CLIP 2 ----------------
        ctx.close()
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, device_scale_factor=1,
                            locale="vi-VN", timezone_id="Asia/Ho_Chi_Minh")
        ctx.add_init_script(path=MOCK)
        pg = ctx.new_page(); d = Dir(pg)
        pg.goto(BASE + "?demo=vpdu#dashboard"); pg.wait_for_timeout(3000)
        d.shot("c2_dash", {"done": bbox(pg, text="Đã hoàn thành"), "doing": bbox(pg, text="Đang xử lý"),
                           "late": bbox(pg, text="Trễ hạn / Không hoàn thành (VPĐU)"), "src": bbox(pg, text="Số liệu theo Đánh giá của VPĐU")})
        pg.evaluate("switchPage('tasks')"); pg.wait_for_timeout(1500)
        d.shot("c2_tasks", {"fsum": bbox(pg, "th.col-final details > summary")})
        pg.click("th.col-final details > summary"); pg.wait_for_timeout(400)
        d.shot("c2_filter_open", {"fsel": bbox(pg, "th.col-final .task-grid-filter-popover select"), "fpop": bbox(pg, "th.col-final .task-grid-filter-popover")})
        pg.select_option("th.col-final .task-grid-filter-popover select", "Chưa thẩm định")
        pg.wait_for_timeout(800); pg.mouse.click(1000, 120); pg.wait_for_timeout(500)
        d.shot("c2_filtered", {"tabs": bbox(pg, text="Ban Xây dựng Đảng", within=".task-grid-sheet-tabs") or bbox(pg, text="Ban Xây dựng Đảng", nth=0)})
        tab = pg.locator("button:has-text('Ban Xây dựng Đảng') >> visible=true").last
        tab.click(); pg.wait_for_timeout(900)
        rowsel = "tr:has(td:has-text('Chuẩn bị nội dung hội nghị'))"
        rb = lambda: {"row": lbox(pg, rowsel), "result": lbox(pg, rowsel + " .task-progress-result"),
                      "final": lbox(pg, rowsel + " td[data-grid-field=final] select") or lbox(pg, rowsel + " select")}
        d.shot("c2_tab", rb() | {"tab": bbox(pg, "button", text="Ban Xây dựng Đảng")})
        pg.click("th.col-final details > summary"); pg.wait_for_timeout(300)
        pg.select_option("th.col-final .task-grid-filter-popover select", ""); pg.wait_for_timeout(600); pg.mouse.click(1000, 120); pg.wait_for_timeout(500)
        d.shot("c2_tab_all", rb())
        pg.click(rowsel + " .task-progress-result"); pg.wait_for_timeout(1500)
        drb = {"drawer": bbox(pg, "#taskLogModal"), "evid": bbox(pg, "#taskLogModal .progress-evidence, #taskLogModal [class*=evidence]") ,
               "directive": bbox(pg, "#taskLogModal button", text="Ý kiến chỉ đạo"), "close": bbox(pg, "#taskLogModal button[aria-label='Đóng']")}
        d.shot("c2_drawer", drb)
        pg.evaluate("closeTaskLogModal(true)"); pg.wait_for_timeout(800)
        d.shot("c2_row", rb())
        pg.select_option(rowsel + " select", "Hoàn thành"); pg.wait_for_timeout(1200)
        d.shot("c2_done", rb() | {"toast": bbox(pg, "#moduleToast"), "undo": bbox(pg, "#moduleToastAction")})
        row2 = "tr:has(td:has-text('Tổng hợp số liệu phục vụ giám sát'))"
        pg.select_option(row2 + " select", "Không hoàn thành"); pg.wait_for_timeout(900)
        d.shot("c2_confirm", {"row2": lbox(pg, row2), "final2": lbox(pg, row2 + " select"), "dlg": bbox(pg, "dialog[open]"),
                              "ok": bbox(pg, "dialog[open] button", text="Chốt kết quả"), "back": bbox(pg, "dialog[open] button", text="Quay lại")})
        pg.click("dialog[open] button:has-text('Quay lại')"); pg.wait_for_timeout(700)
        pg.evaluate("document.getElementById('moduleToast')?.classList.remove('show')"); pg.wait_for_timeout(400)
        d.shot("c2_back", {"row2": lbox(pg, row2), "final2": lbox(pg, row2 + " select")})
        pg.click(row2 + " .task-progress-result"); pg.wait_for_timeout(1500)
        d.shot("c2_drawer2", {"directive": bbox(pg, "#taskLogModal button", text="Ý kiến chỉ đạo"), "drawer": bbox(pg, "#taskLogModal")})
        pg.click("#taskLogModal button:has-text('Ý kiến chỉ đạo')"); pg.wait_for_timeout(900)
        d.shot("c2_cd_form", {"content": bbox(pg, "#taskLogContent"), "drawer": bbox(pg, "#taskLogModal")})
        d.type_frames("c2_cd", "#taskLogContent", "Đề nghị bổ sung văn bản minh chứng kết quả tổng hợp số liệu, báo cáo trước ngày 25/12/2026.", step=3,
                      boxes={"content": bbox(pg, "#taskLogContent"), "drawer": bbox(pg, "#taskLogModal")})
        pg.evaluate("closeTaskLogModal(true)"); pg.wait_for_timeout(800)
        # nhiệm vụ thường xuyên
        pg.locator("button:has-text('Tất cả nhiệm vụ') >> visible=true").last.click(); pg.wait_for_timeout(600)
        pg.click("th.col-final details > summary"); pg.wait_for_timeout(300)
        pg.select_option("th.col-final .task-grid-filter-popover select", ""); pg.wait_for_timeout(500); pg.mouse.click(1000, 120)
        pg.click("th.col-doc details.task-grid-filter > summary"); pg.wait_for_timeout(300)
        pg.fill("th.col-doc .task-grid-filter-popover input", "908"); pg.keyboard.press("Enter"); pg.wait_for_timeout(800)
        pg.mouse.click(1000, 120); pg.wait_for_timeout(500)
        rec = "button:has-text('Thẩm định tháng') >> visible=true"
        d.shot("c2_rec", {"rec": bbox(pg, "button", text="Thẩm định tháng")})
        pg.locator(rec).first.click(); pg.wait_for_timeout(800)
        d.shot("c2_rec_dlg", {"dlg": bbox(pg, "dialog[open]"), "dat": lbox(pg, "dialog[open] .progress-assessment-options label:has-text('Đạt') >> nth=0"),
                              "ok": bbox(pg, "dialog[open] button", text="Chốt kết quả")})
        pg.click("dialog[open] .progress-assessment-options label >> nth=0"); pg.wait_for_timeout(300)
        d.shot("c2_rec_dat", {"dat": lbox(pg, "dialog[open] .progress-assessment-options label >> nth=0"), "ok": bbox(pg, "dialog[open] button", text="Chốt kết quả")})
        pg.click("dialog[open] button:has-text('Chốt kết quả')"); pg.wait_for_timeout(1200)
        d.shot("c2_rec_done", {"chip": bbox(pg, text="Tháng 12: Đạt")})
        b.close()
    json.dump(META, open(OUT / "meta.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("shots:", len(META))
    for k, v in META.items():
        if "frames" not in v and not k[-3:].isdigit():
            miss = [kk for kk, vv in v["boxes"].items() if vv is None]
            if miss: print("MISSING", k, miss)

run()
