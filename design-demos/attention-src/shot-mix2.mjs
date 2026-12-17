import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
const p = await (await b.newContext({ viewport: { width: 1760, height: 1300 }, deviceScaleFactor: 1 })).newPage();
for (const m of ['paw','bonus','prank','leak','helper','all'])
{
  await p.goto('file://' + new URL('../attention-mix2.html', import.meta.url).pathname + '?m=' + m);
  await p.waitForTimeout(+(process.env.T || 1200));
  await p.screenshot({ path: `/tmp/claude-0/s/972709076996/scratchpad/mx2-${m}.png`, fullPage: false, clip: { x: 0, y: 230, width: 1760, height: 1070 } });
}
await b.close();
