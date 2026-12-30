// Đĩa thịt gọi thêm, menu giống bản thật (giá vốn giả). Chạy: node test/dia-thit.mjs [thư mục ảnh]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), anh = process.argv[2];
const { chromium } = createRequire(path.resolve(goc, '../SHTD-Dashboard/package.json'))('playwright');
const DIA = [['T-1', 'Đĩa tổng hợp: đuôi + gân 100g, thịt 200g', 1, 'phần', 200000, 50000], ['T-2', 'Đĩa đuôi bò + gân', 300, 'g', 200000, 50000], ['T-3', 'Đĩa thịt bò các loại', 300, 'g', 200000, 50000], ['T-4', 'Đĩa tim bò', 300, 'g', 200000, 50000], ['T-5', 'Đĩa tủy bò', 300, 'g', 200000, 50000]];
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp' };
const sv = http.createServer((q, r) => {
  const f = path.join(goc, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); let b; try { b = fs.readFileSync(f); } catch { r.writeHead(404); return r.end(); }
  if (/config\.js$/.test(f)) b = String(b).replace(/url: '[^']*'/, "url: ''");
  if (/api\.js$/.test(f)) { const s = String(b); b = s.replace(/var gt = \[\[.*?\]\]\.map/, 'var gt = ' + JSON.stringify(DIA) + '.map').replace('dang_ban: i < 3', 'dang_ban: true').replace("i === 2 ? ['L800', 'L1000'] : ", ''); if (b === s) throw new Error('không thay được menu mẫu'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(b); });
await new Promise(k => sv.listen(0, k)); const U = `http://localhost:${sv.address().port}/`;
let rot = 0; const ok = (t, c, x = '') => { if (!c) rot++; console.log((c ? 'ĐẠT ' : 'RỚT ') + t + (c ? '' : ' → ' + x)); };
const br = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch()), loi = [];
for (const w of [360, 390, 1280]) {
  const c = await br.newContext({ viewport: { width: w, height: 800 }, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => loi.push(e.message));
  await p.goto(U); await p.waitForSelector('.mon-them', { state: 'attached' }); ok(w + ' chưa chọn nồi thì chưa hiện đĩa', !await p.isVisible('.goi-them'));
  await p.click('[data-ma=L600] > .dem [data-d="1"]'); const o = await p.innerText('[data-ma=L600] .goi-them');
  ok(w + ' giá ghi 1 lần, đủ 2 lựa chọn, 5 đĩa', (o.match(/200\.000đ/g) || []).length === 1 && /Đĩa có sẵn định lượng[\s\S]*đuôi \+ gân 100g, thịt 200g[\s\S]*Hoặc chọn riêng từng loại[\s\S]*Đĩa tủy bò/.test(o) && await p.locator('[data-ma=L600] .mon-them').count() === 5, o);
  await p.click('[data-them="L600|T-1"] [data-d="1"]'); await p.click('[data-them="L600|T-3"] [data-d="1"]'); await p.click('[data-them="L600|T-3"] [data-d="1"]');
  const t = await p.innerText('#tom'); ok(w + ' 600k + 1 đĩa tổng hợp + 2 đĩa thịt = 1.200.000đ', /1\.200\.000đ/.test(t) && /Thêm 1 × Đĩa tổng hợp\n/.test(t) && /Thêm 2 × Đĩa thịt bò các loại 300 g/.test(t), t);
  ok(w + ' thanh dưới ghi 3 đĩa thịt thêm', /1 nồi, 3 đĩa thịt thêm/.test(await p.textContent('#dinhNoi'))); ok(w + ' không tràn ngang', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (anh) await p.locator('[data-ma=L600]').screenshot({ path: path.join(anh, 'dia-' + w + '.png') });
  if (w === 390) {
    await p.fill('#ten', 'Khách Đĩa'); await p.fill('#sdt', '0900000099'); await p.fill('#dia_chi', 'Số 1 phố X'); await p.evaluate(() => { document.querySelector('#ngay_nhan').value = LauBoCore.congNgay(LauBoCore.gioVN(Date.now()).ngay, 1); }); await p.fill('#gio_nhan', '18:00').catch(() => p.selectOption('#gio_nhan', '18:00')); await p.click('#gui'); await p.waitForSelector('#xong:not([hidden])');
    ok('gửi đơn được, máy tính đúng 1.200.000đ', /1\.200\.000đ/.test(await p.textContent('#xongNd')));
    const ma = await p.textContent('#maDon'), kq = await p.evaluate(() => LauBoApi.goi('tra-don', { ma: document.querySelector('#maDon').textContent, sdt: '0900000099' })); ok('tra đơn thấy đĩa: ' + ma, /Đĩa tổng hợp/.test(JSON.stringify(kq)), JSON.stringify(kq)); console.log('    ', kq.mon.map(m => m.so_luong + ' × ' + m.ten).join(' | '));
  }
  await c.close();
}
ok('không lỗi js', !loi.length, loi.join()); await br.close(); sv.close(); process.exit(rot ? 1 : 0);
