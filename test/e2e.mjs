// Chạy: node test/e2e.mjs [thư mục ảnh]   — tự mở máy chủ tĩnh, dùng Playwright của repo SHTD cạnh bên
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), anh = process.argv[2];
const { chromium } = createRequire(path.resolve(goc, '../SHTD-Dashboard/package.json'))('playwright');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.jpg': 'image/jpeg' };
// /that/ = chạy thật với máy chủ giả lập (cùng lõi); còn lại = demo
globalThis.LauBoCore = createRequire(import.meta.url)('../assets/js/core.js'); const Mau = createRequire(import.meta.url)('../assets/js/api.js'); const dbThat = Mau.mau(Date.now()); let phienOk = true, tre = 400;
const sv = http.createServer((q, r) => {
  if (q.method === 'POST') { let b = ''; q.on('data', x => b += x); q.on('end', () => setTimeout(() => { let o; const { action, payload, token } = JSON.parse(b);
    try { if (action === 'dang-nhap') { if (payload.mk !== 'that123') throw Object.assign(new Error('Sai tài khoản hoặc mật khẩu.')); o = { ok: true, data: { token: 'T', ten: 'Chủ quán', quyen: 'chu' } }; } else o = { ok: true, data: LauBoCore.xuLy(action, payload, { db: dbThat, now: Date.now(), nguoi: token === 'T' && phienOk ? { ten: 'Chủ quán', quyen: 'chu' } : null }) }; } catch (e) { o = { ok: false, loi: e.message, truong: e.truong }; }
    r.writeHead(200, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); }, tre)); return; }
  const that = q.url.startsWith('/that/'); if (that) q.url = q.url.slice(5);
  if (q.url.endsWith('config.js')) { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(fs.readFileSync(path.join(goc, 'assets/js/config.js'), 'utf8').replace(/url: '[^']*'/, `url: '${that ? '/api' : ''}'`)); }
  const f = path.join(goc, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); r.end(b || ''); }); });
