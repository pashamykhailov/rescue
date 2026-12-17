// Собирает design-demos/attention.html: вклеивает настоящие кадры игры из img/ и координаты из pos.json в page.html.
// Порядок: node capture.mjs (дев-сервер на PORT) → python3 compose.py → node build.mjs
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const img = {};
for (const f of readdirSync(new URL('img/', dir)))
{
    img[f.replace(/\.\w+$/, '')] = `data:image/jpeg;base64,${readFileSync(new URL(`img/${f}`, dir)).toString('base64')}`;
}
writeFileSync(new URL('../attention-mix2.html', dir), readFileSync(new URL('page-mix2.html', dir), 'utf8')
    .replace('__IMG__', () => JSON.stringify(img))
    .replace('__POS__', () => readFileSync(new URL('pos.json', dir), 'utf8')));
