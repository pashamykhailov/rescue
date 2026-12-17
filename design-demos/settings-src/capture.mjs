// Снимает игру для макета settings.html: node design-demos/settings-src/capture.mjs
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
const OUT = fileURLToPath(new URL('img/', import.meta.url));
const server = spawn('npx', [ 'vite', '--config', 'vite/config.dev.mjs', '--port', '5196', '--strictPort' ], { shell: true, stdio: 'pipe' });
await new Promise((r) => server.stdout.on('data', (d) => String(d).includes('5196') && r()));
let b;
try
{
    b = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: [ '--enable-gpu', '--use-angle=d3d11', '--ignore-gpu-blocklist' ] });
    for (const [ name, w, h, done ] of [ [ 'lava', 390, 844, 7 ], [ 'water', 390, 844, 2 ], [ 'small', 360, 640, 7 ] ])
    {
        const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'ru-RU' })).newPage();
        page.on('pageerror', (e) => console.log('ERR', e.message));
        await page.addInitScript((done) =>
        {
            const tips = [ ...[ 'start', 'mode', 'hero', 'talents', 'shop', 'social', 'level', 'paw' ].flatMap((i) => [ `tour:${i}`, `led:${i}` ]), ...[ 'wave', 'lava' ].map((k) => `hazard:${k}`) ];
            localStorage.setItem('minty.settings', JSON.stringify({ version: 1, tips, stats: false }));
            localStorage.setItem('minty.progress', JSON.stringify({ version: 1, completed: Object.fromEntries(Array.from({ length: done }, (_, i) => [ i + 1, { stars: 3 } ])) }));
        }, done);
        await page.goto('http://localhost:5196/');
        await page.waitForFunction(() => window.__game?.scene.isActive('Menu'), null, { timeout: 60000 });
        await page.waitForTimeout(2000);
        const shot = (f) => page.screenshot({ path: `${OUT}${f}.jpg`, type: 'jpeg', quality: 88 });
        await shot(`${name}-now`);
        const pos = await page.evaluate(() =>
        {
            const m = window.__game.scene.getScene('Menu');
            m.toggles.setVisible(false); m.about.setY(m.wallet.y);
            const cam = m.cameras.main, r = m.game.canvas.getBoundingClientRect(), z = window.__render.zoom(), s = m.scale.displayScale;
            return [ r.left + (m.about.x - cam.scrollX) * z / s.x, r.top + (m.about.y - cam.scrollY) * z / s.y ];
        });
        console.log(name, pos);
        await page.waitForTimeout(400);
        await shot(`${name}-new`);
        if (name === 'small') continue;
        const tex = await page.evaluate(() =>
        {
            const t = window.__game.textures, out = {};
            for (const k of [ 'ui-sound', 'ui-music', 'ui-vibrate', 'ui-effects', 'ui-slash', 'hero-detective-calm', 'hero-astronaut-calm' ]) { if (t.exists(k)) { const s = t.get(k).getSourceImage(); const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); out[k] = c.toDataURL(); } }
            return out;
        });
        for (const [ k, v ] of Object.entries(tex)) writeFileSync(`${OUT}${k}.png`, Buffer.from(v.split(',')[1], 'base64'));
        console.log(Object.keys(tex).join(' '));
        await page.evaluate(() => { const g = window.__game; g.scene.getScenes(true).forEach((x) => g.scene.stop(x.scene.key)); g.scene.start('Level', { levelId: 8 }); });
        await page.waitForFunction(() => window.__level?.debugInfo?.().state === 'playing' && !window.__level.intro && !window.__level.debugInfo().busy, null, { timeout: 30000 });
        await page.evaluate(() => window.__level.setPaused(true));
        await page.waitForTimeout(900);
        await shot('pause');
        console.log('pause', await page.evaluate(() =>
        {
            const m = window.__level, cam = m.cameras.main, r = m.game.canvas.getBoundingClientRect(), z = window.__render.zoom(), s = m.scale.displayScale, all = [];
            const walk = (l) => l.forEach((o) => { if (/^toggle-/.test(o.name)) { const w = o.getWorldTransformMatrix(); all.push([ o.name, (w.tx - cam.scrollX) * z / s.x + r.left, (w.ty - cam.scrollY) * z / s.y + r.top ]); } if (o.list) walk(o.list); });
            walk(m.children.list); return JSON.stringify(all);
        }));
    }
}
finally
{
    await b?.close();
    spawn('taskkill', [ '/pid', String(server.pid), '/T', '/F' ], { shell: true, stdio: 'ignore' });
}
