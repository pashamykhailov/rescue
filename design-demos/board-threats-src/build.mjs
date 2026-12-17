// Собирает design-demos/board-threats.html: вклеивает кадры игры из img/ в page.html.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('./', import.meta.url);
const img = {};
for (const f of readdirSync(new URL('img/', dir)).filter((f) => f.endsWith('.jpg')))
    img[f.replace(/\.\w+$/, '')] = `data:image/jpeg;base64,${readFileSync(new URL(`img/${f}`, dir)).toString('base64')}`;
const html = readFileSync(new URL('page.html', dir), 'utf8').replace('__IMG__', () => JSON.stringify(img));
writeFileSync(new URL('../board-threats.html', dir), html);
console.log('ok', Math.round(html.length / 1024), 'KB');
