import type { WorldId } from '../../core/chapters';
import type { HouseItemId, MapToyId, SealId, TileSkinId } from '../../core/goods';
import type { TalentId } from '../../core/talents';
import type { WearSlot } from '../../core/wear';
import { drawStarIcon, drawItem } from '../view/map/mapArt';
import { drawAlien, drawDog, drawGem, drawHeli, drawIgloo, drawSub, drawVacuum } from './bonusArt';
import { drawHeroFigure } from './heroArt';
import type { Ctx, Mat } from './heroKit';
import { ellPts, m, paint, qPts, rrPts, smooth, TAU, tube } from './heroKit';
import { drawPaw, drawPawStamp } from './pawArt';
import { drawTile, TILE_TEXTURE_SIZE } from './placeholders';
import { drawWearItem } from './wearArt';

// Рисунки вкладок «Магазин», «Персонаж», «Таланты», «Общение» (макет design-demos/tabs-final.html).
// Координаты — единицы макета (экран 390 пикселей шириной); в пиксели игры их переводит Stage.

export const HEAVY = '"Segoe UI Black", "Arial Black", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';
const BODY = '"Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';
const INK = '#0B2E33';
const CREAM = '#FFF3DA';

const M: Readonly<Record<'wood' | 'cream' | 'mint' | 'red' | 'blue' | 'gold' | 'violet' | 'green' | 'peach', Mat>> = {
    wood: m('#E9A45B', '#FFD3A0', '#9C5E24'), cream: m('#FFF3DA', '#FFFFFF', '#CDB184'), mint: m('#3BDDB0', '#A8F3DC', '#14876B'),
    red: m('#FF5468', '#FFB0BA', '#C42446'), blue: m('#2F8CFF', '#A5CEFF', '#1A55C4'), gold: m('#FFC93A', '#FFF0B0', '#D4860E'),
    violet: m('#A65CFF', '#DCBBFF', '#6A2ED0'), green: m('#5BCF3A', '#B5F58F', '#2C8F22'), peach: m('#FFC2A3', '#FFE3D2', '#C9774E')
};

const box = (c: Ctx, x: number, y: number, w: number, h: number, r: number, mat: Mat, th = 5): void =>
    paint(c, rrPts(x, y, w, h, r), mat, { th, nogloss: h < 24 || w < 24 });

const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number): void =>
{
    c.beginPath();
    c.roundRect(x, y, w, h, r);
};

// ---------- надписи, карточки, цены ----------

export interface TextStyle
{
    readonly size: number;
    readonly color?: string;
    readonly align?: CanvasTextAlign;
    /** Плотный шрифт заголовков; иначе — обычный полужирный. */
    readonly heavy?: boolean;
    /** Не шире стольких единиц: длинная надпись ужимается. */
    readonly max?: number;
}

/** Надпись: (x, y) — середина строки по высоте. */
export function text (c: Ctx, str: string, x: number, y: number, { size, color = INK, align = 'left', heavy = false, max }: TextStyle): void
{
    c.font = heavy ? `900 ${size}px ${HEAVY}` : `700 ${size}px ${BODY}`;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = color;
    const k = max === undefined ? 1 : Math.min(1, max / Math.max(1, c.measureText(str).width));
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    c.fillText(str, 0, 0);
    c.restore();
}

/** Желейная плашка: контур «чернилами», толщина, лицо. h — высота лица. */
export function slab (c: Ctx, x: number, y: number, w: number, h: number, r: number, face: string, dark: string, th = 5, line = 3): void
{
    rr(c, x, y, w, h + th + line, r);
    c.fillStyle = INK;
    c.fill();
    rr(c, x + line, y + line + th, w - line * 2, h - line * 2, r - line);
    c.fillStyle = dark;
    c.fill();
    rr(c, x + line, y + line, w - line * 2, h - line * 2, r - line);
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.4, face);
    g.addColorStop(1, face);
    c.fillStyle = face;
    c.fill();
    c.save();
    c.globalAlpha = 0.45;
    c.fillStyle = g;
    c.fill();
    c.restore();
}

export const card = (c: Ctx, x: number, y: number, w: number, h: number, r = 24): void => slab(c, x, y, w, h, r, CREAM, '#CDB184');

export type ButtonKind = 'go' | 'plain' | 'off';
const BUTTON: Readonly<Record<ButtonKind, readonly [ string, string ]>> = { go: [ '#3BDDB0', '#14876B' ], plain: [ CREAM, '#CDB184' ], off: [ '#D8DDD2', '#A9B3A8' ] };

