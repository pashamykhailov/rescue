// Сборка макета design-demos/results.html (экраны победы/проигрыша и плашка «Собирай»): node build-results.mjs
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const b64 = (f) => fs.readFileSync(new URL(f, import.meta.url)).toString('base64');
const info = JSON.parse(rd('results-assets/info.json'));
const tagColor = JSON.parse(rd('results-assets/tag-colors.json'));
const assets = { info, tagColor, game: {}, orig: {}, tile: {} };
for (const id of Object.keys(info))
{
    assets.game[id] = 'data:image/jpeg;base64,' + b64(`results-assets/game-${id}.jpg`);
    assets.orig[id] = 'data:image/jpeg;base64,' + b64(`results-assets/orig-${id}.jpg`);
    assets.tile[id] = 'data:image/png;base64,' + b64(`results-assets/tile-${id}.png`);
}
const scenes = [ 'water.js', 'water2.js', 'lava.js', 'space.js', 'sand.js', 'jungle.js' ].map(rd).join('\n');
const html = rd('results-page.html')
    .replace('__BEAR__', () => rd('bear.js'))
    .replace('__LIB__', () => rd('lib.js'))
    .replace('__SCENES__', () => scenes)
    .replace('__RESSCENES__', () => rd('results-scenes.js'))
    .replace('__ASSETS__', () => JSON.stringify(assets))
    .replace('__RES__', () => rd('results.js'));
fs.writeFileSync(new URL('../results.html', import.meta.url), html);
console.log('ok', Math.round(html.length / 1024), 'KB');
