// Готовые картинки для Google Play (вариант Б): 6 экранов 1080×1920, баннер 1024×500, иконка 512.
// Запуск из корня проекта: node design-demos/store-src/render.mjs → design-demos/store/
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const OUT = 'design-demos/store';
const A = pathToFileURL('design-demos/store-src/a/').href;
const phone = (img, left, top, turn) => `<div class="phone" style="left:${left}px;top:${top}px;transform:rotate(${turn}deg)"><div class="crop"><img src="${A}${img}.png"></div></div>`;
const bear = (id, w, left, top, turn = 0) => `<img class="bear" style="width:${w}px;left:${left}px;top:${top}px;transform:rotate(${turn}deg)" src="${A}bear-${id}.png">`;

const SHOTS = [
    [ 'Он вечно|в беде!', phone('water-panic', 112, 150, 5) + bear('diver-panic', 228, -22, 392, -6) ],
    [ 'Три в ряд —|и спасён!', phone('lava-act', 22, 150, -5) + bear('firefighter-saved', 226, 156, 398, 5) ],
    [ '6 миров.|30 нарядов!', bear('wizard-saved', 150, 8, 152) + bear('robot-calm', 142, 192, 172) + bear('pirate-saved', 146, 12, 338) + bear('ninja-calm', 146, 196, 348) + bear('superhero-saved', 150, 104, 470) ],
    [ 'Подмога|уже плывёт!', phone('helper-1', 112, 150, 5) + bear('diver-saved', 214, -18, 404, -6) ],
    [ 'Наряди|Лапкинса!', phone('tab-hero', 22, 150, -5) + bear('ranger-saved', 210, 166, 412, 5) ],
    [ 'Спокойно|или смело?', phone('map', 112, 150, 5) + bear('superhero-saved', 190, -20, 196, -6) ]
];
/** Дорожка: одна линия через все картинки (ширина полотна 2160). */
const road = (dy) => `M-40 ${560 + dy}C120 ${640 + dy} 250 ${420 + dy} 360 ${400 + dy}S560 ${600 + dy} 720 ${560 + dy} 920 ${300 + dy} 1080 ${330 + dy} 1290 ${590 + dy} 1440 ${560 + dy} 1640 ${330 + dy} 1800 ${370 + dy} 2010 ${590 + dy} 2200 ${540 + dy}`;

const css = `*{box-sizing:border-box;margin:0}body{width:2160px}
.p{position:absolute;top:0;width:360px;height:640px;overflow:hidden;background:#ffdcb4}.p *{position:absolute}.p span{position:static;display:inline-block}
.toy{left:0;right:0;text-align:center;font:900 46px/1.02 "Segoe UI Black","Arial Black",sans-serif;letter-spacing:.5px;z-index:6}
.toy span{-webkit-text-stroke:11px #0b2a2e;paint-order:stroke fill;text-shadow:0 5px 0 #0b2a2e;margin:0 -.5px}.toy br{position:static}
.crop{overflow:hidden}.crop img{max-width:none}.bear{filter:drop-shadow(0 7px 0 rgba(11,42,46,.25));z-index:5}
.phone{width:226px;height:489px;border-radius:34px;background:#0b2a2e;box-shadow:0 12px 0 rgba(11,42,46,.28);z-index:3}.phone .crop{inset:8px;border-radius:27px}.phone img{width:210px;left:0;top:0}`;
const defs = `<svg width="0" height="0" style="position:absolute"><defs><pattern id="pz" width="120" height="120" patternUnits="userSpaceOnUse"><rect width="120" height="120" fill="#ffdcb4"/><rect width="60" height="60" fill="#ffd0a0"/><rect x="60" y="60" width="60" height="60" fill="#ffd0a0"/><circle cx="60" cy="30" r="9" fill="#ffd0a0"/><circle cx="60" cy="90" r="9" fill="#ffdcb4"/><circle cx="30" cy="60" r="9" fill="#ffdcb4"/><circle cx="90" cy="60" r="9" fill="#ffd0a0"/></pattern>
<g id="mat"><rect width="2160" height="640" fill="url(#pz)"/><g fill="none" stroke-linecap="round"><path d="${road(0)}" stroke="#14876b" stroke-width="84"/><path d="${road(-7)}" stroke="#3bddb0" stroke-width="80"/><path d="${road(-7)}" stroke="#d9fff2" stroke-width="5" stroke-dasharray="16 20"/></g></g></defs></svg>`;
const mat = (left) => `<svg style="left:${left}px;top:0;width:2160px;height:640px" viewBox="0 0 2160 640"><use href="#mat"/></svg>`;
/** Буквы-игрушки, как заголовки в игре. */
const toy = (s, style) =>
{
    let k = 0;
    const letters = s.split('|').map((l) => [ ...l ].map((ch) => ch === ' ' ? '&nbsp;' : `<span style="color:${[ '#ff5a6e', '#3f9bff', '#5fd13a', '#ffc83a', '#a66bff' ][k++ % 5]};transform:rotate(${[ -3, 2, -1, 3 ][k % 4]}deg)">${ch}</span>`).join('')).join('<br>');

    return `<div class="toy" style="${style}">${letters}</div>`;
};

mkdirSync(OUT, { recursive: true });
const file = join(mkdtempSync(join(tmpdir(), 'store-')), 'set.html');
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });

async function shoot (html, width, height, scale, list)
{
    writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>${css}</style>${defs}${html}`);
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    await page.goto(pathToFileURL(file).href);
    const broken = await page.evaluate(async () => { await document.fonts.ready; return [ ...document.images ].filter((i) => !i.naturalWidth).map((i) => i.src); });
    if (broken.length) throw new Error(`нет картинок: ${broken}`);
    for (const [ name, x ] of list) await page.screenshot({ path: `${OUT}/${name}.png`, clip: { x, y: 0, width: list.length > 1 ? 360 : width, height } });
    await page.close();
}

await shoot(SHOTS.map(([ title, art ], i) => `<div class="p" style="left:${i * 360}px">${mat(-360 * i)}${toy(title, 'top:24px')}${art}</div>`).join(''), 2160, 640, 3, SHOTS.map((_, i) => [ `play-${i + 1}`, i * 360 ]));
await shoot(`<div class="p" style="left:0;width:1024px;height:500px">${mat(-560)}${toy('Лапкинс', 'top:26px;font-size:112px;letter-spacing:2px')}${bear('pirate-saved', 196, 22, 238, -5)}${bear('firefighter-panic', 206, 214, 226, 3)}${bear('diver-saved', 250, 388, 188)}${bear('wizard-saved', 206, 622, 202, -3)}${bear('robot-calm', 190, 812, 238, 5)}</div>`, 1024, 500, 1, [ [ 'feature-1024x500', 0 ] ]);
await browser.close();
execFileSync(process.execPath, [ 'scripts/android-icons.mjs', OUT ]);