/** Кнопка на весь холст w × h с подписью и ценой. */
export function button (c: Ctx, w: number, h: number, label: string, kind: ButtonKind, cost?: number): void
{
    const [ face, dark ] = BUTTON[kind];
    slab(c, 0, 0, w, h - 8, 17, face, dark);
    const size = 17;
    c.font = `900 ${size}px ${HEAVY}`;
    const lw = Math.min(c.measureText(label).width, w - (cost === undefined ? 24 : 90));
    const pw = cost === undefined ? 0 : priceWidth(c, cost) + 8;
    const x = (w - lw - pw) / 2;
    text(c, label, x, (h - 8) / 2 + 1, { size, heavy: true, max: lw });

    if (cost !== undefined)
    {
        price(c, x + lw + 8, (h - 8) / 2, cost);
    }
}

export function star (c: Ctx, x: number, y: number, size: number): void
{
    c.save();
    c.translate(x - size / 2, y - size / 2);
    c.scale(size / 48, size / 48);
    drawStarIcon(c);
    c.restore();
}

function priceWidth (c: Ctx, n: number): number
{
    c.font = `900 14px ${HEAVY}`;

    return c.measureText(String(n)).width + 33;
}

/** Тёмная плашка «звезда и цена»: x — левый край (align left), середина или правый край. */
export function price (c: Ctx, x: number, y: number, n: number, align: 'left' | 'center' | 'right' = 'left'): void
{
    const w = priceWidth(c, n);
    const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
    rr(c, left, y - 12, w, 24, 11);
    c.fillStyle = INK;
    c.fill();
    star(c, left + 14, y, 21);
    text(c, String(n), left + 25, y + 0.5, { size: 14, heavy: true, color: CREAM });
}

/** Плашка-подпись («Есть», «На карте»): x — середина. */
export function tag (c: Ctx, x: number, y: number, label: string, color = '#14695A'): void
{
    c.font = `900 13px ${HEAVY}`;
    const w = c.measureText(label).width + 18;
    rr(c, x - w / 2, y - 12, w, 24, 11);
    c.fillStyle = color;
    c.fill();
    text(c, label, x, y + 0.5, { size: 13, heavy: true, color: CREAM, align: 'center' });
}

/** Четыре деления ступеней таланта. */
export function pips (c: Ctx, x: number, y: number, level: number): void
{
    for (let i = 0; i < 4; i++)
    {
        rr(c, x + i * 16, y, 13, 10, 4);
        c.fillStyle = i < level ? '#3BDDB0' : '#FFFFFF';
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 2;
        c.stroke();
    }
}

// ---------- вписывание рисунков ----------

/** Границы рисунка в его единицах: x, y, ширина, высота (измерены заранее). */
type Box = readonly [ number, number, number, number ];

/** Рисует fn так, чтобы его границы вписались в w × h с центром по x и низом на y + h. */
function fit (c: Ctx, [ bx, by, bw, bh ]: Box, x: number, y: number, w: number, h: number, fn: (c: Ctx) => void): void
{
    const k = Math.min(w / bw, h / bh);
    c.save();
    c.translate(x + (w - bw * k) / 2 - bx * k, y + h - bh * k - by * k);
    c.scale(k, k);
    fn(c);
    c.restore();
}

const stampBear = (c: Ctx, x: number, y: number, s: number): void =>
{
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    drawHeroFigure(c, 'diver', 'calm');
    c.restore();
};

const HELPERS: Readonly<Record<WorldId, readonly [ Box, (c: Ctx) => void ]>> = {
    water: [ [ -130, -195, 242, 194 ], (c) => drawSub(c, 1, stampBear) ],
    lava: [ [ -78, -131, 171, 134 ], (c) => drawDog(c, 1, 0) ],
    sand: [ [ -104, -116, 174, 131 ], (c) => drawVacuum(c, 1, -72, 4, 0) ],
    snow: [ [ -104, -181, 208, 189 ], (c) => drawIgloo(c, 1, stampBear) ],
    vines: [ [ -148, -109, 260, 123 ], (c) => drawHeli(c, 1) ],
    air: [ [ -84, -149, 181, 155 ], (c) => drawAlien(c, 1) ]
};

