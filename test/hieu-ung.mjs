// Hiệu ứng trang khách, chạy trên bản 1 file:  node test/dong-goi.mjs && node test/hieu-ung.mjs [thư mục ảnh]
import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), anh = process.argv[2]; const { chromium } = createRequire(path.resolve(goc, '../SHTD-Dashboard/package.json'))('playwright');
const br = await chromium.launch({ channel: 'chrome' }); let rot = 0; const ok = (t, c, x = '') => { if (!c) rot++; console.log((c ? 'ĐẠT ' : 'RỚT ') + t + (c ? '' : ' → ' + x)); };
await Promise.all([[390, 844, 'no-preference'], [1440, 900, 'no-preference'], [390, 844, 'reduce']].map(async ([w, h, giam]) => {
  const v = w + (giam === 'reduce' ? ' giảm chuyển động' : '') + ': ', c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: w < 800, reducedMotion: giam, locale: 'vi-VN' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => ok(v + 'lỗi JS', false, e.message));
  const chup = t => anh ? p.screenshot({ path: path.join(anh, `hu-${w}-${giam === 'reduce' ? 'giam-' : ''}${t}.png`) }) : null;
  try {
    await p.goto(pathToFileURL(path.join(goc, 'ban-gui/LauBo_trang-khach.html')).href); await p.waitForSelector('.dem');
    await p.click('[data-ma=L600] [data-d="1"]'); await p.waitForTimeout(350);
    ok(v + 'chọn nồi → bước 1 đánh dấu, thanh đặt hàng hiện', await p.locator('.buoc .roi').count() === 1 && await p.isVisible('#dinh')); await chup('chon');
    await p.click('[data-ma=L600] .phong'); await p.waitForTimeout(300); ok(v + 'mở ảnh', await p.isVisible('#anhTo')); await chup('anh');
    const c1 = await p.textContent('#anhChu'); await p.click('#anhSau'); ok(v + 'ảnh sau', await p.textContent('#anhChu') !== c1);
    await p.goBack(); await p.waitForTimeout(150); ok(v + 'nút Quay lại đóng ảnh, còn giỏ', !await p.isVisible('#anhTo') && /600\.000đ/.test(await p.textContent('#tom .tong')));
    await p.click('[data-ma=L800] .phong'); await p.keyboard.press('Escape'); await p.waitForTimeout(200); ok(v + 'Esc đóng ảnh, trả con trỏ về ảnh cũ', !await p.isVisible('#anhTo') && await p.evaluate(() => document.activeElement.matches('[data-ma=L800] .phong')));
    await p.click('[data-ma=L800] .phong'); await p.click('#anhDong'); await p.waitForTimeout(200); ok(v + 'nút đóng ảnh', !await p.isVisible('#anhTo'));
    await p.fill('#ten', 'Khách Thử'); await p.fill('#sdt', '0911'); await p.click('#dia_chi'); ok(v + 'SĐT thiếu số báo ngay', /đủ 10 số/.test(await p.textContent('#e-sdt'))); await p.waitForTimeout(320); await chup('form');
    await p.fill('#sdt', '0911 222 333'); await p.fill('#dia_chi', 'Số 9 phố Thử'); await p.click('#ghi_chu'); ok(v + 'sửa đúng thì hết lỗi, có dấu tích, đủ 2 bước', await p.textContent('#e-sdt') === '' && await p.locator('.o.dung').count() === 3 && await p.locator('.buoc .roi').count() === 2, await p.locator('.o.dung').count());
    await p.fill('#ngay_nhan', await p.getAttribute('#ngay_nhan', 'max')); await p.click('#gui'); await p.waitForSelector('#xong:not([hidden])'); await p.waitForTimeout(800); ok(v + 'gửi xong, nút hết trạng thái chờ', !await p.getAttribute('#gui', 'aria-busy')); await chup('xong');
    await p.click('#chep'); await p.waitForTimeout(100); ok(v + 'chép mã có phản hồi', await p.textContent('#chep') !== 'Chép mã đơn');
    if (giam === 'reduce') ok(v + 'không còn chuyển động', await p.evaluate(() => document.getAnimations().length === 0));
  } catch (e) { ok(v + 'chạy hết luồng', false, e.message.split('\n')[0]); } await c.close();
})); await br.close(); console.log(rot ? rot + ' rớt' : 'TẤT CẢ ĐẠT'); process.exit(rot ? 1 : 0);
