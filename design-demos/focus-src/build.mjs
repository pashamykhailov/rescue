// Собирает design-demos/focus.html из page.html и pos.json: node design-demos/focus-src/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const at = (p) => new URL(p, import.meta.url);
writeFileSync(at('../focus.html'), readFileSync(at('page.html'), 'utf8').replace('/*POS*/', () => JSON.stringify(JSON.parse(readFileSync(at('pos.json'))))));
