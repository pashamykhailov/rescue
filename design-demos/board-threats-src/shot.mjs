import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: { width: 1100, height: 900 }, deviceScaleFactor: 1 })).newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('file://' + new URL('../board-threats.html', import.meta.url).pathname);
await p.waitForTimeout(1500);
for (const id of [ 'A', 'B', 'C' ]) { const el = await p.$('#' + id); await el.screenshot({ path: `/tmp/claude-0/s/972709076996/scratchpad/bt-${id}.png` }); }
await b.close();
