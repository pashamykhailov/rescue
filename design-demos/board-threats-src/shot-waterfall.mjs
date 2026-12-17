import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: { width: 1240, height: 900 }, deviceScaleFactor: 1 })).newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('file://' + new URL('../board-threats-waterfall.html', import.meta.url).pathname);
await p.waitForTimeout(1500);
const ws = await p.$$('.world');
for (let i = 0; i < ws.length; i++) await ws[i].screenshot({ path: `/tmp/claude-0/s/972709076996/scratchpad/wf-${i}.png` });
await b.close();
