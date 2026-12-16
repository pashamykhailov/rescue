// Ещё два кадра для магазина: помощник-подлодка и одетый Лапкинс во вкладке «Персонаж».
// Запуск при работающем npm run dev: node design-demos/store-src/capture-more.mjs [адрес]
import { chromium } from 'playwright-core';

const OUT = 'design-demos/store-src/a';
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [ '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist' ] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() =>
{
    const ids = [ 'start', 'level', 'paw', 'super', 'mode', 'lost', 'hero', 'talents', 'shop', 'social' ];
    const tips = ids.flatMap((i) => [ `tour:${i}`, `led:${i}` ]).concat([ 'helper', 'rainbow', 'leak', 'sticky', 'bully' ]);
    localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips }));
    const completed = {};
    for (let i = 1; i <= 12; i++) completed[i] = { stars: 3 };
    localStorage.setItem('minty.progress', JSON.stringify({ version: 1, completed }));
    localStorage.setItem('minty.player', JSON.stringify({ version: 1, spent: 15, bonus: 0, talents: {}, wear: [ 'cowboy' ], worn: { hat: 'cowboy', suit: 'sailor', back: 'cape', hand: 'compass' }, house: [], goods: [], seal: 'mint', tiles: 'jelly', toys: [] }));
});
await p.goto(process.argv[2] ?? 'http://localhost:8080/');
const act = (k) => p.waitForFunction((k) => window.__game?.scene.isActive(k), k, { timeout: 40000 });
await act('Menu');
await p.waitForTimeout(2000);
await p.evaluate(() => { const m = window.__game.scene.getScene('Menu'); m.tabBar.emit?.('x'); });
const at = await p.evaluate(() =>
{
    const m = window.__game.scene.getScene('Menu');
    const find = (l) => { for (const o of l) { if (o.name === 'tab-hero') return o; const r = o.list && find(o.list); if (r) return r; } };
    const o = find(m.children.list), t = o.getWorldTransformMatrix(), c = m.cameras.main, r = window.__game.canvas.getBoundingClientRect();
    return { x: r.x + (t.tx - c.worldView.x) / c.worldView.width * r.width, y: r.y + (t.ty - c.worldView.y) / c.worldView.height * r.height };
});
await p.mouse.click(at.x, at.y);
await p.waitForTimeout(1800);
await p.screenshot({ path: `${OUT}/tab-hero.png` });
// Помощник — с мишкой в образе уровня, без своей одежды.
await p.evaluate(() => { const g = window.__game; window.__level = undefined; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: 1 }); });
await act('Level');
await p.waitForFunction(() => { const l = window.__level; return l?.debugInfo?.().state === 'playing' && !l.busy && !l.intro; }, null, { timeout: 20000 });
await p.evaluate(() => { const l = window.__level; l.threat.value = 0.5; l.debugSurprise('helper'); l.debugCollect(); });
for (const t of [ 1800, 800, 800 ])
{
    await p.waitForTimeout(t);
    await p.screenshot({ path: `${OUT}/helper-${t === 1800 ? 1 : (await p.evaluate(() => (window.__n = (window.__n ?? 1) + 1)))}.png` });
}
await b.close();