await new Promise(k => sv.listen(0, k)); const U = `http://localhost:${sv.address().port}/`;
let dat = 0, rot = 0; const ok = (t, c, x = '') => { c ? dat++ : rot++; console.log((c ? 'ĐẠT ' : 'RỚT ') + t + (c ? '' : ' → ' + x)); };
const br = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
const loiJs = [];
async function moCtx(w, h) { const c = await br.newContext({ viewport: { width: w, height: h }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' }); c.on('page', p => { p.setDefaultTimeout(6000); p.on('pageerror', e => loiJs.push(e.message)); p.on('console', m => m.type() === 'error' && loiJs.push(m.text())); }); return c; }
const chup = (p, t) => anh ? p.screenshot({ path: path.join(anh, t + '.png'), fullPage: true }) : null;
const tran = p => p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
async function ca(ten, w, h, f) { const c = await moCtx(w, h); try { await f(c); } catch (e) { ok(ten, false, e.message.split('\n').slice(0, 4).join(' | ')); } await c.close(); }
const vao = async (c, tk) => { const p = await c.newPage(); await p.goto(U + 'quan-ly/'); await p.fill('#tk', tk); await p.fill('#mk', 'demo'); await p.click('#fdn button'); await p.waitForSelector('.don'); return p; };

await Promise.all([
  ca('luồng chính 390', 390, 844, async c => {
    const a = await vao(c, 'chu'); const p = await c.newPage(); await p.goto(U); await p.waitForSelector('.dem'); await chup(p, 'khach-390');
    ok('khách 390 không tràn ngang', await tran(p) <= 0, await tran(p));
    await p.click('#gui'); await p.waitForFunction(() => document.querySelector('#e-ten').textContent); ok('gửi trống → báo lỗi tại ô tên', true);
    await p.fill('#ten', '<img src=x onerror=alert(1)> Thử'); await p.fill('#sdt', '0911 222 333'); await p.fill('#dia_chi', 'Số 9 phố Thử');
    await p.fill('#ngay_nhan', await p.getAttribute('#ngay_nhan', 'max')); await p.click('#gui'); await p.waitForFunction(() => document.querySelector('#e-chung').textContent); ok('chưa chọn nồi → báo', /ít nhất 1 nồi/.test(await p.textContent('#e-chung')));
    await p.click('[data-ma=L800] [data-d="1"]'); await p.click('[data-ma=L600] [data-d="1"]'); ok('tổng tiền 1.400.000đ', /1\.400\.000đ/.test(await p.textContent('#tom .tong')));
    await p.dblclick('#gui'); await p.waitForSelector('#xong:not([hidden])'); const ma = await p.textContent('#maDon'); await chup(p, 'khach-xong-390');
    await a.bringToFront(); await a.waitForFunction(m => document.querySelector('#bao').textContent.includes(m) || document.querySelector('#dsDon').textContent.includes(m), ma); ok('app tự hiện đơn mới, không tải lại', true);
    await a.fill('#lTim', 'thu'); await a.waitForTimeout(150); ok('bấm gửi đúp chỉ ra 1 đơn; tìm không dấu; mã HTML bị vô hiệu', await a.locator('.don').count() === 1 && await a.locator('.don img').count() === 0, await a.locator('.don').count());
    for (const n of ['Xác nhận đơn', 'Bắt đầu làm', 'Đã giao']) { await a.click(`.don .nut-chinh:has-text("${n}")`); await a.waitForFunction(x => ![...document.querySelectorAll('.don .nut-chinh')].some(b => b.textContent === x), n); }
    await a.click('.don .nut-chinh:has-text("Thu tiền")'); await a.click('[data-cach=chuyen_khoan]'); await a.waitForFunction(() => !document.querySelector('#hop').open);
    await a.click('[data-man=tien]'); await a.waitForSelector('#dsThu .dg'); const s = await a.textContent('#soTong'); ok('sổ hôm nay có 1.400.000đ chuyển khoản', /Thu chuyển khoản1\.400\.000đ/.test(s), s);
    await a.fill('#cTien', '1.500.000'); await a.click('#fchi button'); await a.waitForFunction(() => document.querySelectorAll('#dsChi .dg').length === 2); ok('chi gõ có dấu chấm: tiền ra 3.300.000đ', /Tiền ra3\.300\.000đ/.test(await a.textContent('#soTong')));
    await chup(a, 'app-tien-390'); ok('thu chi 390 không tràn', await tran(a) <= 0);
    await a.click('[data-man=tq]'); await a.waitForSelector('table'); await chup(a, 'app-tq-390'); ok('tổng quan 390 không tràn, bảng không bị cắt', await tran(a) <= 0 && await a.evaluate(() => { const b = document.querySelector('.bang'); return b.scrollWidth <= b.clientWidth; })); ok('cảnh báo nồi 600k', /Nồi 600k thiếu 20\.000đ/.test(await a.textContent('#tqNd')));
  }),
  ca('nhân viên 390', 390, 844, async c => {
    const a = await vao(c, 'nhanvien'); await chup(a, 'app-don-390'); ok('đơn hàng 390 không tràn', await tran(a) <= 0, await tran(a));
    ok('nhân viên chỉ có 2 tab, không có nút Thu tiền', await a.locator('#tabs button').count() === 2 && await a.locator('text=Thu tiền').count() === 0);
    await a.click('.don .mon'); await a.waitForSelector('#lichSu .dg'); ok('nhân viên bấm vào đơn thấy lịch sử có người và giờ', /\d\d:\d\d ngày/.test(await a.textContent('#lichSu')) && await tran(a) <= 0); await chup(a, 'app-phieu-390'); ok('phiếu cân không lộ lãi', !/Lãi|giá vốn/i.test(await a.textContent('#hop')));
    ok('gọi thẳng dữ liệu vẫn không có giá vốn', !/gia_von|lai_gop/.test(await a.evaluate(() => LauBoApi.goi('don-ds', {}).then(JSON.stringify)))); ok('gọi thẳng sổ tiền bị chặn', await a.evaluate(() => LauBoApi.goi('so-ngay', { ngay: '2027-01-01' }).then(() => false, () => true)));
  }),
  ca('máy tính 1440', 1440, 900, async c => {
    const p = await c.newPage(); await p.goto(U); await p.waitForSelector('.dem'); await p.click('[data-ma=L1000] [data-d="1"]'); await chup(p, 'khach-1440'); ok('khách 1440 không tràn', await tran(p) <= 0);
    const a = await vao(c, 'chu'); await chup(a, 'app-don-1440'); await a.click('[data-viec=nhap]'); await a.waitForSelector('#fdon'); await a.fill('#nTen', 'Khách Zalo'); await a.fill('#nSdt', '0912000000'); await a.selectOption('#nHt', 'lay'); await a.selectOption('#nKenh', 'Zalo'); await a.fill('#nNgay', '2020-01-01'); await a.fill('#sl-L600', '2'); await a.click('#fdon .nut-chinh'); await a.waitForFunction(() => document.querySelector('#eDon').textContent); ok('nhập tay ngày cũ bị chặn', true); await chup(a, 'app-nhap-1440');
    await a.fill('#nNgay', await a.evaluate(() => LauBoCore.congNgay(LauBoCore.gioVN(Date.now()).ngay, 2))); await a.click('#fdon .nut-chinh'); await a.waitForFunction(() => !document.querySelector('#hop').open); await a.waitForFunction(() => /Khách Zalo/.test(document.querySelector('#dsDon').textContent)); ok('nhập tay đơn Zalo tự lấy', true);
    await a.click('[data-man=tien]'); await a.waitForSelector('#dsChi .dg'); await chup(a, 'app-tien-1440'); await a.click('[data-man=td]'); await a.waitForSelector('[data-viec=suadl]'); await chup(a, 'app-td-1440');
  }),
  ca('chạy thật (giả lập)', 390, 844, async c => {
    const p = await c.newPage(); await p.goto(U + 'that/', { waitUntil: 'domcontentloaded' }); ok('thật: menu hiện ngay, không chờ máy chủ', await p.locator('.dem').count() === 3); ok('thật: hết dòng "Bản demo"', await p.locator('.demo').count() === 0);
    await p.click('[data-ma=L600] [data-d="1"]'); await p.fill('#ten', 'Khách Thật'); await p.fill('#sdt', '0955555555'); await p.fill('#dia_chi', 'Số 5 phố Thật'); await p.fill('#ngay_nhan', await p.getAttribute('#ngay_nhan', 'max')); await p.click('#gui'); await p.waitForSelector('#xong:not([hidden])'); const ma = await p.textContent('#maDon');
    const a = await c.newPage(); await a.goto(U + 'that/quan-ly/'); ok('thật: ô mật khẩu để trống, không gợi ý demo', await a.inputValue('#mk') === '' && !/demo/i.test(await a.textContent('#dn'))); await a.fill('#tk', 'chu'); await a.fill('#mk', 'demo'); await a.click('#fdn button'); await a.waitForFunction(() => document.querySelector('#edn').textContent); await a.fill('#mk', 'that123'); await a.click('#fdn button'); await a.waitForSelector('.don');
    ok('thật: đơn khách lên app', (await a.textContent('#dsDon')).includes(ma)); await a.fill('#lTim', ma); await a.click('.don .nut-chinh'); await a.waitForFunction(() => /Đã xác nhận/.test(document.querySelector('.don').textContent)); ok('thật: xác nhận đơn, máy chủ ghi đúng', dbThat.don.find(d => d.ma === ma).trang_thai === 'xac_nhan');
    await a.reload(); await a.waitForSelector('.don'); ok('thật: mở lại không phải đăng nhập', true); phienOk = false; await a.click('[data-man=tien]'); await a.waitForSelector('#dn:not([hidden])'); ok('thật: hết phiên → về đăng nhập, mật khẩu trống', await a.inputValue('#mk') === '');
  }),
  ca('gọi thêm 390', 390, 844, async c => {
    const a = await vao(c, 'chu'); await a.click('[data-man=td]'); await a.waitForSelector('[data-viec=suadl]'); await chup(a, 'app-td-390'); ok('thực đơn 390 không tràn', await tran(a) <= 0, await tran(a));
    await a.click('[data-viec=suagt][data-ma=""]'); await a.click('#fgt .nut-chinh'); await a.waitForFunction(() => document.querySelector('#eTd').textContent); ok('thêm món trống → báo lỗi', true); await a.fill('#gTen', 'Gân bò <b>'); await a.fill('#gLuong', '150'); await a.fill('#gBan', '70.000'); await a.fill('#gVon', '45.000'); await chup(a, 'app-them-mon-390'); await a.click('#fgt .nut-chinh'); await a.waitForFunction(() => !document.querySelector('#hop').open); ok('chủ thêm món gọi thêm, thấy lãi 25.000đ', /Gân bò <b>[^]*lãi 25\.000đ/.test(await a.textContent('#tdNd')));
    await a.click('[data-viec=suadl][data-ma=L600]'); await a.fill('#dl-0', '320'); await a.uncheck('.dl:has(#dl-1) input[type=checkbox]'); await chup(a, 'app-dinh-luong-390'); await a.click('#fdl .nut-chinh'); await a.waitForFunction(() => !document.querySelector('#hop').open);
    const p = await c.newPage(); await p.goto(U); await p.waitForSelector('.mon-them'); const l6 = await p.textContent('[data-ma=L600]'); ok('khách thấy định lượng vừa sửa, dòng bỏ duyệt chỉ còn tên', /Đuôi bò 320 g/.test(l6) && /Thịt bò các loại(?! \d)/.test(l6), l6); ok('khách thấy món mới, không thấy món ngừng bán', await p.locator('.mon-them').count() === 4 && !/Mì/.test(await p.textContent('#dsThem')));
    await p.click('[data-them="T-1"] [data-d="1"]'); await p.click('[data-them="T-1"] [data-d="1"]'); await p.click('[data-ma=L600] [data-d="1"]'); ok('tổng 600k + 2 phần 90k = 780.000đ', /780\.000đ/.test(await p.textContent('#tom .tong'))); await chup(p, 'khach-them-390'); ok('khách có gọi thêm 390 không tràn', await tran(p) <= 0, await tran(p));
    await p.fill('#ten', 'Khách Thêm'); await p.fill('#sdt', '0966666666'); await p.fill('#dia_chi', 'Số 7 phố Thử'); await p.fill('#ngay_nhan', await p.getAttribute('#ngay_nhan', 'max')); await p.click('#gui'); await p.waitForSelector('#xong:not([hidden])'); ok('đơn chốt 780.000đ', /780\.000đ/.test(await p.textContent('#xongNd')));
    await a.click('[data-man=don]'); await a.fill('#lTim', 'khach them'); await a.waitForFunction(() => document.querySelectorAll('.don').length === 1); ok('thẻ đơn ghi đồ gọi thêm', /2 × Đuôi bò 200 g/.test(await a.textContent('.don'))); await a.click('.don .nut-chinh'); await a.waitForFunction(() => /Đã xác nhận/.test(document.querySelector('.don').textContent));
    await a.click('.don .mon'); await a.waitForSelector('#fthem', { state: 'attached' }); const h = await a.textContent('#hop'); ok('phiếu cân cộng 2 phần = 400 g; tách tiền nồi, đồ thêm', /400 g/.test(h) && /Đồ gọi thêm180\.000đ/.test(h), h); await a.click('summary'); await a.fill('.gt[data-ma="T-2"]', '1'); await chup(a, 'app-chi-tiet-390'); await a.click('#fthem button'); await a.waitForFunction(() => /860\.000đ/.test(document.querySelector('.don').textContent)); ok('quán thêm 1 phần thịt → 860.000đ', true);
    await a.click('.don .mon'); await a.waitForSelector('#lichSu .dg'); ok('lịch sử ghi việc gọi thêm', /Gọi thêm: 2 × Đuôi bò 200 g, 1 × Thịt/.test(await a.textContent('#lichSu'))); await a.click('[data-viec=dong]'); await a.click('[data-viec=nhap]'); await a.waitForSelector('#fdon .gt'); ok('nhập đơn tay có mục gọi thêm', await a.locator('#fdon .gt').count() === 4);
  }),
  ca('nhỏ 320 + 768', 320, 640, async c => {
    const p = await c.newPage(); await p.goto(U); await p.waitForSelector('.dem'); ok('khách 320 không tràn', await tran(p) <= 0, await tran(p)); const a = await vao(c, 'chu'); ok('app 320 không tràn', await tran(a) <= 0, await tran(a)); await a.click('[data-man=td]'); await a.waitForSelector('[data-viec=suadl]'); ok('thực đơn 320 không tràn', await tran(a) <= 0, await tran(a)); await chup(a, 'app-td-320'); await a.click('[data-man=tien]'); await a.waitForSelector('#soTong b'); ok('thu chi 320 không tràn', await tran(a) <= 0, await tran(a)); await a.setViewportSize({ width: 768, height: 900 }); ok('thu chi 768 không tràn', await tran(a) <= 0);
  })
]);
ok('không có lỗi trong console', !loiJs.length, loiJs.join(' | ')); await br.close(); sv.close(); console.log(`\n${dat} đạt, ${rot} rớt`); process.exit(rot ? 1 : 0);
