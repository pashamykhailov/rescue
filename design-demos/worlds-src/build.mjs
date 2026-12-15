import fs from 'node:fs';
const rd = (f) => fs.readFileSync(f, 'utf8');
const tpl = rd('page.html');
for (const k of ['a','b','c']) {
  const html = tpl.replace('__TITLE__', k.toUpperCase()).replace('__KEY__', k)
    .replace('__A__', k==='a'?'on':'').replace('__B__', k==='b'?'on':'').replace('__C__', k==='c'?'on':'')
    .replace('__BEAR__', () => rd('bear.js')).replace('__LIB__', () => rd('lib.js')).replace('__THREATS__', () => rd('threats.js'))
    .replace('__WALLS__', () => rd('walls.js')).replace('__DIRS__', () => rd('directions.js'));
  fs.writeFileSync(`/home/user/rescue/design-demos/worlds-${k}.html`, html);
}
console.log('ok');