/** Вся команда помощников на голубой полосе w × h (верх карточки «Помощник»). */
export function drawTeam (c: Ctx, w: number, h: number): void
{
    c.save();
    c.beginPath();
    c.roundRect(0, 0, w, h, [ 21, 21, 0, 0 ]);
    c.clip();
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#BFEBFF');
    g.addColorStop(1, '#E6F8FF');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    ([ [ 'vines', 4, 2, 70, 44 ], [ 'air', 296, 4, 62, 54 ], [ 'snow', 64, 28, 74, 60 ], [ 'sand', 232, 28, 76, 60 ], [ 'water', 128, 18, 104, 70 ], [ 'lava', 4, 46, 62, 44 ] ] as const)
        .forEach(([ id, x, y, bw, bh ]) => fit(c, HELPERS[id][0], x, y, bw, bh, HELPERS[id][1]));
    c.restore();
}

/** Значок таланта, вписанный в квадрат size с углом в (x, y). */
export function drawTalentIcon (c: Ctx, id: Exclude<TalentId, 'long' | 'often'>, x: number, y: number, size: number): void
{
    c.save();
    c.translate(x + size / 2, y + size / 2);
    c.scale(size / 104, size / 104);

    switch (id)
    {
        case 'paw':
            paint(c, ellPts(0, 0, 45, 45), M.gold, { th: 6 });
            drawPaw(c, 0, 2, 0.62, {});
            break;
        case 'warm':
            box(c, -42, -22, 78, 46, 14, M.mint, 6);
            box(c, 36, -8, 9, 18, 4, M.mint, 2);
            c.scale(0.8, 0.8);
            paint(c, [ [ 5, -26 ], [ -17, 5 ], [ -2, 5 ], [ -7, 26 ], [ 17, -7 ], [ 2, -7 ] ], M.gold, { th: 3, nogloss: true });
            break;
        case 'slow':
            paint(c, smooth([ [ 0, -44 ], [ 20, -14 ], [ 33, 12 ], [ 22, 36 ], [ 0, 43 ], [ -22, 36 ], [ -33, 12 ], [ -20, -14 ] ]), M.blue, { th: 5 });
            box(c, -15, 8, 30, 9, 4, M.cream, 0);
            break;
        case 'rain':
            drawGem(c, 40, 0.6);
            break;
    }

    c.restore();
}

// ---------- одежда ----------

const WEAR_BOX: Readonly<Record<WearSlot, Readonly<Record<string, Box>>>> = {
    hat: { tricorn: [ -81, -195, 163, 60 ], cowboy: [ -98, -191, 196, 52 ], helmet: [ -80, -193, 160, 65 ], wizard: [ -81, -244, 163, 105 ] },
    suit: { sailor: [ -66, -74, 132, 72 ], tuxedo: [ -66, -74, 132, 72 ], ski: [ -66, -78, 132, 76 ], hero: [ -66, -74, 132, 72 ] },
    back: { cape: [ -87, -107, 181, 113 ], board: [ -89, -123, 57, 116 ], tanks: [ -70, -80, 140, 66 ], jetpack: [ -70, -80, 140, 88 ] },
    hand: { compass: [ -11, -31, 29, 31 ], net: [ -7, -75, 43, 97 ], rod: [ -5, -64, 61, 79 ], stick: [ -6, -43, 53, 85 ] }
};

export function drawWearIcon (c: Ctx, slot: WearSlot, id: string, x: number, y: number, w: number, h: number): void
{
    const b = WEAR_BOX[slot][id];

    if (b)
    {
        fit(c, b, x, y, w, h, (g) => drawWearItem(g, slot, id));
    }
}

// ---------- домик ----------

/** Комната мишки: обои, пол, плинтус, окно с морем. left..right — от края до края экрана, низ — bottom. */
export function drawRoom (c: Ctx, left: number, right: number, top: number, bottom: number): void
{
    const w = right - left;
    const g = c.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, '#FFC98F');
    g.addColorStop(1, '#FFE1B8');
    c.fillStyle = g;
    c.fillRect(left, top, w, bottom - top);
    c.fillStyle = 'rgba(255,255,255,.2)';

    for (let x = 8 - Math.ceil((8 - left) / 52) * 52; x < right; x += 52)
    {
        c.fillRect(x, top, 25, 440 - top);
    }

    c.fillStyle = '#C9803F';
    c.fillRect(left, 440, w, bottom - 440);
    c.strokeStyle = 'rgba(105,55,18,.35)';
    c.lineWidth = 3;

    for (let i = 0; i < 9; i++)
    {
        const y = 460 + i * i * 6 + i * 20;
        c.beginPath();
        c.moveTo(left, y);
        c.lineTo(right, y);
        c.stroke();
    }

    box(c, left - 10, 430, w + 20, 15, 4, M.cream, 4);
    box(c, 20, 148, 132, 136, 24, M.cream, 7);
    c.save();
    rr(c, 32, 160, 108, 110, 14);
    c.clip();
    c.fillStyle = '#9FE4FF';
    c.fillRect(30, 150, 130, 140);
    c.fillStyle = '#FFF6C4';
    c.beginPath();
    c.arc(120, 180, 12, 0, TAU);
    c.fill();
    c.fillStyle = '#2FB5E8';
    c.fillRect(30, 236, 130, 50);
    drawItem(c, { kind: 'boat', x: 80, y: 250, s: 0.65, flip: 1 });
    c.restore();
    box(c, 82, 158, 8, 114, 3, M.cream, 0);
}

