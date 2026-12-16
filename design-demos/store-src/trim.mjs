// Обрезает прозрачные поля у мишек (a/bear-*.png).
import fs from 'node:fs'; import { chromium } from 'playwright-core';
const D = 'design-demos/store-src/a/'; const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' }); const p = await b.newPage();
for (const f of fs.readdirSync(D).filter((f) => f.startsWith('bear-')))
{
    const r = await p.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let a = 1e9, t = 1e9, r = 0, m = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 8) { const q = (k - 3) / 4, X = q % c.width, Y = (q / c.width) | 0; a = Math.min(a, X); r = Math.max(r, X); t = Math.min(t, Y); m = Math.max(m, Y); } const o = document.createElement('canvas'); o.width = r - a + 1; o.height = m - t + 1; o.getContext('2d').drawImage(c, -a, -t); return o.toDataURL().split(',')[1]; }, 'data:image/png;base64,' + fs.readFileSync(D + f).toString('base64'));
    fs.writeFileSync(D + f, Buffer.from(r, 'base64'));
}
await b.close();
