// Снимает настоящие кадры игры для макета attention.html (дев-сервер должен работать на PORT).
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
const pos = {};
const start = async (id) =>
{
    await page.evaluate((id) => { const g = window.__game; window.__level = undefined; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: id }); }, id);
    await page.waitForFunction(() => window.__level?.debugInfo?.().state === 'playing' && !window.__level.debugInfo().busy, null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    await page.mouse.click(195, 640);
    await page.waitForTimeout(2500);
};
const objPos = (name) => page.evaluate((name) =>
{
    const s = window.__game.scene.getScene('Level'); const all = [];
    const walk = (l) => l.forEach((o) => { all.push(o); if (o.list) walk(o.list); }); walk(s.children.list);
    const o = all.find((x) => x.name === name); if (!o) return null;
    const m = o.getWorldTransformMatrix(); const cam = s.cameras.main; const sc = s.scale.displayScale; const r = s.game.canvas.getBoundingClientRect(); const z = window.__render.zoom();
    return { x: r.left + (m.tx - cam.scrollX) * z / sc.x, y: r.top + (m.ty - cam.scrollY) * z / sc.y };
}, name);
const shot = (n) => { console.log('shot', n); return page.screenshot({ path: new URL(`${n}.jpg`, OUT).pathname, type: 'jpeg', quality: 86 }); };
const pause = (on) => page.evaluate((on) => { const l = window.__level; l.scene.pause(); }, on);
const resume = () => page.evaluate(() => window.__level.scene.resume());

// 1. Вода, обычный ход + полная лапка (первый запуск уровня долгий — сначала разогрев)
await start(4);
await start(3);
await page.waitForFunction(() => !window.__level.intro, null, { timeout: 60000 }).catch(() => console.log('intro still on'));
await page.waitForTimeout(3000);
await page.evaluate(() => window.__level.debugSetCharge(0.3));
await page.waitForTimeout(500);
await pause(); await shot('water'); await resume();
pos.super = await objPos('btn-super');
await page.evaluate(() => window.__level.debugSetCharge(1));
await page.waitForTimeout(1400);
await pause(); await shot('water-paw'); await resume();
// бонус на поле
const at = await page.evaluate(() => { const p = window.__level.debugSurprise('helper'); return window.__level.debugInfo().cellToScreen(p); });
pos.bonus = at;
await page.waitForTimeout(900);
await pause(); await shot('water-bonus'); await resume();
await page.evaluate(() => window.__level.debugCollect());
await page.waitForTimeout(900);
await pause(); await shot('water-helper'); await resume();
await page.waitForTimeout(1500);
await pause(); await shot('water-helper2'); await resume();

// 2. Лава: пёсик
await start(8);
await pause(); await shot('lava'); await resume();
const atL = await page.evaluate(() => { const p = window.__level.debugSurprise('helper'); return window.__level.debugInfo().cellToScreen(p); });
pos.bonusLava = atL;
await page.waitForTimeout(900);
await pause(); await shot('lava-bonus'); await resume();
await page.evaluate(() => window.__level.debugCollect());
await page.waitForTimeout(1400);
await pause(); await shot('lava-helper'); await resume();

// 3. Мороз: липучка
await start(18);
await pause(); await shot('snow'); await resume();
const atS = await page.evaluate(() => { const p = window.__level.debugSurprise('sticky'); return window.__level.debugInfo().cellToScreen(p); });
pos.sticky = atS;
await page.waitForTimeout(900);
await pause(); await shot('snow-sticky'); await resume();

// 4. Пустыня: протечка
await start(13);
await pause(); await shot('sand'); await resume();
const atK = await page.evaluate(() => { const p = window.__level.debugSurprise('leak'); return window.__level.debugInfo().cellToScreen(p); });
pos.leak = atK;
await page.waitForTimeout(900);
await pause(); await shot('sand-leak'); await resume();
pos.pause = await objPos('btn-pause');
writeFileSync(new URL('pos.json', import.meta.url), JSON.stringify(pos, null, 1));
console.log(JSON.stringify(pos));
await browser.close();
