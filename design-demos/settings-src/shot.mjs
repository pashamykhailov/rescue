// Кадры макета: node design-demos/settings-src/shot.mjs <папка>
import { chromium } from 'playwright-core';
const out = process.argv[2];
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
for (const w of [ 'lava', 'water', 'small' ]) { await p.goto(new URL('../settings.html', import.meta.url).href + '?w=' + w); await p.waitForTimeout(700); await p.locator('#row').screenshot({ path: `${out}/${w}.png` }); }
await p.locator('.pauses').screenshot({ path: `${out}/pause.png` });
await p.goto(new URL('../settings.html', import.meta.url).href);
await p.click('.b [data-go="1"]'); await p.click('.c [data-go="2"]'); await p.click('.a .x'); await p.waitForTimeout(600);
await p.locator('#row').screenshot({ path: `${out}/second.png` });
await b.close();
