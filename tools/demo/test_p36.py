"""Phiếu 36: phân hệ riêng của Cơ quan UBKT (Tổ công tác 1374, kết luận thanh tra)."""
from playwright.sync_api import sync_playwright
BASE='http://127.0.0.1:8777/?demo='
MOCK='tools/demo/mock-supabase.js'
def ctx(p,role,w=1440,h=900,mob=False):
    b=p.chromium.launch();c=b.new_context(viewport={'width':w,'height':h},is_mobile=mob,has_touch=mob,locale='vi-VN',timezone_id='Asia/Ho_Chi_Minh')
    c.add_init_script(path=MOCK);pg=c.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.goto(BASE+role);pg.wait_for_timeout(2500);return b,pg,errs
with sync_playwright() as p:
    b,pg,errs=ctx(p,'ubkt')
    pg.evaluate("switchPage('opinion')");pg.wait_for_timeout(800)
    assert pg.inner_text('#gsPaCount')=='3 thông tin'
    pg.click('text=Tiếp nhận thông tin');pg.wait_for_timeout(400)
    assert pg.input_value('#gsF_so')=='04'
    pg.fill('#gsF_ngay','12/12');pg.fill('#gsF_noidung','Phản ánh thử nghiệm');pg.fill('#gsF_han','32/12/2026')
    pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(400)
    assert pg.inner_text('#moduleToastTitle')=='Ngày chưa đúng'
    pg.fill('#gsF_han','31/12/2026');pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(800)
    assert pg.inner_text('#gsDrawerTitle')=='Thông tin phản ánh số 04/2026'
    pg.select_option('#gsLogStatus','dang_xac_minh');pg.fill('#gsLogText','Giao UBND phường xác minh');pg.click('text=Ghi nhật ký');pg.wait_for_timeout(800)
    assert pg.evaluate("document.querySelectorAll('#gsLogList li').length")==2
    assert 'Đang xác minh' in pg.inner_text('#gsDrawerSub')
    pg.keyboard.press('Escape');pg.wait_for_timeout(400)
    pg.click('text=Tiếp nhận thông tin');pg.wait_for_timeout(300);pg.fill('#gsF_so','01');pg.fill('#gsF_ngay','01/12/2026');pg.fill('#gsF_noidung','x');pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(300)
    assert pg.inner_text('#moduleToastTitle')=='Trùng số thứ tự';pg.keyboard.press('Escape');pg.wait_for_timeout(300)
    pg.click('#gsPaKpis >> text=Quá hạn');pg.wait_for_timeout(200)
    assert pg.evaluate("document.querySelectorAll('#gsPaList .gs-row:not(.is-head)').length")==1
    pg.evaluate("switchPage('conclusions')");pg.wait_for_timeout(800)
    pg.click('text=Thêm kết luận');pg.wait_for_timeout(300)
    pg.fill('#gsF_sohieu','45/KL-TTP');pg.fill('#gsF_ngaykl','05/12/2026');pg.fill('#gsF_trichyeu','Kết luận thanh tra thử');pg.fill('#gsF_hankl','30/06/2027')
    pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(800)
    assert pg.inner_text('#gsDrawerTitle')=='Thêm kiến nghị'
    pg.fill('#gsF_noidungkn','Thu hồi 10 triệu');pg.fill('#gsF_tienkn','10000000');pg.fill('#gsF_tienthu','12000000')
    pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(300)
    assert pg.inner_text('#moduleToastTitle')=='Số tiền chưa đúng'
    pg.fill('#gsF_tienthu','4000000');pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(800)
    assert pg.inner_text('#gsKlCount')=='3 kết luận · 4 kiến nghị', pg.inner_text('#gsKlCount')
    assert pg.inner_text('.gs-kpi.is-money b').startswith('84.000.000')
    pg.click('.gs-kn-table .gs-row:not(.is-head) >> text=Thu hồi khoản chi');pg.wait_for_timeout(600)
    pg.select_option('#gsF_ttkn','hoan_thanh');pg.click('#gsDrawerFoot .is-primary');pg.wait_for_timeout(800)
    assert 'Hoàn thành' in pg.inner_text('#gsDrawerSub')
    assert any('Cập nhật tình trạng' in t for t in pg.eval_on_selector_all('#gsLogList li','els=>els.map(e=>e.textContent)'))
    assert not errs, errs
    b.close()
    for role in ['vpdu','unit:MTTQ']:
        b,pg,errs=ctx(p,role)
        pg.evaluate("switchPage('opinion')");pg.wait_for_timeout(600)
        assert pg.evaluate("document.querySelector('#appScreen section.page:not(.hidden)')?.id")!='page-opinion', role
        assert pg.evaluate("document.querySelectorAll('#gsPaList .gs-row').length")==0
        b.close()
    b,pg,errs=ctx(p,'admin',390,844,True)
    pg.evaluate("switchPage('conclusions')");pg.wait_for_timeout(800)
    assert pg.evaluate("document.querySelector('.gs-search').getBoundingClientRect().right")<=390
    pg.screenshot(path='tools/demo/out/p36/dien-thoai-ket-luan.png',full_page=True) if __import__('os').makedirs('tools/demo/out/p36',exist_ok=True) is None else None
    assert not errs, errs
    b.close()
print('Đạt Phiếu 36: tiếp nhận, kiểm ngày, trùng số, nhật ký chuyển tình trạng, lọc quá hạn, kết luận và kiến nghị, số tiền, chỉ UBKT/Quản trị, điện thoại.')
