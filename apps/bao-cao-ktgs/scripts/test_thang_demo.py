"""Kiểm thử giao diện báo cáo kiểm tra, giám sát tháng bằng bản dựng dữ liệu mẫu.

Dựng: VITE_DEMO=1 npx vite build --outDir /tmp/demo-ktgs
Phục vụ: thư mục chứa liên kết bao-cao-ktgs -> /tmp/demo-ktgs, cổng 8790.
Chạy: python3 scripts/test_thang_demo.py
"""
import io
import os
from pathlib import Path

import openpyxl
from playwright.sync_api import expect, sync_playwright

BASE = os.environ.get('KTGS_DEMO_BASE', 'http://localhost:8790/bao-cao-ktgs/')
OUT = Path(__file__).resolve().parent.parent / 'docs' / 'anh-thang'
OUT.mkdir(parents=True, exist_ok=True)


def shot(page, name):
    page.screenshot(path=str(OUT / name), full_page=True)


def no_overflow(page):
    w = page.evaluate('document.documentElement.scrollWidth - document.documentElement.clientWidth')
    assert w <= 1, f'Trang bị tràn ngang {w}px'


with sync_playwright() as p:
    browser = p.chromium.launch()
    errors = []

    # ===== Đơn vị (chi bộ) khai báo cáo tháng =====
    for mobile in (False, True):
        ctx = browser.new_context(viewport={'width': 390, 'height': 844} if mobile else {'width': 1280, 'height': 900})
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(BASE)
        expect(page.get_by_text('Kỳ báo cáo: Tháng 12 năm 2026')).to_be_visible()
        page.get_by_label('Đơn vị').click()
        # Kỳ tháng: chỉ chi bộ, đảng bộ
        expect(page.locator('.unit-options')).not_to_contain_text('Thường trực Hội đồng nhân dân phường')
        expect(page.locator('.unit-options')).not_to_contain_text('Cơ quan tham mưu')
        page.get_by_label('Đơn vị').fill('Chi bộ khu phố 3')
        expect(page.locator('.unit-selected')).to_contain_text('Chi bộ khu phố 3')
        page.get_by_label('Họ và tên người lập báo cáo').fill('Người kiểm thử')
        page.locator('select').filter(has_text='-- chọn --').select_option('Bí thư')
        page.get_by_role('button', name='Tiếp theo').click()
        expect(page.get_by_role('heading', name='I. Kiểm tra, giám sát của cấp ủy các cấp và chi bộ')).to_be_visible()
        # Chi bộ: không có nhóm tổ chức đảng trong kiểm tra theo Điều 30, không có bước UBKT
        k30 = page.get_by_role('region', name='Kiểm tra theo Điều 30 Điều lệ Đảng')
        k30.get_by_role('button', name='Thêm cuộc').click()
        expect(k30).not_to_contain_text('Tổ chức đảng cấp dưới được kiểm tra')
        k30.get_by_label('Số đảng viên được kiểm tra').fill('3')
        k30.get_by_label('Là cấp ủy viên các cấp').fill('1')
        k30.get_by_label('Thực hiện tốt').fill('3')
        kl = page.get_by_role('region', name='Thi hành kỷ luật')
        kl.get_by_role('button', name='Thêm vụ việc').click()
        expect(kl.get_by_text('Đối tượng', exact=True)).to_have_count(0)  # chi bộ chỉ kỷ luật đảng viên
        kl.get_by_label('Khiển trách').check()
        if not mobile:
            shot(page, '01-don-vi-khai-thang.png')
        else:
            no_overflow(page)
            shot(page, '02-don-vi-khai-thang-dien-thoai.png')
        page.get_by_role('button', name='Tiếp theo').click()
        expect(page.get_by_role('heading', name='Xem lại, nộp')).to_be_visible()
        expect(page.locator('.facts')).to_contain_text('Kiểm tra theo Điều 30 Điều lệ Đảng')
        expect(page.locator('.facts')).to_contain_text('Thi hành kỷ luật')
        page.get_by_role('button', name='Nộp báo cáo').click()
        expect(page.get_by_role('heading', name='Đã nộp báo cáo')).to_be_visible()
        expect(page.locator('.public-receipt')).to_contain_text('Số cuộc, vụ việc đã khai')
        ctx.close()

    # ===== Đảng bộ: có bước Ủy ban kiểm tra =====
    ctx = browser.new_context(viewport={'width': 1280, 'height': 900})
    page = ctx.new_page()
    page.goto(BASE)
    page.get_by_label('Đơn vị').fill('Đảng bộ Trường Mầm non Phú Mỹ')
    expect(page.locator('.unit-selected')).to_contain_text('Đảng bộ Trường Mầm non Phú Mỹ')
    page.get_by_label('Họ và tên người lập báo cáo').fill('Người kiểm thử')
    page.locator('select').filter(has_text='-- chọn --').select_option('Bí thư')
    page.get_by_role('button', name='Tiếp theo').click()
    page.get_by_role('button', name='Tiếp theo').click()
    expect(page.get_by_role('heading', name='II. Kiểm tra, giám sát của UBKT các cấp')).to_be_visible()
    tc = page.get_by_role('region', name='Giải quyết tố cáo')
    tc.get_by_role('button', name='Thêm vụ việc').click()
    tc.get_by_label('Đảng viên').check()
    tc.get_by_label('Tố đúng và đúng một phần').check()
    tc.get_by_label('Đúng, có vi phạm').check()
    page.get_by_role('button', name='Tiếp theo').click()
    page.get_by_role('button', name='Nộp báo cáo').click()
    expect(page.get_by_role('heading', name='Đã nộp báo cáo')).to_be_visible()
    ctx.close()

    # ===== UBKT: thẩm định, nhập đầu kỳ, xuất tệp =====
    ctx = browser.new_context(viewport={'width': 1366, 'height': 900}, accept_downloads=True)
    page = ctx.new_page()
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Cùng phiên dữ liệu mẫu: chi bộ khu phố 3 nộp trước, rồi UBKT thẩm định.
    page.goto(BASE)
    page.get_by_label('Đơn vị').fill('Chi bộ khu phố 3')
    page.get_by_label('Họ và tên người lập báo cáo').fill('Người kiểm thử')
    page.locator('select').filter(has_text='-- chọn --').select_option('Bí thư')
    page.get_by_role('button', name='Tiếp theo').click()
    k30 = page.get_by_role('region', name='Kiểm tra theo Điều 30 Điều lệ Đảng')
    k30.get_by_role('button', name='Thêm cuộc').click()
    k30.get_by_label('Số đảng viên được kiểm tra').fill('3')
    k30.get_by_label('Là cấp ủy viên các cấp').fill('1')
    k30.get_by_label('Thực hiện tốt').fill('3')
    kl = page.get_by_role('region', name='Thi hành kỷ luật')
    kl.get_by_role('button', name='Thêm vụ việc').click()
    kl.get_by_label('Khiển trách').check()
    page.get_by_role('button', name='Tiếp theo').click()
    page.get_by_role('button', name='Nộp báo cáo').click()
    expect(page.get_by_role('heading', name='Đã nộp báo cáo')).to_be_visible()
    page.evaluate("location.hash = '#ubkt'")
    page.get_by_role('button', name='Vào bảng điều hành UBKT (demo)').click()
    expect(page.get_by_role('heading', name='Tình hình nhập liệu')).to_be_visible()
    expect(page.locator('.board')).to_contain_text('Đã nộp')
    shot(page, '03-ubkt-tinh-hinh-nhap-lieu.png')
    page.locator('.uname', has_text='Đảng bộ Trường THPT Ngô Quyền').filter(has_text='Đảng bộ Trường THPT Ngô Quyền').locator('xpath=ancestor::tr').first.click()
    expect(page.locator('.tk-nhan-xet')).to_contain_text('lớn hơn')
    shot(page, '04-ubkt-chi-tiet.png')
    page.get_by_role('button', name='Trả lại đơn vị').click()
    expect(page.get_by_text('Vui lòng nhập lý do trả lại.')).to_be_visible()
    page.get_by_label('Lý do trả lại').fill('Đề nghị rà soát số đảng viên phải thi hành kỷ luật.')
    page.get_by_role('button', name='Trả lại đơn vị').click()
    expect(page.get_by_text('Đã trả lại đơn vị.')).to_be_visible()
    page.get_by_role('button', name='Về danh sách đơn vị').click()
    page.get_by_text('Chi bộ khu phố 3', exact=True).click()
    page.get_by_role('button', name='Xác nhận đạt').click()
    expect(page.get_by_text('Đã xác nhận báo cáo.')).to_be_visible()

    # Báo cáo của Đảng ủy phường
    page.get_by_role('button', name='Báo cáo của Đảng ủy phường').click()
    dt = page.get_by_role('region', name='Tiếp nhận, xử lý đơn thư phản ánh, tố cáo')
    dt.get_by_role('button', name='Thêm vụ việc').click()
    dt.get_by_label('Tổng số đơn thư').fill('4')
    dt.get_by_label('Đơn tố cáo').fill('1')
    dt.get_by_label('Phản ánh, kiến nghị').fill('3')
    page.get_by_role('button', name='Lưu báo cáo').click()
    expect(page.get_by_text('Đã lưu báo cáo.')).to_be_visible()
    page.get_by_role('button', name='Tình hình nhập liệu').click()

    # Số liệu nộp Thành ủy: đầu kỳ từ tệp tháng trước
    page.get_by_role('button', name='Số liệu nộp UBKT Thành ủy').click()
    expect(page.locator('.tk-bieu')).to_be_visible()
    wb = openpyxl.load_workbook(Path(__file__).resolve().parent.parent / 'public/mau/mau-thong-ke-ktgs.xlsx')
    ws = wb['Tong hop']
    ws['I15'] = 10
    ws['F209'] = 5
    buf = io.BytesIO()
    wb.save(buf)
    page.locator('input[type=file]').set_input_files({'name': 'thang11.xlsx', 'mimeType': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'buffer': buf.getvalue()})
    expect(page.get_by_text('thang11.xlsx: 2 ô có số liệu.')).to_be_visible()
    page.get_by_role('button', name='Lưu số liệu đầu kỳ').click()
    expect(page.get_by_text('Đã lưu số liệu đầu kỳ.')).to_be_visible()
    row15 = page.locator('.tk-bieu tbody tr').nth(15 - 7)
    # CB014 (đã xác nhận trong dữ liệu mẫu) 2 + Chi bộ khu phố 3 vừa xác nhận 3 + đầu kỳ 10
    expect(row15).to_contain_text('15')
    shot(page, '05-ubkt-so-lieu-nop-thanh-uy.png')
    with page.expect_download() as d:
        page.get_by_role('button', name='Xuất tệp nộp UBKT Thành ủy').click()
    assert d.value.suggested_filename.endswith('.xlsx'), d.value.suggested_filename
    path = '/tmp/ktgs-xuat-thang.xlsx'
    d.value.save_as(path)
    x = openpyxl.load_workbook(path)
    assert x.sheetnames == ['Tong hop', 'Danh sach don vi'], x.sheetnames
    t = x['Tong hop']
    assert t['A3'].value == 'TT'
    assert t['K1'].value == 'Đảng ủy phường Tân Mỹ', t['K1'].value
    assert t['I15'].value == 15, t['I15'].value
    assert t['C15'].value == 15, t['C15'].value
    assert t['I16'].value == 2, t['I16'].value
    assert t['I49'].value == 2, t['I49'].value       # 2 đảng viên bị khiển trách (mẫu + kiểm thử)
    assert t['G35'].value == 0, 'Báo cáo bị trả lại chưa vào lũy kế'
    assert t['F209'].value == 5, 'Báo cáo Đảng ủy phường chưa xác nhận: chỉ đầu kỳ'
    assert t['D9'].value == 0
    assert t['B9'].value == 'Số tổ chức đảng cấp dưới được kiểm tra'
    assert not errors, errors
    ctx.close()
    browser.close()
print('Đạt báo cáo tháng: đơn vị khai, nộp; UBKT thẩm định, đầu kỳ, xuất tệp đúng mẫu')
