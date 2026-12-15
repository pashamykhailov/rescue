// Сборка макета design-demos/survival-picks.html (выбранные сцены + звуки): node build-picks.mjs
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const scenes = [ 'water.js', 'lava.js', 'space.js', 'sand.js', 'jungle.js' ].map(rd).join('\n');
const html = rd('picks-page.html')
    .replace('__BEAR__', () => rd('bear.js'))
    .replace('__LIB__', () => rd('lib.js'))
    .replace('__SCENES__', () => scenes)
    .replace('__SOUND__', () => rd('sound.js'))
    .replace('__PICKS__', () => rd('picks.js'));
fs.writeFileSync(new URL('../survival-picks.html', import.meta.url), html);
console.log('ok');
