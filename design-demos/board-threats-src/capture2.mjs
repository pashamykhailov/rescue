// Снимает настоящие кадры уровня в 6 мирах при угрозе ~68% для макета board-threats.html (дев-сервер на PORT).
import { chromium } from 'playwright-core';
import { writeFileSync } from 'node:fs';
const PORT = process.env.PORT || 5205;
const OUT = new URL('img/', import.meta.url);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium', args: [ '--use-angle=swiftshader', '--enable-unsafe-swiftshader' ] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
page.on('pageerror', (e) => console.log('ERR', e.message));
await page.addInitScript(() =>
{
    const tips = [ 'start', 'mode', 'hero', 'talents', 'shop', 'social', 'level', 'paw', 'helper', 'rainbow', 'leak', 'sticky', 'bully' ].map((id) => `tour:${id}`);
    localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips }));
});
await page.goto(`http://localhost:${PORT}/`);
await page.waitForFunction(() => window.__game?.scene.isActive('Menu'), null, { timeout: 90000 });
const start = async (id) =>
{
    await page.evaluate((id) => { const g = window.__game; window.__level = undefined; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: id }); }, id);
    await page.waitForFunction(() => window.__level?.debugInfo?.().state === 'playing' && !window.__level.debugInfo().busy, null, { timeout: 60000 });
    await page.waitForTimeout(2000);
    await page.mouse.click(195, 640);
    await page.waitForFunction(() => !window.__level.intro, null, { timeout: 60000 }).catch(() => console.log('intro still on'));
    await page.waitForTimeout(2500);
};
const geo = {};
await start(4);
for (const T of [ 0.4, 0.8 ]) for (const [ world, id ] of [ [ 'water', 3 ], [ 'lava', 8 ], [ 'sand', 13 ], [ 'snow', 18 ], [ 'vines', 23 ], [ 'air', 28 ] ])
{
    await start(id);
    await page.evaluate((T) => { window.__level.run.threat.value = T; }, T);
    await page.waitForTimeout(1800);
    await page.evaluate(() => window.__level.scene.pause());
    const g = await page.evaluate(() =>
    {
        const i = window.__level.debugInfo(); const l = window.__level.level;
        const a = i.cellToScreen({ col: 0, row: 0 }), b = i.cellToScreen({ col: 1, row: 1 });
        return { x0: a.x, y0: a.y, dx: b.x - a.x, dy: b.y - a.y, cols: l.cols, rows: l.rows };
    });
    geo[world] = g;
    console.log(world, JSON.stringify(g));
    await page.screenshot({ path: new URL(`${world}-${T * 100}.jpg`, OUT).pathname, type: 'jpeg', quality: 88 });
    await page.evaluate(() => window.__level.scene.resume());
}
writeFileSync(new URL('geo.json', import.meta.url), JSON.stringify(geo, null, 1));
await browser.close();
