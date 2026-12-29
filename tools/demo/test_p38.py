"""Phiếu 38: Đăng ký tài khoản đơn vị thuộc Ủy ban nhân dân phường phải chọn bộ phận, chức danh bắt buộc;
nhật ký hiện họ tên, chức danh và đơn vị người cập nhật."""
import json, os
from urllib.parse import quote
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:8777/'
MOCK='tools/demo/mock-supabase.js'
OUT='tools/demo/out/p38/'
os.makedirs(OUT, exist_ok=True)
fixture=json.load(open('tools/demo/fixture.json', encoding='utf-8'))
fixture['profile']={**fixture['profile'], 'full_name':'Nguyễn Văn An', 'position_title':'Chuyên viên'}

def browser(p):
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':1440,'height':900}, locale='vi-VN', timezone_id='Asia/Ho_Chi_Minh')
    c.add_init_script(path=MOCK)
    c.route('**/tools/demo/fixture.json', lambda r: r.fulfill(status=200, content_type='application/json', body=json.dumps(fixture, ensure_ascii=False)))
    pg=c.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
    return b, pg, errs

with sync_playwright() as p:
    # 1. Hộp thoại đăng ký: danh mục cấp một không còn phòng ban; chọn UBND phường thì phải chọn bộ phận
    b, pg, errs = browser(p)
    pg.goto(ROOT); pg.wait_for_timeout(2500)
    pg.evaluate("openRegisterModal()"); pg.wait_for_timeout(500)
    tops=pg.eval_on_selector_all('#registerUnit option', 'o=>o.map(x=>x.value)')
    assert 'UBND Phường' in tops and 'Phòng Nội vụ' not in tops, tops
    assert pg.is_hidden('#registerSubUnitField')
    pg.fill('#registerFullName', 'Trần Thị Bình'); pg.fill('#registerEmail', 'binh.noivu@example.test')
    pg.select_option('#registerUnit', 'UBND Phường'); pg.wait_for_timeout(200)
    assert pg.is_visible('#registerSubUnitField')
    subs=pg.eval_on_selector_all('#registerSubUnit option', 'o=>o.map(x=>x.textContent.trim())')
    assert 'Lãnh đạo Ủy ban nhân dân phường' in subs and 'Phòng Nội vụ' in subs and 'Trạm Y tế' in subs, subs
    pg.fill('#registerPassword', 'MatKhau#2026x'); pg.fill('#registerPasswordConfirm', 'MatKhau#2026x')
    pg.click('#registerForm [type="submit"]'); pg.wait_for_timeout(300)
    assert 'bộ phận' in pg.inner_text('#registerSubUnitError'), 'Phải chọn bộ phận'
    pg.select_option('#registerSubUnit', 'Phòng Nội vụ')
    pg.click('#registerForm [type="submit"]'); pg.wait_for_timeout(300)
    assert 'chức danh' in pg.inner_text('#registerPositionError'), 'Phải nhập chức danh'
    pg.screenshot(path=OUT+'01-dang-ky-bo-phan.png')
    # đổi đơn vị khác thì ẩn ô bộ phận
    pg.select_option('#registerUnit', 'MTTQ'); pg.wait_for_timeout(200)
    assert pg.is_hidden('#registerSubUnitField')
    assert not errs, errs
    b.close()

    # 2. Nhật ký: họ tên · chức danh · đơn vị
    b, pg, errs = browser(p)
    pg.goto(ROOT+'?demo=vpdu'); pg.wait_for_timeout(2600); pg.evaluate("switchPage('tasks')"); pg.wait_for_timeout(1200)
    tid=pg.evaluate("(tasks.find(t=>t&&t.id)||{}).id")
    pg.evaluate(f"""getSupabaseClient().from('task_progress_logs').insert({{task_id:{json.dumps(tid)},author_id:'demo-vpdu',entry_type:'chi_dao',content:'Đề nghị đơn vị báo cáo kết quả trước ngày 25.'}})""")
    pg.wait_for_timeout(400)
    pg.evaluate(f"openTaskLogModal({json.dumps(tid)})"); pg.wait_for_timeout(1200)
    text=pg.inner_text('#taskLogHistory')
    assert 'Nguyễn Văn An · Chuyên viên · Văn phòng Đảng ủy' in text, text[:600]
    pg.screenshot(path=OUT+'02-nhat-ky.png')
    assert not errs, errs
    b.close()
print('p38 ok')
