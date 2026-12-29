// Gói mỗi trang thành 1 file HTML tự chạy để gửi Zalo:  node test/dong-goi.mjs   → ban-gui/
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const goc = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), ra = path.join(goc, 'ban-gui'); fs.mkdirSync(ra, { recursive: true });
for (const [vao, ten] of [['index.html', 'LauBo_trang-khach.html'], ['quan-ly/index.html', 'LauBo_quan-ly.html']]) {
  const cho = path.dirname(path.join(goc, vao)), doc = f => fs.readFileSync(path.resolve(cho, f.split('?')[0]), 'utf8');
  let h = fs.readFileSync(path.join(goc, vao), 'utf8');
  h = h.replace(/<link rel="stylesheet" href="((?!https)[^"]+)">/g, (_, f) => `<style>${doc(f)}</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>${doc(f).replace(/<\/script/gi, '<\\/script')}</script>`)
    .replace(/<img src="[^"]+" srcset="([^ ]+) [^"]*" sizes="[^"]*"/g, (_, f) => `<img src="data:image/webp;base64,${fs.readFileSync(path.resolve(cho, f)).toString('base64')}"`)
    .replace(/(['"])(assets\/img\/[\w-]+\.(jpg|webp))\1/g, (_, n, f, d) => `${n}data:image/${d === 'jpg' ? 'jpeg' : d};base64,${fs.readFileSync(path.join(goc, f)).toString('base64')}${n}`)
    .replace(/url: '[^']*'/, "url: ''") // bản gửi Zalo luôn là demo
    .replace(/<a [^>]*href="quan-ly[^>]*#nhap"[^>]*>[^<]*<\/a>/g, '')
    .replace(/ <a href="[^"]*index\.html">[^<]*<\/a>/g, '');
  const sot = h.match(/(?:src|href)="(?!https:|data:|tel:|#|' \+)[^"]*"/g); if (sot) throw new Error(ten + ' còn gọi file ngoài: ' + sot);
  fs.writeFileSync(path.join(ra, ten), h); console.log(ten, Math.round(h.length / 1024) + ' KB');
}
