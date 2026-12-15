// Собирает design-demos/difficulty.html: вклеивает снимок карты (map.jpg) в page.html.
import { readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('.', import.meta.url);
const map = readFileSync(new URL('map.jpg', dir)).toString('base64');
writeFileSync(new URL('../difficulty.html', dir), readFileSync(new URL('page.html', dir), 'utf8').replace('__MAP__', `data:image/jpeg;base64,${map}`));
