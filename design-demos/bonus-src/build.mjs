// Сборка макета design-demos/bonus-tiles.html: node design-demos/bonus-src/build.mjs
import fs from 'node:fs';
import { buildSync } from 'esbuild';
const here = (f) => new URL(f, import.meta.url);
const rd = (f) => fs.readFileSync(here(f), 'utf8');
const old = (f) => rd('../survival-src/' + f);
const root = here('../../').pathname.replace(/^\/([A-Za-z]:)/, '$1');
fs.writeFileSync(here('phaser-stub.js'), 'export default {};');
const tiles = buildSync({ entryPoints: [ root + 'design-demos/bonus-src/tiles-entry.ts' ], bundle: true, write: false, format: 'iife',
    alias: { phaser: root + 'design-demos/bonus-src/phaser-stub.js' }, charset: 'utf8' }).outputFiles[0].text;
fs.unlinkSync(here('phaser-stub.js'));
// Круг-утёнок прячется, пока мишка — подлодка; сцена бухты отдаётся наружу.
const water2 = old('water2.js')
    .replaceAll('duckRing(c, bx, ringY, s, puff,', 'window.HIDE_RING || duckRing(c, bx, ringY, s, puff,')
    .replace('window.HIDE_RING || duckRing (', 'duckRing (')
    .replace('if (t > 0.15)', 'if (t > 0.15 && !window.HIDE_RING)')
    .replace('for (let i = 0; i < 6; i++)\n        {\n            const u = (time * 1.4', 'for (let i = window.HIDE_RING ? 6 : 0; i < 6; i++)\n        {\n            const u = (time * 1.4')
    .replace('S.seaKit = {', 'window.LAGOON = lagoon;\n    S.seaKit = {');
const scenes = [ 'water.js' ].map(old).concat(water2, [ 'lava.js', 'space.js', 'sand.js', 'jungle.js' ].map(old)).join('\n');
const sound = old('sound.js').replace('window.SND = SND;', 'SND.kit = { noise, tone, now };\n    window.SND = SND;');
const parts = { BEAR: old('bear.js'), LIB: old('lib.js').replace(/(function say \([^)]*\)\s*\{)/, '$1 if (window.MUTE_SAY) return;'), SCENES: scenes, SOUND: sound, PICKS: old('picks.js'), TILES: tiles, HELPERS: rd('helpers.js'), BONUS: rd('bonus.js'), BOARD: rd('board.js'), PRANKS: rd('pranks.js') };
let html = rd('page.html');
for (const [ k, v ] of Object.entries(parts)) html = html.replace(`__${k}__`, () => v);
fs.writeFileSync(here('../bonus-tiles.html'), html);
console.log('ok', Math.round(html.length / 1024) + ' KB');