export interface HousePlace { readonly x: number; readonly y: number; readonly w: number; readonly h: number; /** Перед мишкой. */ readonly front?: boolean }

/** Где что стоит (единицы макета). */
export const HOUSE_PLACE: Readonly<Record<HouseItemId, HousePlace>> = {
    rug: { x: 54, y: 506, w: 282, h: 106 },
    lights: { x: 172, y: 140, w: 206, h: 56 },
    shelf: { x: 196, y: 200, w: 178, h: 84 },
    armchair: { x: 8, y: 318, w: 138, h: 150 },
    lamp: { x: 308, y: 296, w: 74, h: 172 },
    palm: { x: 294, y: 466, w: 88, h: 122, front: true }
};

const HOUSE_ART: Readonly<Record<HouseItemId, readonly [ Box, (c: Ctx) => void ]>> = {
    rug: [ [ -139, -47, 277, 99 ], (c) =>
    {
        paint(c, ellPts(0, 0, 138, 46), M.violet, { th: 6, nogloss: true });
        paint(c, ellPts(0, 0, 106, 33), M.cream, { th: 0, nogloss: true });
        paint(c, ellPts(0, 0, 72, 21), M.violet, { th: 0, nogloss: true });
    } ],
    lights: [ [ -103, -2, 207, 53 ], (c) =>
    {
        tube(c, qPts([ -100, 0 ], [ 0, 52 ], [ 100, 0 ], 20), 4, m('#14695A', '#3BDDB0', '#0B2E33'));

        for (let i = 0; i < 7; i++)
        {
            const t = (i + 0.5) / 7;
            paint(c, ellPts(-100 + 200 * t, 104 * t * (1 - t) + 11, 9, 12), [ M.red, M.gold, M.mint, M.blue ][i % 4], { th: 2 });
        }
    } ],
    shelf: [ [ -85, -73, 169, 93 ], (c) =>
    {
        box(c, -84, 0, 168, 14, 6, M.wood, 5);
        drawItem(c, { kind: 'bucket', x: -58, y: 0, s: 0.62, flip: 1 });
        drawItem(c, { kind: 'planetToy', x: -6, y: 0, s: 0.72, flip: 1 });
        box(c, 36, -48, 14, 48, 3, M.red, 0);
        box(c, 51, -54, 15, 54, 3, M.blue, 0);
        box(c, 67, -42, 12, 42, 3, M.green, 0);
    } ],
    armchair: [ [ -73, -121, 145, 126 ], (c) =>
    {
        box(c, -58, -120, 116, 112, 34, M.red, 7);
        box(c, -44, -56, 88, 42, 16, m('#FF8492', '#FFC5CC', '#C42446'), 5);
        box(c, -72, -70, 32, 68, 15, M.red, 7);
        box(c, 40, -70, 32, 68, 15, M.red, 7);
    } ],
    lamp: [ [ -43, -171, 86, 183 ], (c) =>
    {
        box(c, -5, -120, 10, 120, 4, M.gold, 0);
        paint(c, ellPts(0, 0, 32, 10), M.gold);
        paint(c, [ [ -24, -170 ], [ 24, -170 ], [ 42, -112 ], [ -42, -112 ] ], M.mint, { th: 5 });
    } ],
    palm: [ [ -75, -306, 197, 323 ], (c) => drawItem(c, { kind: 'palm', x: 0, y: 0, s: 2, flip: 1 }) ]
};

export function drawHouseItem (c: Ctx, id: HouseItemId, w: number, h: number): void
{
    const [ b, fn ] = HOUSE_ART[id];
    fit(c, b, 0, 0, w, h, fn);
}

