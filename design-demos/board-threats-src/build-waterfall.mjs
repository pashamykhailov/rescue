// Собирает design-demos/board-threats-waterfall.html (выбор пользователя по мирам): кадры 40% и 80% из img/ + page-waterfall.html.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const dir = new URL('./', import.meta.url);
const img = {};
for (const f of readdirSync(new URL('img/', dir)).filter((f) => /^vines-(40|80)\.jpg$/.test(f)))
    img[f.replace(/\.\w+$/, '')] = `data:image/jpeg;base64,${readFileSync(new URL(`img/${f}`, dir)).toString('base64')}`;
const html = readFileSync(new URL('page-waterfall.html', dir), 'utf8').replace('__IMG__', () => JSON.stringify(img));
writeFileSync(new URL('../board-threats-waterfall.html', dir), html);
console.log('ok', Math.round(html.length / 1024), 'KB');
