// Сборка макета design-demos/survival.html из исходников этой папки (node build.mjs).
import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const scenes = [ 'water.js', 'water2.js', 'lava.js', 'space.js', 'sand.js', 'jungle.js' ].filter((f) => fs.existsSync(new URL(f, import.meta.url))).map(rd).join('\n');
const html = rd('page.html').replace('__BEAR__', () => rd('bear.js')).replace('__LIB__', () => rd('lib.js')).replace('__SCENES__', () => scenes);
fs.writeFileSync(new URL('../survival.html', import.meta.url), html);
console.log('ok');
