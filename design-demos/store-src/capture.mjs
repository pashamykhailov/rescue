// Материал для картинок магазина: настоящие кадры и ролики игры + мишка на прозрачном фоне.
// Запуск из корня проекта: node design-demos/store-src/capture.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { createServer } from 'vite';

const OUT = 'design-demos/store-src/a';
const s = await createServer({ configFile: 'vite/config.dev.mjs', server: { port: 5298, strictPort: true } });
await s.listen();
const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [ '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required' ] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() =>
{
    if (localStorage.getItem('minty.settings')) return;
    const ids = [ 'start', 'level', 'paw', 'super', 'mode', 'lost', 'hero', 'talents', 'shop', 'social' ];
    const tips = ids.flatMap((i) => [ `tour:${i}`, `led:${i}` ]).concat([ 'helper', 'rainbow', 'leak', 'sticky', 'bully' ]);
    localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips }));
    const completed = {};
    for (let i = 1; i <= 12; i++) completed[i] = { bestTimeLeftSec: 30, stars: 3 };
    localStorage.setItem('minty.progress', JSON.stringify({ version: 1, completed }));
});
await p.goto('http://localhost:5298/');
const act = (k) => p.waitForFunction((k) => window.__game?.scene.isActive(k), k, { timeout: 40000 });
const shot = (n) => p.screenshot({ path: `${OUT}/${n}.png` });
await act('Menu');
await p.waitForTimeout(2500);
await shot('map');

const level = async (id, t) =>
{
    await p.evaluate((id) => { const g = window.__game; window.__level = undefined; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: id }); }, id);
    await act('Level');
    await p.waitForFunction(() => { const l = window.__level; return l?.debugInfo?.().state === 'playing' && !l.busy && !l.intro; }, null, { timeout: 20000 });
    await p.evaluate((t) => { window.__level.threat.value = t; }, t);
    await p.waitForTimeout(1500);
};
/** Настоящий ход, который собирает нужный цвет. */
const move = () => p.evaluate(async () =>
{
    const { findCollectMove } = await import('/src/core/moves.ts');
    const l = window.__level;
    const m = findCollectMove(l.board.grid, l.targetColor);
    if (m) void l.handleSwap(m.a ?? m[0] ?? m.from, m.b ?? m[1] ?? m.to);
    return m !== null;
});
const rec = () => p.evaluate(() =>
{
    const r = new MediaRecorder(window.__game.canvas.captureStream(60), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 12e6 });
    window.__chunks = []; r.ondataavailable = (e) => window.__chunks.push(e.data); window.__rec = r; r.start();
});
const stop = async (name) =>
{
    const data = await p.evaluate(() => new Promise((ok) => { window.__rec.onstop = () => { const f = new FileReader(); f.onload = () => ok(f.result.split(',')[1]); f.readAsDataURL(new Blob(window.__chunks)); }; window.__rec.stop(); }));
    writeFileSync(`${OUT}/${name}.webm`, Buffer.from(data, 'base64'));
};

for (const [ name, id ] of [ [ 'water', 1 ], [ 'lava', 6 ], [ 'sand', 11 ], [ 'snow', 16 ], [ 'vines', 21 ], [ 'air', 26 ] ])
{
    await level(id, 0.45);
    await shot(`${name}-calm`);
    await p.evaluate(() => { window.__level.threat.value = 0.82; });
    await p.waitForTimeout(1600);
    await shot(`${name}-panic`);
    await rec();
    await p.waitForTimeout(500);
    let ok = await move();
    await p.waitForTimeout(500);
    await shot(`${name}-act`);
    for (let i = 0; i < 2; i++)
    {
        await p.waitForFunction(() => !window.__level.busy, null, { timeout: 15000 });
        await p.waitForTimeout(350);
        ok = await move() && ok;
        await p.waitForTimeout(900);
    }
    await stop(name);
    await p.evaluate(() => window.__level.finish('won'));
    await act('Result');
    await p.waitForTimeout(2600);
    await shot(`${name}-won`);
    console.log(name, ok);
}

// Мишка на прозрачном фоне.
const bears = await p.evaluate(async () =>
{
    const { drawHeroFigure } = await import('/src/game/assets/heroArt.ts');
    const out = {};
    for (const [ o, st ] of [ [ 'diver', 'panic' ], [ 'diver', 'saved' ], [ 'diver', 'calm' ], [ 'firefighter', 'panic' ], [ 'firefighter', 'saved' ], [ 'skier', 'calm' ], [ 'explorer', 'panic' ], [ 'ranger', 'saved' ], [ 'cadet', 'panic' ], [ 'pirate', 'saved' ], [ 'wizard', 'saved' ], [ 'ninja', 'calm' ], [ 'robot', 'calm' ], [ 'superhero', 'saved' ] ])
    {
        const c = document.createElement('canvas'); c.width = 1400; c.height = 1600;
        const x = c.getContext('2d'); x.translate(700, 1450);
        const probe = 3; x.scale(probe, probe);
        drawHeroFigure(x, o, st);
        out[`${o}-${st}`] = c.toDataURL().split(',')[1];
    }
    return out;
});
for (const [ n, d ] of Object.entries(bears)) writeFileSync(`${OUT}/bear-${n}.png`, Buffer.from(d, 'base64'));
await b.close();
await s.close();
process.exit(0);
