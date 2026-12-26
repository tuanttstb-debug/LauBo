// 30 luồng chạy song song thật (đúng mức trần của Google), mỗi lần chạm dữ liệu trễ ngẫu nhiên để các lượt xen kẽ nhau.
import { Worker, isMainThread, parentPort, workerData, receiveMessageOnPort } from 'node:worker_threads';
import { taoKho, taoMay, CAI } from './gia-lap.mjs';
if (!isMainThread) {
  const co = new Int32Array(workerData.sab), op = (...a) => { Atomics.store(co, 0, 0); workerData.port.postMessage(a); Atomics.wait(co, 0, 0); const r = receiveMessageOnPort(workerData.port).message; if (r.loi) throw new Error(r.loi); return r.v; };
  const m = taoMay(op, { ai: 'w' + workerData.i, khongKhoa: workerData.khongKhoa, ngu: ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms / 50) });
  parentPort.on('message', x => parentPort.postMessage({ r: m.goi(x.action, x.payload, x.token), log: m.log.splice(0) })); parentPort.postMessage('san-sang');
} else {
  const { default: test } = await import('node:test'), { default: assert } = await import('node:assert/strict');
  async function cum(khongKhoa) {
    const kho = taoKho(), chinh = taoMay(kho.op); chinh.chay(CAI); const mk = chinh.log.join('\n').match(/chu \/ (\w+)/)[1]; kho.prop.TELEGRAM_TOKEN = 't'; kho.prop.TELEGRAM_CHAT = 'c';
    const ws = [], cho = []; let xepKhoa = [], dangMo = 0, nghen = 0; // Google thật từ chối khi nhiều lượt cùng mở bảng tính
    const tra = (port, co, v, loi) => { port.postMessage({ v, loi }); Atomics.store(co, 0, 1); Atomics.notify(co, 0); };
    const cap = () => { while (!kho.giu && xepKhoa.length) { const k = xepKhoa.shift(); clearTimeout(k.t); kho.op('lock', k.ai); tra(k.port, k.co, true); } };
    for (let i = 0; i < 30; i++) { const { port1, port2 } = new MessageChannel(), sab = new SharedArrayBuffer(4), co = new Int32Array(sab), w = new Worker(new URL(import.meta.url), { workerData: { port: port2, sab, i, khongKhoa }, transferList: [port2] });
      port1.on('message', a => { const bt = /^(co|them|last|max|addRows|del|read|all|write|fmt)$/.test(a[0]); if (bt) dangMo++; if (bt && dangMo > 6) { nghen++; dangMo--; return setTimeout(() => tra(port1, co, null, 'Exception: Có quá nhiều lệnh gọi đồng thời: Bảng tính'), 1); } setTimeout(() => { if (bt) dangMo--; if (a[0] === 'lock') { const k = { ai: a[1], port: port1, co }; k.t = setTimeout(() => { xepKhoa = xepKhoa.filter(x => x !== k); tra(port1, co, false); }, a[2]); xepKhoa.push(k); return cap(); } let v, loi; try { v = kho.op(...a); } catch (e) { loi = e.message; } tra(port1, co, v, loi); if (a[0] === 'unlock') cap(); }, Math.random() * 2); });
      ws.push(w); await new Promise(ok => w.once('message', ok)); }
    const ranh = [...ws]; const chay = () => { while (ranh.length && cho.length) { const w = ranh.shift(), c = cho.shift(); w.once('message', x => { ranh.push(w); c.ok(x.r); chay(); }); w.postMessage(c.x); } };
    const mot = (action, payload, token) => new Promise(ok => { cho.push({ x: { action, payload, token }, ok }); chay(); });
    const goi = async (...a) => { for (let l = 0; ; l++) { const r = await mot(...a); if (r.ok || !r.thu_lai || l > 6) return r; await new Promise(k => setTimeout(k, 40 * 2 ** l * (0.5 + Math.random()))); } };
    return { kho, chinh, goi, nghen: () => nghen, token: chinh.goi('dang-nhap', { tk: 'chu', mk }).data.token, tat: () => Promise.all(ws.map(w => w.terminate())) };
  }
  const mai = new Date(Date.now() + 7 * 3600e3 + 864e5).toISOString().slice(0, 10), so = i => '09' + String(10000000 + i);
  const P = i => ({ req_id: 'dt' + i, ten: 'Khách ' + i, sdt: so(i), hinh_thuc: 'giao', dia_chi: 'Số ' + i + ' phố Thử', ngay_nhan: mai, gio_nhan: '18:00', mon: [{ ma_noi: 'L600', so_luong: 1 + i % 3 }] });
  const dong = k => k.bang.DonHang.v.slice(1).filter(r => r[0]);

  test('100 khách gửi cùng lúc (25 người bấm 2 lần), nhân viên đang xem và sửa: đủ 100 đơn, đúng người, sổ khớp nhật ký', { timeout: 110000 }, async () => {
    const m = await cum(false); try {
      const cu = []; for (let i = 200; i < 220; i++) cu.push(m.chinh.goi('dat-hang', P(i)).data.ma);
      m.kho.op('cxoa'); // bộ nhớ đệm trống lúc bắt đầu cao điểm
      const viec = []; for (let i = 0; i < 100; i++) { viec.push(['dat', i]); if (i % 4 === 0) viec.push(['dat', i]); } cu.forEach((ma, i) => { viec.push(['sua', ma]); if (i < 10) viec.push(['trung', ma]); }); for (let i = 0; i < 15; i++) viec.push(['xem']); viec.sort(() => Math.random() - 0.5);
      const kq = await Promise.all(viec.map(async ([v, x]) => ({ v, x, r: v === 'dat' ? await m.goi('dat-hang', P(x)) : v === 'xem' ? await m.goi('don-ds', {}, m.token) : await m.goi(v === 'sua' ? 'don-trang-thai' : 'don-ship', { ma: x, den: 'xac_nhan', phi_ship: 9000, phien_ban: 1 }, m.token) })));
      const d = dong(m.kho), theo = new Map(d.map(r => [r[0], r])); assert.equal(d.length, 120); assert.equal(theo.size, 120); assert.equal(new Set(d.map(r => r[5])).size, 120);
      for (const k of kq.filter(k => k.v === 'dat')) { assert.ok(k.r.ok, k.r.loi); const r = theo.get(k.r.data.ma); assert.equal(r[5], so(k.x)); assert.equal(r[4], 'Khách ' + k.x); assert.equal(k.r.data.tong, 600000 * (1 + k.x % 3)); }
      cu.forEach((ma, i) => { const h = kq.filter(k => k.x === ma), ok = h.filter(k => k.r.ok); assert.equal(ok.length, 1, 'cùng sửa 1 đơn thì đúng 1 người được'); h.filter(k => !k.r.ok).forEach(k => assert.equal(k.r.truong, 'phien_ban')); });
      assert.ok(kq.filter(k => k.v === 'xem').every(k => k.r.ok)); assert.deepEqual([...m.chinh.g.doiChieu_().loi], []); assert.equal(m.kho.bang.NhatKy.v.filter(r => r[3] === 'Tạo đơn').length, 120); assert.equal(m.kho.ghiKhongKhoa, 0); assert.ok(!m.kho.bang.NhatKyLoi || m.kho.bang.NhatKyLoi.v.length === 1);
      const tin = m.kho.tele.join('\n'); for (const r of d) assert.ok(tin.includes(r[0]), 'Telegram thiếu ' + r[0]); console.log('tin Telegram:', m.kho.tele.length, '; bị nghẽn bảng tính:', m.nghen());
    } finally { await m.tat(); } });
  test('đối chứng: bỏ khóa thì bộ test này phải bắt được hỏng dữ liệu', { timeout: 110000 }, async () => { const m = await cum(true); try { const r = await Promise.all(Array.from({ length: 60 }, (_, i) => m.goi('dat-hang', P(i)))); const d = dong(m.kho); assert.ok(d.length !== 60 || new Set(d.map(x => x[0])).size !== 60 || r.some(x => !x.ok) || m.chinh.g.doiChieu_().loi.length, 'test không phát hiện được gì'); } finally { await m.tat(); } });
}
