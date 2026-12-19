"""Phiếu 37: Ủy ban nhân dân phường giao phần việc cho đơn vị trực thuộc trên cùng nhiệm vụ; thẩm định cấp một."""
from urllib.parse import quote
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8777/?demo='
MOCK='tools/demo/mock-supabase.js'
OUT='tools/demo/out/p37/'
import os; os.makedirs(OUT,exist_ok=True)
def ctx(p,role,w=1440,h=900,mob=False):
    b=p.chromium.launch();c=b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,locale='vi-VN',timezone_id='Asia/Ho_Chi_Minh')
    c.add_init_script(path=MOCK);pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(BASE+quote(role));pg.wait_for_timeout(2600);pg.evaluate("switchPage('tasks')");pg.wait_for_timeout(1200);return b,pg,errs
ROW="document.querySelector('[data-task-card=\"demo-ubnd-3\"]')||document.querySelector('tr[data-task-id=\"demo-ubnd-3\"]')"
def task_text(pg,tid):
    return pg.evaluate(f"""(()=>{{const t=[...document.querySelectorAll('[data-task-card="{tid}"],tr')].find(e=>e.matches('[data-task-card="{tid}"]')||e.querySelector('[data-task-id="{tid}"],[onclick*="{tid}"]'));return t?t.innerText:''}})()""")
with sync_playwright() as p:
    # 1. UBND phường: thấy phân công, công nhận, giao thêm; chưa đề nghị kết thúc được khi còn phần việc
    b,pg,errs=ctx(p,'unit:UBND phường')
    text=task_text(pg,'demo-ubnd-3')
    assert 'Giao 2 đơn vị trực thuộc · 0/2 hoàn thành · 1 chờ công nhận' in text, text
    assert 'Giao đơn vị trực thuộc' in text
    assert 'Đề nghị kết thúc' not in text, 'Còn phần việc chưa công nhận thì chưa đề nghị kết thúc'
    pg.evaluate("openUbndPhanCong('demo-ubnd-3')");pg.wait_for_timeout(500)
    dlg='dialog.task-progress-dialog'
    assert pg.locator(dlg+' .ubnd-pc-row').count()==2
    pg.screenshot(path=OUT+'01-ubnd-hop-thoai.png')
    pg.click(dlg+' [data-pc="approve"]');pg.wait_for_timeout(900)
    assert pg.inner_text('#moduleToastTitle')=='Đã công nhận hoàn thành phần việc'
    assert 'Hoàn thành' in pg.inner_text(dlg+' .ubnd-pc-row:has-text("Phòng Nội vụ")')
    # giao thiếu nội dung bị chặn, giao đúng thành công
    pg.check(dlg+' input[value="Phòng Kinh tế - Hạ tầng"]');pg.click(dlg+' [type="submit"]');pg.wait_for_timeout(400)
    assert 'nội dung giao' in pg.inner_text(dlg+' [role="alert"]')
    pg.fill(dlg+' textarea[name="noi_dung"]','Kiểm tra hiện trạng công trình, báo cáo kết quả.');pg.fill(dlg+' input[name="thoi_han"]','28/12/2026')
    pg.click(dlg+' [type="submit"]');pg.wait_for_timeout(900)
    assert pg.inner_text('#moduleToastTitle')=='Đã giao đơn vị trực thuộc'
    text=task_text(pg,'demo-ubnd-3')
    assert 'Giao 3 đơn vị trực thuộc · 1/3 hoàn thành' in text, text
    pg.screenshot(path=OUT+'02-ubnd-bang.png')
    assert not errs, errs
    b.close()
    # 2. Trạm Y tế: thấy nhiệm vụ với vai trò Được giao, đề nghị hoàn thành
    b,pg,errs=ctx(p,'unit:Trạm Y tế')
    text=task_text(pg,'demo-ubnd-3')
    assert 'Được giao' in text and 'Phần việc được giao' in text and 'Báo cáo phần việc' in text, text
    assert 'Đề nghị gia hạn' not in text and 'Đề nghị kết thúc' not in text
    pg.screenshot(path=OUT+'03-don-vi-duoc-giao.png')
    pg.evaluate("openDonViDeNghiXong('demo-ubnd-3')");pg.wait_for_timeout(400)
    pg.fill(dlg+' textarea[name="ket_qua"]','Đã cung cấp đủ số liệu kiểm tra quý IV.');pg.fill(dlg+' input[name="van_ban_ngay"]','31/02/2026')
    pg.click(dlg+' [type="submit"]');pg.wait_for_timeout(400)
    assert 'không hợp lệ' in pg.inner_text(dlg+' [role="alert"]')
    pg.fill(dlg+' input[name="van_ban_ngay"]','14/12/2026');pg.fill(dlg+' input[name="van_ban_so"]','12/BC-TYT')
    pg.click(dlg+' [type="submit"]');pg.wait_for_timeout(900)
    assert pg.inner_text('#moduleToastTitle')=='Đã gửi đề nghị công nhận'
    assert 'Chờ công nhận' in task_text(pg,'demo-ubnd-3')
    # Nhật ký mở được cho đơn vị được giao
    pg.evaluate("openTaskLogModal('demo-ubnd-3')");pg.wait_for_timeout(800)
    assert pg.evaluate("document.getElementById('taskLogModal')?.classList.contains('open')")
    assert not errs, errs
    b.close()
    # 3. Đơn vị không được giao không thấy nhiệm vụ
    b,pg,errs=ctx(p,'unit:Phòng Văn hóa - Khoa học')
    assert task_text(pg,'demo-ubnd-3')==''
    b.close()
    # 4. VPĐU: xem phân công, không có nút giao
    b,pg,errs=ctx(p,'vpdu')
    pg.evaluate("setTaskGridSource&&setTaskGridSource('all')");pg.wait_for_timeout(600)
    pg.evaluate("openUbndPhanCong('demo-ubnd-3')");pg.wait_for_timeout(400)
    assert pg.locator(dlg+' .ubnd-pc-row').count()==2 and pg.locator(dlg+' [data-pc]').count()==0 and pg.locator(dlg+' .ubnd-pc-form').count()==0
    pg.screenshot(path=OUT+'04-vpdu-xem.png')
    assert not errs, errs
    b.close()
    # 5. Điện thoại: hộp thoại gọn
    b,pg,errs=ctx(p,'unit:UBND phường',390,844,True)
    pg.evaluate("openUbndPhanCong('demo-ubnd-3')");pg.wait_for_timeout(500)
    assert pg.evaluate("document.querySelector('dialog.task-progress-dialog').scrollWidth<=document.documentElement.clientWidth")
    pg.screenshot(path=OUT+'05-dien-thoai.png')
    b.close()
print('p37: đạt')
