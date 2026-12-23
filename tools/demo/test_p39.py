"""Chạy với VITE_DEMO=1, cổng 5199. Chỉ dùng dữ liệu giả và PGlite."""
import json
import os
import re
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
OUT = Path(os.environ.get('P39_OUT', ROOT / 'tools/demo/out/p39'))
OUT.mkdir(parents=True, exist_ok=True)
BASE = os.environ.get('P39_BASE', 'http://127.0.0.1:5199/bao-cao-ktgs/')
fixture = json.loads((ROOT/'tools/demo/fixture.json').read_text(encoding='utf8'))
sample = fixture['keHoachNam']
errors = []


def test(browser, db):
    def rpc(request):
        db.stdin.write(json.dumps(request)+'\n')
        db.stdin.flush()
        return json.loads(db.stdout.readline())

    def open_page(role):
        page = browser.new_page(viewport={'width':1366,'height':768}, locale='vi-VN')
        page.set_default_timeout(20000)
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.on('console',lambda msg: errors.append(msg.text) if msg.type=='error' else None)
        page.route('**/*',lambda route: route.continue_() if route.request.url.startswith(BASE.split('/bao-cao-ktgs')[0] + '/') else route.abort())
        page.route('**/config.js',lambda r:r.fulfill(body='',content_type='application/javascript'))
        page.route('**/tools/demo/fixture.json',lambda r:r.fulfill(json=fixture))
        page.expose_function('ktgsLocal',rpc)
        page.add_init_script(path=ROOT/'tools/demo/mock-supabase.js')
        page.goto(BASE+'?demo='+role+('' if role=='unit' else '#ubkt'))
        if role!='unit':
            page.locator('.demo-login').click()
        page.locator('.kh-entry button').click()
        page.locator('main.kh').wait_for()
        return page

    def photo(page, name):
        page.evaluate('document.fonts.ready')
        for w in (375,390,1024,1280,1920,1366):
            page.set_viewport_size({'width':w,'height':812 if w<600 else 768})
            page.evaluate('window.scrollTo(0,0)')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (name,w)
            page.screenshot(path=OUT/f'{name}-{w}.png',full_page=name=='B1')
            if name=='B2':
                page.evaluate('window.scrollTo(300,800)')
                page.screenshot(path=OUT/f'{name}-{w}-cuon.png')
        page.evaluate('window.scrollTo(0,0)')

    unit = open_page('unit')
    def button(page, text):
        page.get_by_role('button',name=text,exact=True).click()

    def submit(count=30, committee=False, special=False, incomplete=False, draft=False, first=False):
        select=unit.locator('section select').first
        expect(select.locator('option')).to_have_count(53)
        for inactive in sample['hetHieuLuc']:
            expect(select.locator(f'option[value="{inactive}"]')).to_have_count(0)
        select.select_option(sample['donVi'])
        unit.select_option('[name=chi_uy]',str(committee).lower())
        unit.fill('[name=dang_vien]',str(count))
        unit.select_option('[name=to_dang]','false')
        unit.get_by_label('Tình trạng').select_option('du_thao' if draft else 'ban_hanh')
        if not draft:
            unit.fill('[name=so]','01-KH/CB')
            unit.get_by_placeholder('dd/mm/yyyy').fill('15/01/2027')
            unit.fill('[name=trich_yeu]','Kế hoạch kiểm tra, giám sát năm 2027')
            for i,kind in enumerate(['tx','cd'] if special else ['tx'],1):
                button(unit,'Thêm nội dung')
                unit.select_option(f'[name=loai{i}]',kind)
                if kind!='tx':
                    expect(unit.locator(f'[name=ma_bieu{i}] option')).to_have_count(1)
                    unit.select_option(f'[name=tu_thang{i}]','4')
                    unit.select_option(f'[name=den_thang{i}]','5')
                for k,v in dict(noi_dung='Thực hiện nghị quyết',doi_tuong='Bí thư',thoi_gian='Quý I',
                                phuong_phap='' if incomplete else 'Qua báo cáo',phan_cong='Phó Bí thư').items():
                    unit.fill(f'[name={k}{i}]',v)
            rows = unit.locator('.kh-preview tbody tr')
            expect(rows).to_have_count(2 if special else 1)
            expect(rows.first).to_contain_text('Giám sát thường xuyên')
            expect(rows.first).to_contain_text('Thực hiện nghị quyết')
            if special:
                expect(rows.last).to_contain_text('Tháng 4 đến tháng 5')
                expect(rows.last).to_contain_text(unit.locator('[name=ma_bieu2] option:checked').inner_text())
                rows.last.get_by_role('button',name='Sửa').click()
                expect(unit.locator('[name=loai2]')).to_be_focused()
                unit.fill('[name=noi_dung2]', 'Thực hiện nghị quyết bổ sung')
                expect(rows.last).to_contain_text('Thực hiện nghị quyết bổ sung')
                unit.fill('[name=noi_dung2]', 'Thực hiện nghị quyết')
            if first:
                photo(unit,'B1')
        button(unit,'Gửi thông tin')
        if not first and not draft:
            unit.fill('[name=ly_do]','Điều chỉnh nội dung')
            button(unit,'Gửi thông tin')
        expect(unit.get_by_role('heading',name='Đã tiếp nhận thông tin')).to_be_visible()
        expect(unit.locator('main')).not_to_contain_text('Chưa đạt')
        receipt = unit.locator('section[role=status]')
        expect(receipt).to_contain_text('2027')
        expect(receipt).to_contain_text(f"{0 if draft else 2 if special else 1} nội dung")
        if draft:
            expect(receipt).not_to_contain_text('01-KH/CB')
        else:
            expect(receipt).to_contain_text('01-KH/CB')
        button(unit,'Khai cho đơn vị khác')

    unit.locator('section select').first.select_option(sample['dangBo'])
    expect(unit.locator('[name=chi_uy]')).to_have_count(0)
    submit(draft=True)
    admin=open_page('admin')
    row=admin.locator('[data-unit=CB001]')
    expect(row).to_contain_text('Đang dự thảo')
    row.locator('button').click()
    expect(admin.locator('main')).to_contain_text('Chưa có kế hoạch')
    for group,date in [('B','31/12/2026'),('A','15/01/2027')]:
        button(admin,'Đặt thời hạn')
        admin.get_by_label('Loại đơn vị').select_option(group)
        admin.get_by_placeholder('dd/mm/yyyy').fill(date)
        admin.get_by_label('Lý do').fill('Đặt hạn theo loại đơn vị')
        button(admin,'Lưu thời hạn')
        expect(admin.locator('.kh-summary')).to_contain_text(date)
    board=open_page('ubkt')
    expect(board.locator('tbody tr')).to_have_count(52)
    expect(board.get_by_text('Đặt thời hạn')).to_have_count(0)
    button(board,'Danh sách nhắc')
    expect(board.locator('section')).to_contain_text('Chưa khai (51)')
    expect(board.locator('section')).to_contain_text('Chưa ban hành (1)')
    for args,ok in [({'first':True},True),({'count':31},False),({'committee':True},False),
                    ({'committee':True,'special':True},True),({'incomplete':True},False)]:
        submit(**args)
        button(board,'Báo cáo theo kỳ')
        board.locator('.kh-entry button').click()
        r=board.locator('[data-unit=CB001]')
        expect(r.locator('td').nth(2)).to_have_text('Đạt' if ok else re.compile('Chưa đạt'))
        expect(r).to_contain_text('Đúng hạn')
    photo(board,'B2')
    board.get_by_label('Cán bộ theo dõi').select_option(label=sample['canBo'])
    board.get_by_label('Tình trạng ban hành').select_option('ban_hanh')
    expect(board.locator('tbody tr')).to_have_count(1)
    r.locator('button').click()
    expect(board.locator('section')).to_contain_text('01-KH/CB')
    expect(board.locator('section')).to_contain_text('Chưa xác định')
    expect(board.locator('[type=file]')).to_have_count(0)
    board.screenshot(path=OUT/'C1.png')
    button(board,'Danh sách nhắc')
    expect(board.locator('section')).to_contain_text('Cần bổ sung (1)')
    button(admin,'Đặt thời hạn')
    admin.get_by_label('Loại đơn vị').select_option('A')
    admin.get_by_placeholder('dd/mm/yyyy').fill('17/01/2027')
    admin.get_by_label('Lý do').fill('Điều chỉnh thời hạn')
    button(admin,'Lưu thời hạn')
    expect(admin.locator('.kh-summary')).to_contain_text('17/01/2027')
    button(admin,'Đặt thời hạn')
    expect(admin.locator('section')).to_contain_text('15/01/2027 → 17/01/2027')
    admin.screenshot(path=OUT/'B3.png')
    assert not errors,errors
    print('Đạt B1, B2, B3, C1')


if __name__=='__main__':
    with subprocess.Popen(['node','supabase/tests/ke-hoach-nam.pglite.mjs','--bridge'],cwd=ROOT,
                          stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,encoding='utf8') as db:
        assert db.stdout.readline().strip()=='ready'
        with sync_playwright() as pw:
            test(pw.chromium.launch(),db)
