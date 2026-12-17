// Снимает видео настоящей игры для макета focus.html: сбор помощника в 6 мирах и зарядку лапки. node design-demos/focus-src/capture.mjs [мир…]
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright-core';
const OUT = new URL('img/', import.meta.url);
const POS = new URL('pos.json', import.meta.url);
const server = spawn('npx', [ 'vite', '--config', 'vite/config.dev.mjs', '--port', '5197', '--strictPort' ], { shell: true, stdio: 'pipe' });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('5197') && r()));
const only = process.argv.slice(2);
const pos = existsSync(POS) ? JSON.parse(readFileSync(POS)) : {};
try
{
    const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [ '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist' ] });
    const page = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ru-RU' })).newPage();
    page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.addInitScript(() =>
    {
        const tips = [ ...[ 'start', 'mode', 'hero', 'talents', 'shop', 'social', 'level', 'paw' ].map((i) => `tour:${i}`), 'helper', 'rainbow', 'leak', 'sticky', 'bully', ...[ 'wave', 'lava', 'sand', 'ice', 'fall', 'hole' ].map((k) => `hazard:${k}`) ];
        localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips, stats: false }));
    });
    await page.goto('http://localhost:5197/');
    await page.waitForFunction(() => window.__game?.scene.isActive('Menu'), null, { timeout: 60000 });
    for (const [ name, id ] of [ [ 'paw', 3 ], [ 'water', 3 ], [ 'lava', 8 ], [ 'sand', 13 ], [ 'snow', 18 ], [ 'vines', 23 ], [ 'air', 28 ] ])
    {
        if (only.length && !only.includes(name)) continue;
        await page.evaluate((id) => { const g = window.__game; window.__level = undefined; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: id }); }, id);
        await page.waitForFunction(() => window.__level?.debugInfo?.().state === 'playing' && !window.__level.intro && !window.__level.debugInfo().busy, null, { timeout: 30000 });
        await page.waitForTimeout(1200);
        const res = await page.evaluate(async (name) =>
        {
            const L = window.__level;
            const R = L.rescue;
            const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
            const cam = L.cameras.main;
            const r = L.game.canvas.getBoundingClientRect();
            const z = window.__render.zoom();
            const px = (x, y) => [ r.left + (x - cam.scrollX) * z / L.scale.displayScale.x, r.top + (y - cam.scrollY) * z / L.scale.displayScale.y ].map((v) => Math.round(v * 10) / 10);
            const url = (key) => { const s = L.textures.get(key).getSourceImage(); const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const g = c.getContext('2d'); g.drawImage(s, 0, 0);
                // Обрезать прозрачные края.
                const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
                for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
                const o = document.createElement('canvas'); o.width = x1 - x0 + 1; o.height = y1 - y0 + 1; o.getContext('2d').drawImage(c, -x0, -y0); return o.toDataURL('image/png'); };
            L.threat.value = 0.26;
            L.surprises.nextBonus = 1e9; L.surprises.nextPrank = 1e9;
            const out = { images: {} };
            let move = null;
            if (name === 'paw') { R.showPawReady = () => {}; L.debugSetCharge(0.8); await sleep(900); }
            else
            {
                // Помощник — на фишке, которую точно соберёт ход.
                const G = L.board.grid;
                for (let r1 = 4; r1 < 8 && !move; r1++) for (let c = 0; c < 6 && !move; c++)
                {
                    const a = { row: r1, col: c }, b2 = { row: r1, col: c + 1 };
                    if (!L.board.canSwap(a, b2)) continue;
                    for (const [ p, q ] of [ [ a, b2 ], [ b2, a ] ])
                    {
                        G.swap(a, b2);
                        const col = (x, y) => G.get({ row: x, col: y })?.color;
                        const me = col(q.row, q.col);
                        const run = (dr, dc) => { let n = 0; for (let i = 1; q.row + dr * i >= 0 && q.row + dr * i < 8 && q.col + dc * i >= 0 && q.col + dc * i < 7 && col(q.row + dr * i, q.col + dc * i) === me; i++) n++; return n; };
                        const hit = run(0, 1) + run(0, -1) >= 2 || run(1, 0) + run(-1, 0) >= 2;
                        G.swap(a, b2);
                        if (hit) { move = { a, b: b2, p }; break; }
                    }
                }
                if (!move) return null;
                const tile = G.get(move.p);
                R.bonus.place.holdSec = 6;
            }
            const rec = new MediaRecorder(L.game.canvas.captureStream(30), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 1600000 });
            const parts = [];
            rec.ondataavailable = (e) => parts.push(e.data);
            const started = new Promise((res2) => { rec.onstart = res2; });
            rec.start();
            await started;
            const t0 = performance.now();
            const at = () => (performance.now() - t0) / 1000;
            await sleep(300);
            if (name === 'paw')
            {
                out.full = 0;
                const full = R.superMeter.onFull;
                R.superMeter.onFull = () => { out.full = at(); full(); };
                const h = L.debugInfo().hint;
                L.debugSetCharge(0.95);
                await sleep(300);
                L.meter.add(L.meter.rule.capacity - L.meter.charge - 1);
                await L.handleSwap(h.a, h.b);
                L.debugSetCharge(1);
                await sleep(6000 - at() * 1000 + 1500);
                out.paw = px(R.superMeter.pawPos.x, R.superMeter.pawPos.y);
            }
            else
            {
                const tile = L.board.grid.get(move.p);
                const s = { id: tile.id, kind: 'helper', color: tile.color, left: 0 };
                L.surprises.bonus = s;
                L.surpriseTiles.sync();
                L.surpriseTiles.appear(s, false);
                out.appear = at();
                out.tile = px(L.view.cellX(move.p.col), L.view.cellY(move.p.row));
                await sleep(2100);
                const start = R.bonus.startHelper.bind(R.bonus);
                R.bonus.startHelper = () => { out.collect = at(); L.surprises.freezeLeft = 6.9; start(); };
                await L.handleSwap(move.a, move.b);
                await sleep(Math.max(0, (out.collect + 3) * 1000 - at() * 1000));
                out.images.helper = url('bonus-live');
                await sleep(5400);
                out.images.tile = url(`surprise-helper-${name}-${tile.color}`);
            }
            out.dur = at();
            rec.stop();
            await new Promise((res2) => { rec.onstop = res2; });
            const v = L.view.bounds;
            const p1 = px(v.x, v.y), p2 = px(v.x + v.width, v.y + v.height);
            out.board = [ ...p1, ...p2 ];
            out.hero = px(R.hero.feetX, R.hero.artY(-100));
            out.sticker = px(250, R.hudY + 190);
            out.threat = L.threat.value;
            out.images.paw = url(Object.keys(L.textures.list).find((k) => /super.*gold|gold.*super/i.test(k)) ?? '__DEFAULT');
            out.keys = Object.keys(L.textures.list).filter((k) => /super|paw/i.test(k));
            const blob = new Blob(parts, { type: 'video/webm' });
            out.video = await new Promise((r2) => { const f = new FileReader(); f.onload = () => r2(f.result.split(',')[1]); f.readAsDataURL(blob); });
            return out;
        }, name);
        if (!res) { console.log(name, 'нет хода — запусти ещё раз'); continue; }
        writeFileSync(new URL(`${name}.webm`, OUT), Buffer.from(res.video, 'base64'));
        for (const [ k, u ] of Object.entries(res.images)) writeFileSync(new URL(k === 'paw' ? 'paw.png' : `${name}-${k}.png`, OUT), Buffer.from(u.split(',')[1], 'base64'));
        delete res.video; delete res.images;
        if (name !== 'paw') delete res.keys;
        pos[name] = res;
        console.log(name, JSON.stringify(res));
    }
    writeFileSync(POS, JSON.stringify(pos, null, 1));
    await b.close();
}
finally { spawn('taskkill', [ '/pid', String(server.pid), '/T', '/F' ], { shell: true }).on('exit', () => process.exit()); }
