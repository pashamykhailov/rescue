// Сборка макета design-demos/tabbar.html (нижнее меню, 3 направления): node build.mjs
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const b64 = (f) => fs.readFileSync(new URL(f, import.meta.url)).toString('base64');
const assets = { mapSpace: 'data:image/png;base64,' + b64('map-space.png') };
const html = rd('page.html')
    .replace('__ASSETS__', () => JSON.stringify(assets))
    .replace('__BEAR__', () => rd('../survival-src/bear.js'))
    .replace('__TABBAR__', () => rd('tabbar.js'));
fs.writeFileSync(new URL('../tabbar.html', import.meta.url), html);
console.log('ok', Math.round(html.length / 1024), 'KB');
