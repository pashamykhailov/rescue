// Кадры макета: node design-demos/focus-src/shot.mjs <папка> <сцена> <секунды…>
import { chromium } from 'playwright-core';
const [ out, scene, ...ts ] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [ '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist' ] });
const p = await b.newPage({ viewport: { width: 1480, height: 1010 } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text()));
await p.goto(new URL('../focus.html', import.meta.url).href + '?s=' + scene);
for (const t of ts) { await p.waitForFunction((t) => window.__mock.t >= t && window.__mock.t < t + 0.4, +t, { timeout: 40000, polling: 'raf' }); await p.locator('#phones').screenshot({ path: `${out}/${scene}-${t}.jpg`, type: 'jpeg', quality: 80 }); }
if (scene === 'paw') { await p.locator('#stick').screenshot({ path: `${out}/stick.jpg`, type: 'jpeg', quality: 85 }); await p.screenshot({ path: `${out}/full.jpg`, fullPage: true, type: 'jpeg', quality: 70 }); }
await b.close();
