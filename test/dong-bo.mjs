// Chép lõi sang gas/Core.js trước khi clasp push:  node test/dong-bo.mjs
import fs from 'node:fs'; const g = new URL('../', import.meta.url);
fs.copyFileSync(new URL('assets/js/core.js', g), new URL('gas/Core.js', g)); console.log('Đã chép core.js → gas/Core.js');
