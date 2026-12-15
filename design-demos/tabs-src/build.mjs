// Сборка макета design-demos/tabs.html (Магазин, Таланты, Общение — 3 направления): node design-demos/tabs-src/build.mjs
import fs from 'node:fs';
import { build } from 'esbuild';
const here = (f) => new URL(f, import.meta.url);
const root = here('../../').pathname.replace(/^\/([A-Za-z]:)/, '$1');
const out = await build({
    entryPoints: [ root + 'design-demos/tabs-src/entry.ts' ], bundle: true, write: false, format: 'iife', charset: 'utf8', minify: true,
    plugins: [ { name: 'game-art', setup (b)
    {
        b.onResolve({ filter: /^phaser$/ }, () => ({ path: 'phaser', namespace: 'stub' }));
        b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export default {};' }));
        b.onLoad({ filter: /heroArt\.ts$/ }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8') + '\nexport { OUTFITS };', loader: 'ts' }));
        b.onLoad({ filter: /mapArt\.ts$/ }, (a) => ({ contents: fs.readFileSync(a.path, 'utf8') + '\nexport { drawItem };', loader: 'ts' }));
    } } ]
});
const rd = (f) => fs.readFileSync(here(f), 'utf8');
const ART = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const write = (page, screens, file) =>
{
    let html = rd(page);
    for (const [ k, v ] of Object.entries({ STYLE: rd('page.html').match(/<style>[\s\S]*?<\/style>/)[0], ART, LIB: rd('lib.js'), SCREENS: screens })) html = html.replace(`__${k}__`, () => v);
    fs.writeFileSync(here('../' + file), html);
    console.log(file, Math.round(html.length / 1024) + ' KB');
};
// Круг 1: три направления.
write('page.html', [ 'a', 'b', 'v' ].map((k) => rd(`screens-${k}.js`)).join('\n'), 'tabs.html');
// Итог: все выбранные вкладки на одной странице.
const [ , shop, , social ] = rd('screens-a.js').split(/^\/\/ ===== /m).map((s) => '// ===== ' + s);
const common = rd('screens-talents.js').split('// ----- Т1')[0];
write('page-final.html', [ common, shop, rd('screens-final.js'), social ].join('\n').replaceAll("phone('a',", "phone('pick',"), 'tabs-final.html');
// Круг 3: таланты с одним помощником.
write('page-talents.html', rd('screens-talents.js'), 'tabs-talents.html');