/** Полоса уюта: заполнено share (0..1), риски — где ждёт прибавка. */
export function drawCosyBar (c: Ctx, x: number, y: number, w: number, h: number, share: number, marks: readonly number[]): void
{
    rr(c, x, y, w, h, h / 2);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.save();
    c.clip();
    c.fillStyle = '#3BDDB0';
    c.fillRect(x, y, w * share, h);
    c.fillStyle = INK;
    marks.forEach((m) => c.fillRect(x + w * m - 1, y, 2, h));
    c.restore();
    rr(c, x, y, w, h, h / 2);
    c.strokeStyle = INK;
    c.lineWidth = 3;
    c.stroke();
}

// ---------- магазин ----------

/** Полосатый навес на ширину left..right. */
export function drawAwning (c: Ctx, left: number, right: number, h: number): void
{
    const step = 49;
    const r = step / 2;
    const from = Math.floor(left / step);

    for (let i = from; i * step < right; i++)
    {
        const x = i * step;
        c.fillStyle = i % 2 ? CREAM : '#FF5468';
        c.beginPath();
        c.moveTo(x, -40);
        c.lineTo(x + step, -40);
        c.lineTo(x + step, h - r - 3);
        c.arc(x + r, h - r - 3, r, 0, Math.PI);
        c.closePath();
        c.fill();
        c.strokeStyle = INK;
        c.lineWidth = 3;
        c.stroke();
    }
}

export const drawShelf = (c: Ctx, w: number): void => box(c, 4, 3, w - 8, 17, 8, M.wood, 6);

const TOY_BOX: Readonly<Record<MapToyId, Box>> = { snowman: [ -64, -234, 128, 247 ], rocket: [ -77, -246, 153, 269 ], lighthouse: [ -90, -312, 180, 347 ] };

/** Товар в поле w × h: печать, три фишки выбранного вида или игрушка. */
export function drawGood (c: Ctx, id: SealId | TileSkinId | MapToyId, w: number, h: number): void
{
    switch (id)
    {
        case 'mint':
        case 'blueberry':
        case 'raspberry':
            c.save();
            c.translate(w / 2, h / 2 + 8);
            c.scale(0.56, 0.56);
            drawPawStamp(c, undefined, id);
            c.restore();
            break;
        case 'jelly':
        case 'marmalade':
        case 'plush':
            ([ [ 0, 0.28, 59 ], [ 1, 0.72, 59 ], [ 3, 0.5, 24 ] ] as const).forEach(([ color, x, y ]) =>
            {
                const s = 46 / TILE_TEXTURE_SIZE;
                c.save();
                c.translate(w * x - 23, y - 23);
                c.scale(s, s);
                drawTile(c, color, id);
                c.restore();
            });
            break;
        default:
            fit(c, TOY_BOX[id], 0, 0, w, h, (g) => drawItem(g, { kind: id, x: 0, y: 0, s: 2, flip: 1 }));
    }
}

// ---------- общение ----------

/** Мишка по колено в рамке-карточке (x, y, w, h). panel — цвет карточки. */
export function drawPortrait (c: Ctx, x: number, y: number, w: number, h: number, panel: 'mint' | 'peach', bear: (c: Ctx) => void, shadow = false): void
{
    box(c, x, y, w, h, 22, M[panel], 5);
    c.save();
    rr(c, x, y, w, h - 1, 22);
    c.clip();
    c.translate(x + w / 2, y + h - 2);
    c.scale(0.72, 0.72);
    c.globalAlpha = shadow ? 0.25 : 1;
    bear(c);
    c.restore();
}

/** Открытка w × h: белая рамка, цветное поле, мишка и подпись. */
export function drawPostcard (c: Ctx, w: number, h: number, color: string, label: string, bear: (c: Ctx) => void): void
{
    const k = w / 114;
    rr(c, 2 * k, 2 * k, w - 4 * k, h - 4 * k, 14 * k);
    c.fillStyle = '#FFFFFF';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 3 * k;
    c.stroke();
    c.save();
    rr(c, 9 * k, 9 * k, w - 18 * k, h - 50 * k, 9 * k);
    c.clip();
    c.fillStyle = color;
    c.fillRect(0, 0, w, h);
    c.translate(w / 2, h - 45 * k);
    c.scale(0.5 * k, 0.5 * k);
    bear(c);
    c.restore();
    text(c, label, w / 2, h - 23 * k, { size: 14 * k, heavy: true, align: 'center', max: w - 14 * k });
}
