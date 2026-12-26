// Google giả lập cho mã trong gas/. taoKho: dữ liệu + khóa. taoMay: 1 lượt chạy Apps Script, mọi chạm dữ liệu đi qua op().
// Giống Google thật: lệnh ghi nằm trong vùng đệm tới khi flush/đọc; ô đệm tối đa 100KB; khóa chỉ 1 người giữ.
import vm from 'node:vm'; import fs from 'node:fs'; import crypto from 'node:crypto';
const doc = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), TEP = ['Core', 'HeThong', 'DangNhap', 'Telegram', 'ApiKhach', 'ApiNoiBo', 'CaiDat', 'Code'];
export const CAI = "var SO_LIEU={noi:[['L600','Nồi 600k',600000,420000,true,'duoi, thit',false],['L800','Nồi 800k',800000,'',true,'duoi',false]],dinh_luong:[['L600','Đuôi',1,'g',false]]};caiDat();";
export function taoKho() {
  const bang = {}, prop = {}, cache = {}, tele = [], K = { bang, prop, cache, tele, giu: null, ghiKhongKhoa: 0 };
  const cuoi = v => { let n = v.length; while (n && !(v[n - 1] || []).some(x => x !== '' && x != null)) n--; return n; };
  const cGet = k => cache[k] && cache[k].h > Date.now() ? cache[k].v : null, cPut = (k, v, g) => { if (String(v).length > 100000) throw new Error('Argument too large'); cache[k] = { v: String(v), h: Date.now() + g * 1000 }; };
  const ops = { co: t => !!bang[t], them: t => { if (bang[t]) throw new Error('Sheet đã có ' + t); bang[t] = { v: [], f: [], max: 1000 }; }, last: t => cuoi(bang[t].v), max: t => bang[t].max, addRows: (t, n) => { bang[t].max += n; }, del: (t, a, n) => { bang[t].v.splice(a - 1, n); },
    read: (t, r, c, n, m) => Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => bang[t].v[r - 1 + i]?.[c - 1 + j] ?? '')), all: t => bang[t].v.slice(0, cuoi(bang[t].v)).map(r => [...r]),
    write: (t, r, c, x, ai) => { if (r + x.length - 1 > bang[t].max) throw new Error('Ngoài phạm vi sheet'); if (r > 1 && /DonHang|ThuChi|NhatKy/.test(t) && K.giu !== ai) K.ghiKhongKhoa++; x.forEach((d, i) => { const h = bang[t].v[r - 1 + i] ||= []; d.forEach((y, j) => { h[c - 1 + j] = y; }); }); }, fmt: (t, r, x) => { x.forEach((d, i) => { bang[t].f[r - 1 + i] = d; }); },
    cget: cGet, cput: cPut, cgetall: ks => Object.fromEntries(ks.map(k => [k, cGet(k)]).filter(x => x[1] != null)), cputall: (o, g) => { for (const k in o) cPut(k, o[k], g); }, cxoa: () => { for (const k in cache) delete cache[k]; }, cdel: ks => { ks.forEach(k => delete cache[k]); }, pget: k => prop[k] ?? null, pset: (k, v) => { prop[k] = v; }, tele: x => { if (prop.HONG) throw new Error('x'); tele.push(x); },
    lock: ai => { if (K.giu) return false; K.giu = ai; return true; }, unlock: ai => { if (K.giu === ai) K.giu = null; } };
  K.op = (ten, ...a) => ops[ten](...a); return K;
}
export function taoMay(op, { sap = () => {}, ai = 'may1', khongKhoa = false, ngu = () => {} } = {}) {
  const log = [], M = { log }; let dem = [];
  const xa = () => { const d = dem; dem = []; for (const x of d) op(...x); }, doc1 = (...a) => { xa(); return op(...a); }, ghi = (...a) => { sap(...a); dem.push(a); };
  const S = t => ({ getName: () => t, getDataRange: () => ({ getValues: () => doc1('all', t) }), setFrozenRows() {}, getLastRow: () => doc1('last', t), getMaxRows: () => doc1('max', t), insertRowsAfter: (a, n) => { xa(); op('addRows', t, n); }, deleteRows: (a, n) => { xa(); op('del', t, a, n); }, protect: () => ({ setDescription() { return this; }, setWarningOnly() {} }),
    getRange: (r, c, n, m) => { const o = { getValues: () => { if (n < 1) throw new Error('Số dòng phải lớn hơn 0'); return doc1('read', t, r, c, n, m); }, setFontWeight: () => o, setNumberFormats: x => { ghi('fmt', t, r, x); return o; }, setValues: x => { if (x.length !== n || x.some(d => d.length !== m)) throw new Error('Sai kích thước vùng ghi'); ghi('write', t, r, c, JSON.parse(JSON.stringify(x)), ai); return o; } }; return o; } });
  const by = b => [...b].map(x => x > 127 ? x - 256 : x), z = n => String(n).padStart(2, '0');
  const g = { console: { error: x => log.push(String(x)), warn: x => log.push(String(x)) }, SpreadsheetApp: { flush: xa, getActiveSpreadsheet: () => ({ getSheetByName: t => op('co', t) ? S(t) : null, insertSheet: t => { op('them', t); return S(t); } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => op('pget', k), setProperty: (k, x) => op('pset', k, x) }) }, CacheService: { getScriptCache: () => ({ get: k => op('cget', k), put: (k, x, s) => op('cput', k, x, s || 600), remove: k => op('cdel', [k]), getAll: ks => op('cgetall', [...ks]), putAll: (o, s) => op('cputall', { ...o }, s || 600), removeAll: ks => op('cdel', [...ks]) }) },
    LockService: { getScriptLock: () => ({ tryLock: ms => khongKhoa || op('lock', ai, ms), releaseLock: () => { if (!khongKhoa) op('unlock', ai); } }) }, Logger: { log: x => log.push(x) }, ContentService: { MimeType: { JSON: 1 }, createTextOutput: t => ({ t, setMimeType() { return this; } }) },
    UrlFetchApp: { fetch: (u, o) => { op('tele', o.payload.text); return { getResponseCode: () => 200 }; } },
    Utilities: { sleep: ngu, formatDate: (d, tz, f) => { const x = new Date(+d + 7 * 3600e3), m = { yyyy: x.getUTCFullYear(), MM: z(x.getUTCMonth() + 1), dd: z(x.getUTCDate()), HH: z(x.getUTCHours()), mm: z(x.getUTCMinutes()), ss: z(x.getUTCSeconds()) }; return f.replace(/yyyy|MM|dd|HH|mm|ss/g, k => m[k]); }, Charset: { UTF_8: 1 }, getUuid: () => crypto.randomUUID(), computeHmacSha256Signature: (s, k) => by(crypto.createHmac('sha256', k).update(s).digest()), base64EncodeWebSafe: s => Buffer.from(s).toString('base64').replace(/\+/g, '-').replace(/\//g, '_'), base64DecodeWebSafe: s => by(Buffer.from(s, 'base64url')), newBlob: b => ({ getDataAsString: () => Buffer.from(b.map(x => x & 255)).toString() }) } };
  vm.createContext(g); for (const f of TEP) vm.runInContext(doc('gas/' + f + '.js'), g, { filename: f });
  M.g = g; M.chay = x => { vm.runInContext(x, g); xa(); };
  M.goi = (action, payload, token) => { const r = JSON.parse(g.doPost({ postData: { contents: JSON.stringify({ action, payload, token }) } }).t); xa(); return r; };
  M.het = () => op('cxoa'); return M;
}
