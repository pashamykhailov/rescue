import type { WorldId } from '../../core/chapters';
import type { SurpriseKind } from '../../core/surprises';
import type { Ctx } from './heroKit';
import { drawTile, TILE_TEXTURE_SIZE } from './placeholders';
import { TILE_PALETTE } from '../../config/gameConfig';
import { drawHeroFigure } from './heroArt';

/**
 * Рисунки плиток-сюрпризов и помощников миров (макет design-demos/bonus-tiles.html).
 * Помощник рисуется вокруг (0, 0) — точки опоры снизу по центру; размеры в «единицах мишки» (мишка ≈ 176 в высоту).
 * time — секунды: движение внутри рисунка (винт, хвост, огоньки).
 */

type Pt = readonly [number, number];
/** Рисует спокойного мишку уровня ступнями в (x, y), s — масштаб в единицах мишки. */
export type BearStamp = (c: Ctx, x: number, y: number, s: number) => void;
type Icon = (c: Ctx, t: number) => void;
type SurpriseIcon = 'sub' | 'dog' | 'vacuum' | 'igloo' | 'heli' | 'alien' | 'gem' | 'leak' | 'sticky' | 'bully';

const TAU = Math.PI * 2;

function rr (c: Ctx, x: number, y: number, w: number, h: number, r0: number): void
{
    const r = Math.min(r0, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

const hexA = (hex: string, a: number): string =>
{
    const v = parseInt(hex.slice(1), 16);

    return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`;
};
const css = (v: number): string => '#' + v.toString(16).padStart(6, '0');

function stops (g: CanvasGradient, list: readonly (readonly [number, string])[]): CanvasGradient
{
    list.forEach(([ o, col ]) => g.addColorStop(o, col));

    return g;
}

const lin = (c: Ctx, y0: number, y1: number, list: readonly (readonly [number, string])[]): CanvasGradient => stops(c.createLinearGradient(0, y0, 0, y1), list);
const rad = (c: Ctx, x: number, y: number, r0: number, r1: number, list: readonly (readonly [number, string])[]): CanvasGradient =>
    stops(c.createRadialGradient(x, y, r0, x, y, r1), list);

function sparkle (c: Ctx, x: number, y: number, r: number, col: string, a: number): void
{
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
    c.restore();
}

function star (c: Ctx, x: number, y: number, r: number): void
{
    c.beginPath();

    for (let i = 0; i < 10; i++)
    {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const q = i % 2 ? r * 0.45 : r;
        c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }

    c.closePath();
}

export const INK = '#0B2E33';

export const fillE = (c: Ctx, x: number, y: number, rx: number, ry: number, col: string | CanvasGradient, rot = 0): void =>
{
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, TAU);
    c.fill();
};
const line = (c: Ctx, col: string, w: number, pts: readonly Pt[]): void =>
{
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    pts.forEach(([ x, y ], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
};
/** Блестящие глазки-бусинки, как у мишки. */
const eye = (c: Ctx, x: number, y: number, r: number): void =>
{
    fillE(c, x, y, r, r * 1.1, INK);
    fillE(c, x - r * 0.3, y - r * 0.4, r * 0.36, r * 0.36, '#FFFFFF');
};
const smile = (c: Ctx, x: number, y: number, w: number, col: string = INK, lw = 3): void =>
{
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(x, y - w * 0.5, w * 0.75, 0.25 * Math.PI, 0.75 * Math.PI);
    c.stroke();
};
function paw (c: Ctx, x: number, y: number, r: number, col: string): void
{
    fillE(c, x, y + r * 0.3, r * 0.55, r * 0.45, col);
    [ [ -0.62, -0.1 ], [ -0.22, -0.5 ], [ 0.22, -0.5 ], [ 0.62, -0.1 ] ].forEach(([ dx, dy ]) => fillE(c, x + dx * r, y + dy * r, r * 0.2, r * 0.25, col));
}
function leaf (c: Ctx, x: number, y: number, s: number): void
{
    line(c, '#2E9A55', 3 * s, [ [ x, y ], [ x, y - 8 * s ] ]);
    fillE(c, x - 8 * s, y - 13 * s, 9 * s, 5 * s, '#6BD44F', 0.5);
    fillE(c, x + 8 * s, y - 14 * s, 9 * s, 5 * s, '#4DBB3B', -0.5);
}
/** Мордочка мишки в круглом окошке. */
function bearInHole (c: Ctx, bear: BearStamp, x: number, y: number, r: number, time: number, k: number): void
{
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    c.fillStyle = lin(c, y - r, y + r, [ [ 0, '#E6FBFF' ], [ 1, '#A8E6F5' ] ]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    bear(c, x + Math.sin(time * 2) * 2, y + 112 * k + Math.sin(time * 3) * 1.5, k);
    c.restore();
}

/** Подлодка-костюм: коралловый корпус, ушки, листик на перископе, мордочка в иллюминаторе. */
export function drawSub (c: Ctx, time: number, bear: BearStamp): void
{
    c.save();
    c.translate(0, -72);
    // Винт.
    const sp = Math.sin(time * 22);
    c.fillStyle = '#B8741A';
    rr(c, -122, -7, 22, 14, 6);
    c.fill();
    fillE(c, -124, -20 * sp, 6, 22 * Math.abs(sp) + 4, '#FFD23A');
    fillE(c, -124, 20 * sp, 6, 22 * Math.abs(sp) + 4, '#FFB13B');
    // Перископ с листиком.
    line(c, '#B93A34', 13, [ [ -40, -50 ], [ -40, -98 ], [ -18, -98 ] ]);
    line(c, '#FF8A72', 5, [ [ -42, -54 ], [ -42, -98 ] ]);
    fillE(c, -14, -98, 8, 10, INK);
    fillE(c, -12, -99, 4, 6, '#9FE6FF');
    leaf(c, -40, -100, 1.1);
    // Ушки-люки.
    ([ [ 2, -60 ], [ 74, -56 ] ] as const).forEach(([ x, y ]) =>
    {
        fillE(c, x, y + 4, 21, 20, '#B93A34');
        fillE(c, x, y, 21, 20, '#FF6A5C');
        fillE(c, x, y + 2, 11, 10, '#FFC2B0');
    });
    // Корпус.
    fillE(c, 0, 7, 112, 64, '#B93A34');
    fillE(c, 0, 0, 112, 64, '#FF6A5C');
    c.save();
    c.beginPath();
    c.ellipse(0, 0, 112, 64, 0, 0, TAU);
    c.clip();
    fillE(c, 0, 72, 124, 48, '#FFF3DA');
    c.fillStyle = 'rgba(255,255,255,.35)';
    rr(c, -84, -50, 92, 15, 8);
    c.fill();
    c.restore();
    // Плавник, лапка, заклёпки.
    fillE(c, -46, 30, 30, 11, '#B93A34', 0.25);
    fillE(c, -46, 26, 30, 11, '#FF8A72', 0.25);
    paw(c, -58, -10, 18, '#FFF3DA');
    // Иллюминатор.
    fillE(c, 38, 3, 55, 55, '#B8741A');
    fillE(c, 38, -2, 55, 55, '#FFD23A');
    for (let i = 0; i < 10; i++)
    {
        const a = i / 10 * TAU;
        fillE(c, 38 + Math.cos(a) * 49.5, -2 + Math.sin(a) * 49.5, 2.6, 2.6, '#B8741A');
    }
    bearInHole(c, bear, 38, -2, 44, time, 0.6);
    c.strokeStyle = 'rgba(255,255,255,.75)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(38, -2, 36, -2.7, -1.9);
    c.stroke();
    c.restore();
}

/** Иглу: купол из ледяных кирпичей, мишка выглядывает из входа с какао. */
export function drawIgloo (c: Ctx, time: number, bear: BearStamp): void
{
    const R = 104;
    c.save();
    // Труба и дымок.
    c.fillStyle = '#7FB2E6';
    rr(c, 34, -134, 24, 40, 5);
    c.fill();
    c.fillStyle = '#FFFFFF';
    rr(c, 30, -140, 32, 12, 6);
    c.fill();
    for (let i = 0; i < 3; i++)
    {
        const u = (time * 0.5 + i / 3) % 1;
        fillE(c, 46 + Math.sin(u * 5 + i) * 8, -146 - u * 46, 7 + u * 9, 7 + u * 9, hexA('#FFFFFF', (1 - u) * 0.85));
    }
    const dome = () =>
    {
        c.beginPath();
        c.moveTo(-R, 6);
        c.bezierCurveTo(-R, -74, -56, -120, 0, -120);
        c.bezierCurveTo(56, -120, R, -74, R, 6);
        c.closePath();
    };
    dome();
    c.fillStyle = lin(c, -120, 6, [ [ 0, '#EAF6FF' ], [ 0.4, '#9FD0FA' ], [ 1, '#4F94DC' ] ]);
    c.fill();
    c.save();
    dome();
    c.clip();
    c.strokeStyle = '#3F7FC6';
    c.lineWidth = 4;
    for (let r = 0; r < 4; r++)
    {
        const y = -24 - r * 27;
        c.beginPath();
        c.ellipse(0, y - 6, R + 10, 12, 0, 0, Math.PI);
        c.stroke();
        for (let i = -4; i <= 4; i++)
        {
            const k = 1 - r * 0.17;
            const x = (i + (r % 2) * 0.5) * 36 * k;
            line(c, '#3F7FC6', 4, [ [ x, y + 4 ], [ x * 0.9, y - 19 ] ]);
        }
    }
    c.fillStyle = 'rgba(255,255,255,.75)';
    c.beginPath();
    c.ellipse(-46, -82, 30, 9, -0.75, 0, TAU);
    c.fill();
    c.restore();
    leaf(c, -8, -118, 1.4);
    // Вход с тёплым светом.
    const arch = (g: number): void =>
    {
        c.beginPath();
        c.moveTo(-46 - g, 8);
        c.lineTo(-46 - g, -38);
        c.arc(0, -38, 46 + g, Math.PI, 0);
        c.lineTo(46 + g, 8);
        c.closePath();
    };
    arch(13);
    c.fillStyle = '#2E68AE';
    c.fill();
    c.save();
    c.translate(0, -4);
    arch(12);
    c.fillStyle = '#F4FAFF';
    c.fill();
    c.restore();
    arch(0);
    c.fillStyle = lin(c, -84, 8, [ [ 0, '#FF9A4A' ], [ 1, '#FFDF9A' ] ]);
    c.fill();
    c.save();
    arch(0);
    c.clip();
    bear(c, 0, 36 + Math.sin(time * 2.4) * 2, 0.62);
    c.restore();
    // Кружка какао с паром.
    const mx = 30, my = -4 + Math.sin(time * 2.4) * 2;
    c.strokeStyle = '#FF6A5C';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(mx + 15, my - 4, 7, -1.4, 1.4);
    c.stroke();
    c.fillStyle = '#FF6A5C';
    rr(c, mx - 14, my - 16, 28, 26, 7);
    c.fill();
    fillE(c, mx, my - 15, 13, 4, '#6B3E1E');
    fillE(c, mx - 4, my - 17, 5, 3, '#FFFFFF');
    fillE(c, mx + 4, my - 16, 5, 3, '#FFFFFF');
    c.restore();
}

/** Вертолётик: опора — низ корпуса, где привязана верёвка. */
export function drawHeli (c: Ctx, time: number): void
{
    c.save();
    // Хвост.
    c.fillStyle = '#C9780E';
    c.beginPath();
    c.moveTo(-30, -52);
    c.lineTo(-128, -66);
    c.lineTo(-128, -50);
    c.lineTo(-34, -18);
    c.fill();
    c.fillStyle = '#FFB13B';
    c.beginPath();
    c.moveTo(-30, -58);
    c.lineTo(-130, -72);
    c.lineTo(-130, -58);
    c.lineTo(-34, -24);
    c.fill();
    fillE(c, -130, -66, 13, 20, '#FF6A5C', 0.2);
    const tr = time * 26;
    line(c, '#FFF3DA', 5, [ [ -132 + Math.cos(tr) * 20, -66 + Math.sin(tr) * 20 ], [ -132 - Math.cos(tr) * 20, -66 - Math.sin(tr) * 20 ] ]);
    // Корпус.
    fillE(c, 6, -36, 64, 44, '#C9780E');
    fillE(c, 6, -42, 64, 44, '#FFB13B');
    c.fillStyle = 'rgba(255,255,255,.4)';
    rr(c, -34, -76, 46, 11, 6);
    c.fill();
    // Стекло кабины и пилот-попугай.
    c.save();
    c.beginPath();
    c.ellipse(32, -46, 33, 29, 0, 0, TAU);
    c.fillStyle = '#D6F6FF';
    c.fill();
    c.clip();
    fillE(c, 34, -26, 17, 18, '#FF4D6D');
    fillE(c, 34, -44, 15, 15, '#FF4D6D');
    fillE(c, 38, -43, 9, 9, '#FFFFFF');
    eye(c, 40, -44, 4.5);
    c.fillStyle = '#FFD23A';
    c.beginPath();
    c.moveTo(46, -46);
    c.quadraticCurveTo(62, -42, 50, -34);
    c.fill();
    line(c, '#5E3410', 5, [ [ 20, -54 ], [ 48, -56 ] ]);
    c.restore();
    c.strokeStyle = '#FFF3DA';
    c.lineWidth = 5;
    c.beginPath();
    c.ellipse(32, -46, 33, 29, 0, 0, TAU);
    c.stroke();
    paw(c, -26, -38, 15, '#FFF3DA');
    // Лыжи.
    line(c, INK, 5, [ [ -22, -4 ], [ -26, 10 ] ]);
    line(c, INK, 5, [ [ 34, -4 ], [ 38, 10 ] ]);
    line(c, INK, 6, [ [ -44, 11 ], [ 54, 11 ], [ 62, 5 ] ]);
    // Винт: полупрозрачный диск и лопасть.
    line(c, INK, 7, [ [ 4, -86 ], [ 4, -98 ] ]);
    fillE(c, 4, -100, 108, 9, 'rgba(255,255,255,.5)');
    const b = Math.cos(time * 30) * 106;
    line(c, '#FFF3DA', 7, [ [ 4 - b, -100 ], [ 4 + b, -100 ] ]);
    fillE(c, 4, -101, 8, 7, '#FF6A5C');
    c.restore();
}

/** Пылесос-слоник: щётка в точке (nx, ny) относительно опоры. */
export function drawVacuum (c: Ctx, time: number, nx = -120, ny = 4, on = 1): void
{
    c.save();
    const sh = Math.sin(time * 40) * 1.4 * on;
    c.translate(sh, 0);
    // Шланг-хобот.
    const hose = (w: number, col: string): void =>
    {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(-34, -60);
        c.bezierCurveTo(-76, -136, nx + 8, -112, nx, ny - 26);
        c.stroke();
    };
    hose(21, '#4A2E9E');
    hose(15, '#B79CFF');
    c.setLineDash([ 2, 10 ]);
    hose(15, '#7A5AE0');
    c.setLineDash([]);
    // Щётка.
    c.fillStyle = '#B93A34';
    rr(c, nx - 32, ny - 18, 64, 20, 8);
    c.fill();
    c.fillStyle = '#FF6A5C';
    rr(c, nx - 32, ny - 24, 64, 19, 8);
    c.fill();
    c.fillStyle = '#FF6A5C';
    rr(c, nx - 13, ny - 38, 26, 20, 7);
    c.fill();
    // Корпус дышит — мешок наполняется.
    const puff = 1 + Math.sin(time * 9) * 0.025 * on;
    c.save();
    c.scale(puff, 2 - puff);
    fillE(c, 8, -44, 62, 52, '#4A2E9E');
    fillE(c, 8, -50, 62, 52, '#8A6AF0');
    c.save();
    c.beginPath();
    c.ellipse(8, -50, 62, 52, 0, 0, TAU);
    c.clip();
    c.fillStyle = '#FFF3DA';
    c.fillRect(-60, -38, 140, 14);
    c.fillStyle = 'rgba(255,255,255,.4)';
    rr(c, -34, -94, 60, 12, 6);
    c.fill();
    c.restore();
    // Мордочка.
    eye(c, -22, -60, 8);
    eye(c, 8, -62, 8);
    fillE(c, -34, -46, 7, 5, '#FF9AA8');
    fillE(c, 22, -48, 7, 5, '#FF9AA8');
    smile(c, -7, -44, 9);
    c.restore();
    line(c, INK, 7, [ [ 34, -98 ], [ 50, -112 ], [ 62, -100 ] ]);
    // Колёса.
    [ -24, 42 ].forEach((x) =>
    {
        fillE(c, x, -2, 17, 17, INK);
        fillE(c, x, -2, 8, 8, '#FFD23A');
        line(c, INK, 3, [ [ x - Math.cos(time * 5) * 7, -2 - Math.sin(time * 5) * 7 ], [ x + Math.cos(time * 5) * 7, -2 + Math.sin(time * 5) * 7 ] ]);
    });
    c.restore();
}

/** Пришелец в летающей чашке; flash 0..1 — вспышка фонарика-песочных часов. */
export function drawAlien (c: Ctx, time: number, flash = 0): void
{
    c.save();
    // Тельце под куполом.
    line(c, '#E0559A', 5, [ [ -14, -112 ], [ -24, -138 ] ]);
    line(c, '#E0559A', 5, [ [ 14, -112 ], [ 24, -138 ] ]);
    fillE(c, -25, -141, 8, 8, '#FFD23A');
    fillE(c, 25, -141, 8, 8, '#FFD23A');
    fillE(c, 0, -72, 42, 46, '#E0559A');
    fillE(c, 0, -77, 42, 45, '#FF8AC4');
    fillE(c, -16, -100, 11, 6, 'rgba(255,255,255,.5)', -0.5);
    eye(c, -19, -78, 11);
    eye(c, 19, -78, 11);
    eye(c, 0, -94, 8);
    fillE(c, -33, -62, 7, 4.5, '#FF5A9A');
    fillE(c, 33, -62, 7, 4.5, '#FF5A9A');
    smile(c, 0, -56, 12, INK, 3.5);
    // Чашка-тарелка.
    fillE(c, 0, -20, 84, 25, '#2B7F9E');
    fillE(c, 0, -27, 84, 25, '#5FD0F0');
    fillE(c, 0, -33, 58, 13, '#BFF3FF');
    for (let i = 0; i < 5; i++)
    {
        const on = Math.sin(time * 5 - i) > 0;
        fillE(c, -56 + i * 28, -16 + Math.abs(i - 2) * -4, 6, 5, on ? '#FFD23A' : '#2B7F9E');
    }
    // Лапка с фонариком-часиками.
    line(c, '#FF8AC4', 14, [ [ 34, -56 ], [ 66, -74 ] ]);
    c.save();
    c.translate(74, -84);
    c.rotate(0.3);
    c.fillStyle = INK;
    rr(c, -9, -6, 18, 34, 6);
    c.fill();
    c.fillStyle = '#FFF3DA';
    c.beginPath();
    c.moveTo(-13, -8);
    c.lineTo(13, -8);
    c.lineTo(3, -22);
    c.lineTo(13, -36);
    c.lineTo(-13, -36);
    c.lineTo(-3, -22);
    c.fill();
    c.fillStyle = '#FFB13B';
    c.beginPath();
    c.moveTo(-9, -10);
    c.lineTo(9, -10);
    c.lineTo(0, -21);
    c.fill();
    c.restore();
    if (flash > 0)
    {
        c.fillStyle = rad(c, 80, -108, 2, 70, [ [ 0, `rgba(255,250,220,${0.9 * flash})` ], [ 1, 'rgba(255,250,220,0)' ] ]);
        c.fillRect(10, -178, 140, 140);
    }
    c.restore();
}

/** Пёсик-спасатель: стоит мордой вправо, p — задранная лапка 0..1. */
export function drawDog (c: Ctx, time: number, p = 0): void
{
    c.save();
    c.rotate(p * 0.05);
    const F1 = '#F2C48A', F2 = '#C98A4A', BR = '#8A5A34';
    // Хвост виляет.
    const w = Math.sin(time * 16) * 0.35;
    c.save();
    c.translate(-42, -64);
    c.rotate(-0.6 + w);
    line(c, F2, 15, [ [ 0, 3 ], [ -12, -24 ] ]);
    line(c, F1, 13, [ [ 0, 0 ], [ -12, -26 ] ]);
    fillE(c, -13, -29, 7, 7, '#FFF3DA');
    c.restore();
    // Дальние лапы.
    line(c, F2, 15, [ [ 28, -30 ], [ 30, -5 ] ]);
    line(c, F2, 15, [ [ -22, -30 ], [ -20, -5 ] ]);
    // Туловище.
    fillE(c, -2, -42, 48, 27, F2);
    fillE(c, -2, -47, 48, 27, F1);
    fillE(c, -16, -56, 17, 12, BR, 0.2);
    // Ближние лапы: задняя поднимается.
    line(c, F1, 16, [ [ 36, -34 ], [ 38, -7 ] ]);
    fillE(c, 41, -5, 11, 7, '#FFF3DA');
    const hx = -34 - 30 * p, hy = -7 - 40 * p;
    line(c, F1, 18, [ [ -32, -38 ], [ hx, hy ] ]);
    fillE(c, hx - 3 * p, hy + 1, 10, 8, '#FFF3DA');
    // Голова.
    c.save();
    c.translate(46, -84);
    c.rotate(-0.06 + Math.sin(time * 3) * 0.04);
    fillE(c, 0, 5, 37, 33, F2);
    fillE(c, 0, 0, 37, 33, F1);
    fillE(c, 15, -5, 14, 16, BR, 0.2);
    fillE(c, 4, 13, 20, 14, '#FFF3DA');
    eye(c, -11, -3, 6);
    eye(c, 15, -3, 6);
    fillE(c, 4, 6, 6.5, 5, INK);
    smile(c, 4, 18, 8);
    fillE(c, 5, 22, 5, 6, '#FF7A8A');
    fillE(c, -22, 9, 6, 4, '#FF9AA8');
    // Уши.
    fillE(c, -34, -4, 10, 21, BR, 0.3);
    fillE(c, 35, -4, 10, 21, BR, -0.3);
    // Каска спасателя.
    c.fillStyle = '#B93A34';
    c.beginPath();
    c.ellipse(0, -18, 41, 9, 0, 0, TAU);
    c.fill();
    c.fillStyle = '#FF5A4A';
    c.beginPath();
    c.moveTo(-31, -20);
    c.bezierCurveTo(-31, -56, 31, -56, 31, -20);
    c.closePath();
    c.fill();
    fillE(c, 0, -22, 40, 7, '#FF5A4A');
    fillE(c, 0, -33, 10, 10, '#FFD23A');
    paw(c, 0, -33, 8, '#B8741A');
    c.restore();
    // Ошейник.
    line(c, '#16977A', 8, [ [ 26, -58 ], [ 46, -52 ] ]);
    c.restore();
}

/** Бежевый смерч-волчок: острый хвостик, воронка изгибается, витки бегут вокруг; a — сила 0..1. */
export function drawWhirl (c: Ctx, time: number, a: number): void
{
    if (a <= 0)
    {
        return;
    }

    const N = 11, HH = 236;
    const cx = (u: number): number => Math.sin(time * 9 + u * 4.2) * (8 + 20 * Math.sin(u * Math.PI)) + Math.sin(time * 17) * 5 * (1 - u);
    const rx = (u: number): number => 5 + Math.pow(u, 1.35) * 100 + Math.sin(u * Math.PI) * 14;
    c.save();
    c.scale(0.6 + 0.4 * a, a);
    c.lineCap = 'round';

    // Клубы пыли у хвостика.
    for (let i = 0; i < 10; i++)
    {
        const u = (time * 2 + i / 10) % 1;
        const d = (i % 2 ? 1 : -1) * (8 + u * 84);
        fillE(c, d, -6 - Math.sin(u * 3) * 16, 18 * (1 - u) + 4, 14 * (1 - u) + 3, hexA(i % 3 ? '#F0DDB6' : '#D9B67E', 0.95 - u * 0.9));
    }

    // Задние половины витков — видны по краям, делают вихрь рыхлым.
    for (let i = 1; i < N; i++)
    {
        const u = i / N;
        c.strokeStyle = '#C08F52';
        c.lineWidth = 7 + u * 10;
        c.beginPath();
        c.ellipse(cx(u), -u * HH, rx(u) + 7, 6 + u * 15, -0.1, Math.PI, TAU);
        c.stroke();
    }

    // Тело воронки.
    const g = c.createLinearGradient(-105, 0, 105, 0);
    ([ [ 0, '#C1935A' ], [ 0.3, '#EED3A2' ], [ 0.5, '#FFF1D0' ], [ 0.74, '#E3BE86' ], [ 1, '#B4834A' ] ] as const).forEach(([ o, col ]) => g.addColorStop(o, col));
    c.fillStyle = g;
    c.beginPath();

    for (let i = 0; i <= 36; i++)
    {
        const u = i / 36;
        c.lineTo(cx(u) - rx(u) - Math.sin(u * 34 - time * 14) * 4 * u, -u * HH);
    }

    // Шапка из завитков вместо ровного края.
    const top = cx(1), R = rx(1);

    for (let i = 0; i < 4; i++)
    {
        const x0 = top - R + i * R / 2, hgt = 26 + Math.sin(time * 12 + i * 1.8) * 9;
        c.bezierCurveTo(x0 + 2, -HH - hgt, x0 + R / 2 - 4, -HH - hgt, x0 + R / 2, -HH + 3);
    }

    for (let i = 36; i >= 0; i--)
    {
        const u = i / 36;
        c.lineTo(cx(u) + rx(u) + Math.sin(u * 34 - time * 14 + 2) * 4 * u, -u * HH);
    }

    c.closePath();
    c.fill();

    // Передние витки: наклонные мазки, светлый бежит за тёмным.
    for (let i = 1; i <= N; i++)
    {
        const u = (i - 0.3) / N;
        const y = -u * HH, r = rx(u), ry = 7 + u * 16;
        const ph = (time * 2.6 + i * 0.31) % 1;
        c.strokeStyle = 'rgba(160,108,54,.6)';
        c.lineWidth = 2.5 + u * 4.5;
        c.beginPath();
        c.ellipse(cx(u), y, r, ry, -0.12, 0.15, Math.PI * 0.94);
        c.stroke();
        const s0 = Math.PI * (1.15 - ph * 1.3);
        const e0 = Math.max(0.1, s0 - 0.95), e1 = Math.min(Math.PI - 0.1, s0);

        if (e1 > e0)
        {
            c.strokeStyle = '#FFFBEC';
            c.lineWidth = 4 + u * 8;
            c.beginPath();
            c.ellipse(cx(u), y - 5 - u * 4, r * 0.96, ry, -0.12, e0, e1);
            c.stroke();
        }
    }

    // Завиток-спираль на макушке.
    c.strokeStyle = '#B4834A';
    c.lineWidth = 6;
    c.beginPath();

    for (let i = 0; i <= 26; i++)
    {
        const an = i / 26 * TAU * 1.6 - time * 12;
        const q = i / 26;
        c.lineTo(top + Math.cos(an) * R * 0.62 * q, -HH + 4 + Math.sin(an) * 13 * q);
    }

    c.stroke();

    // Штрихи ветра снаружи.
    for (let i = 0; i < 5; i++)
    {
        const u = 0.25 + i * 0.17, side = i % 2 ? 1 : -1;
        const q = (time * 3 + i * 0.3) % 1;
        c.strokeStyle = `rgba(255,248,228,${0.95 * (1 - q)})`;
        c.lineWidth = 6;
        c.beginPath();
        c.ellipse(cx(u), -u * HH, rx(u) + 24 + q * 16, 15 + u * 12, -0.1, side > 0 ? -0.5 : Math.PI - 0.5, side > 0 ? 0.5 : Math.PI + 0.5);
        c.stroke();
    }

    // Мелькают мордочка-лапки, листик и звёзды — как в старых мультиках.
    ([ [ 0, 0.7, 'paw' ], [ 2.1, 0.45, 'star' ], [ 4.1, 0.92, 'star' ], [ 5.2, 0.36, 'paw' ], [ 3.2, 0.6, 'leaf' ] ] as const).forEach(([ off, u, kind ]) =>
    {
        const an = time * 11 + off;

        if (Math.sin(an) < -0.25)
        {
            return;
        }

        const x = cx(u) + Math.cos(an) * (rx(u) + 12), y = -u * HH + Math.sin(an) * 14;

        if (kind === 'paw')
        {
            fillE(c, x, y + 3, 17, 16, '#1CA888');
            fillE(c, x, y, 17, 16, '#3BDDB0');
            paw(c, x, y, 13, '#B8F7E4');
        }
        else if (kind === 'leaf')
        {
            leaf(c, x, y, 1.5);
        }
        else
        {
            star(c, x, y, 16);
            c.strokeStyle = '#B8741A';
            c.lineWidth = 5;
            c.stroke();
            c.fillStyle = '#FFD23A';
            c.fill();
        }
    });
    c.restore();
}

export const RAIN = [ '#FF4D6D', '#FFB13B', '#FFE14A', '#3BDDB0', '#3B9BFF', '#B36BFF' ];

/** Радужный бриллиант, центр в (0, 0). */
export function drawGem (c: Ctx, r: number, time: number): void
{
    const top = -r * 0.62, mid = -r * 0.14, bot = r * 0.95;
    const X = [ -1, -0.5, 0, 0.5, 1 ].map((v) => v * r);
    const col = (i: number): string => RAIN[(i + 60) % 6];
    const tri = (pts: readonly Pt[], f: string): void =>
    {
        c.fillStyle = f;
        c.beginPath();
        pts.forEach(([ x, y ]) => c.lineTo(x, y));
        c.closePath();
        c.fill();
        c.strokeStyle = f;
        c.lineWidth = 0.8;
        c.stroke();
    };
    c.save();
    c.lineJoin = 'round';
    // Обводка.
    c.strokeStyle = INK;
    c.lineWidth = r * 0.26;
    c.beginPath();
    [ [ X[1] * 1.2, top ], [ X[3] * 1.2, top ], [ X[4], mid ], [ 0, bot ], [ X[0], mid ] ].forEach(([ x, y ]) => c.lineTo(x, y));
    c.closePath();
    c.stroke();
    for (let i = 0; i < 4; i++)
    {
        tri([ [ X[i], mid ], [ X[i + 1], mid ], [ 0, bot ] ], col(i));
    }
    tri([ [ X[0], mid ], [ X[1] * 1.2, top ], [ X[1], mid ] ], col(5));
    tri([ [ X[1], mid ], [ X[1] * 1.2, top ], [ 0, top ] ], '#FFFFFF');
    tri([ [ X[1], mid ], [ 0, top ], [ X[3], mid ] ], col(4));
    tri([ [ X[3], mid ], [ 0, top ], [ X[3] * 1.2, top ] ], '#FFE9F4');
    tri([ [ X[3], mid ], [ X[3] * 1.2, top ], [ X[4], mid ] ], col(3));
    // Бегущий блик.
    const u = (time * 0.7) % 1.6;
    c.beginPath();
    [ [ X[1] * 1.2, top ], [ X[3] * 1.2, top ], [ X[4], mid ], [ 0, bot ], [ X[0], mid ] ].forEach(([ x, y ]) => c.lineTo(x, y));
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.rotate(0.5);
    c.fillRect(-r * 1.6 + u * r * 2.6, -r * 2, r * 0.3, r * 4);
    c.restore();
    sparkle(c, r * 0.95, -r * 0.75, r * 0.42, '#FFFFFF', 0.5 + 0.5 * Math.sin(time * 6));
}


const fit = (k: number, x: number, y: number, f: Icon): Icon => (c, t) =>
{
    c.save();
    c.translate(x, y);
    c.scale(k, k);
    f(c, t);
    c.restore();
};
const ICON: Readonly<Record<SurpriseIcon, Icon>> = {
    sub: fit(0.42, 2, 34, (c, t) => drawSub(c, t, plainBear)),
    igloo: fit(0.44, 0, 34, (c, t) => drawIgloo(c, t, plainBear)),
    heli: fit(0.42, 12, 20, (c, t) => drawHeli(c, t)),
    vacuum: fit(0.47, 14, 34, (c, t) => drawVacuum(c, t, -72, 4, 0)),
    alien: fit(0.5, -2, 42, (c, t) => drawAlien(c, t)),
    dog: fit(0.56, -6, 38, (c, t) => drawDog(c, t)),
    gem: (c, t) => { c.save(); c.translate(0, -5); drawGem(c, 40, t); c.restore(); },
    // Протечка: злючая капля с фитилём-обратным отсчётом (кольцо рисует плитка).
    leak (c)
    {
        c.save();
        c.translate(0, 4);
        const drop = () => { c.beginPath(); c.moveTo(0, -44); c.bezierCurveTo(12, -22, 33, -8, 33, 12); c.arc(0, 12, 33, 0, Math.PI); c.bezierCurveTo(-33, -8, -12, -22, 0, -44); };
        c.save();
        c.translate(0, 4);
        drop();
        c.fillStyle = '#0D5E9E';
        c.fill();
        c.restore();
        drop();
        c.fillStyle = '#4FC3F7';
        c.fill();
        fillE(c, -16, 0, 5, 10, 'rgba(255,255,255,.7)', 0.4);
        eye(c, -10, 11, 6);
        eye(c, 12, 11, 6);
        line(c, INK, 4.5, [ [ -20, -1 ], [ -5, 4 ] ]);
        line(c, INK, 4.5, [ [ 22, -1 ], [ 7, 4 ] ]);
        c.strokeStyle = INK;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(1, 33, 8, 1.2 * Math.PI, 1.8 * Math.PI);
        c.stroke();
        c.restore();
    },
    // Липучка: розовая жвачка с сонными глазами.
    sticky (c)
    {
        ([ [ '#B82E78', 4 ], [ '#FF7AB8', 0 ] ] as const).forEach(([ col, d ]) =>
        {
            c.fillStyle = col;
            c.beginPath();
            c.moveTo(-42, -16 + d);
            c.bezierCurveTo(-40, -44 + d, 40, -44 + d, 42, -14 + d);
            c.bezierCurveTo(44, 6 + d, 34, 6 + d, 34, 22 + d);
            c.bezierCurveTo(34, 34 + d, 20, 34 + d, 20, 20 + d);
            c.bezierCurveTo(20, 8 + d, 8, 10 + d, 8, 26 + d);
            c.bezierCurveTo(8, 46 + d, -10, 46 + d, -10, 28 + d);
            c.bezierCurveTo(-10, 12 + d, -20, 8 + d, -22, 18 + d);
            c.bezierCurveTo(-26, 32 + d, -38, 26 + d, -36, 12 + d);
            c.bezierCurveTo(-36, 2 + d, -44, 0 + d, -42, -16 + d);
            c.fill();
        });
        fillE(c, -20, -27, 12, 5, 'rgba(255,255,255,.7)', -0.3);
        [ -12, 14 ].forEach((x) => { eye(c, x, -10, 6.5); c.fillStyle = '#E0559A'; c.fillRect(x - 8, -19, 16, 8); });
        fillE(c, 1, 2, 5, 4, INK);
    },
    // Хулиган: рогатый фиолетовый вихрастик с ухмылкой, меняет соседей местами.
    bully (c)
    {
        [ -1, 1 ].forEach((s) => { c.fillStyle = '#FFD23A'; c.beginPath(); c.moveTo(s * 14, -26); c.quadraticCurveTo(s * 34, -30, s * 32, -48); c.quadraticCurveTo(s * 44, -24, s * 28, -14); c.fill(); });
        fillE(c, 0, 8, 35, 32, '#B8430E');
        fillE(c, 0, 3, 35, 32, '#FF8A3A');
        fillE(c, -15, -15, 9, 5, 'rgba(255,255,255,.6)', -0.5);
        eye(c, -12, 0, 7);
        eye(c, 13, 0, 7);
        line(c, INK, 5, [ [ -24, -13 ], [ -6, -6 ] ]);
        line(c, INK, 5, [ [ 25, -13 ], [ 7, -6 ] ]);
        c.fillStyle = INK;
        c.beginPath();
        c.arc(1, 10, 15, 0.05, Math.PI - 0.25);
        c.fill();
        c.fillStyle = '#FFFFFF';
        c.fillRect(-4, 11, 9, 7);
    }
};

/** На значке внутри подлодки и иглу мишка всегда в одном и том же образе (рисунок маленький, костюма уровня не видно). */
function plainBear (c: Ctx, x: number, y: number, s: number): void
{
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    drawHeroFigure(c, 'astronaut', 'calm');
    c.restore();
}

const HELPER_ICON: Readonly<Record<WorldId, SurpriseIcon>> = { water: 'sub', lava: 'dog', sand: 'vacuum', snow: 'igloo', vines: 'heli', air: 'alien' };
/** Центр и радиус шарика-капсулы в текстуре фишки: по нему BoardView рисует фитиль протечки. */
export const CAPSULE = { x: 64, y: 57, r: 50 } as const;

/** Плитка-сюрприз «Капсула»: цветное желе, стеклянный шарик с предметом, значок цвета в углу. Размер — как у фишки. */
export function drawSurpriseTile (c: Ctx, kind: SurpriseKind, color: number, world: WorldId): void
{
    c.save();
    c.translate(TILE_TEXTURE_SIZE / 2, TILE_TEXTURE_SIZE / 2);

    if (kind === 'rainbow')
    {
        drawRainbowTile(c);
        c.restore();

        return;
    }

    const bad = kind !== 'helper';
    const base = css(TILE_PALETTE[color].base);
    const dark = css(TILE_PALETTE[color].dark);
    c.fillStyle = dark;
    rr(c, -62, -46, 124, 108, 33);
    c.fill();
    c.fillStyle = base;
    rr(c, -62, -62, 124, 109, 33);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.35)';
    c.lineWidth = 5;
    rr(c, -55, -56, 110, 97, 27);
    c.stroke();

    const cy = CAPSULE.y - TILE_TEXTURE_SIZE / 2;
    const r = CAPSULE.r;
    fillE(c, 0, cy + 5, r + 1, r + 1, hexA(dark, 0.9));
    c.fillStyle = rad(c, -10, cy - 14, 6, 56, bad ? [ [ 0, '#6A4A7A' ], [ 1, '#2A1738' ] ] : [ [ 0, '#FFFFFF' ], [ 1, '#CFF3FF' ] ]);
    c.beginPath();
    c.arc(0, cy, r, 0, TAU);
    c.fill();
    c.save();
    c.beginPath();
    c.arc(0, cy, r, 0, TAU);
    c.clip();
    c.translate(0, cy);
    c.scale(0.86, 0.86);
    ICON[kind === 'helper' ? HELPER_ICON[world] : kind](c, 0.6);
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,.9)';
    c.lineWidth = 6;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, cy, r - 9, -2.75, -2.05);
    c.stroke();

    // Значок цвета: по нему понятно, с чем собирать.
    c.translate(43, 41);
    c.scale(48 / TILE_TEXTURE_SIZE, 48 / TILE_TEXTURE_SIZE);
    c.translate(-TILE_TEXTURE_SIZE / 2, -TILE_TEXTURE_SIZE / 2);
    drawTile(c, color);
    c.restore();
}

function drawRainbowTile (c: Ctx): void
{
    c.fillStyle = INK;
    rr(c, -62, -46, 124, 108, 33);
    c.fill();
    const g = c.createLinearGradient(-62, -62, 62, 47);
    RAIN.forEach((col, i) => g.addColorStop(i / 5, col));
    c.fillStyle = g;
    rr(c, -62, -62, 124, 109, 33);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)';
    c.lineWidth = 5;
    rr(c, -55, -56, 110, 97, 27);
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.4)';
    rr(c, -46, -51, 92, 26, 13);
    c.fill();
    c.translate(0, -2);
    drawGem(c, 37, 0.1);
}

/** Радужные лучи за бриллиантом: центр текстуры size×size. */
export function drawGemRays (c: Ctx, size: number): void
{
    const r = size / 2;

    for (let i = 0; i < 12; i++)
    {
        const a = i / 12 * TAU;
        c.fillStyle = rad(c, r, r, r * 0.12, r, [ [ 0, hexA(RAIN[i % 6], 0.9) ], [ 1, hexA(RAIN[i % 6], 0) ] ]);
        c.beginPath();
        c.moveTo(r, r);
        c.lineTo(r + Math.cos(a - 0.14) * r, r + Math.sin(a - 0.14) * r);
        c.lineTo(r + Math.cos(a + 0.14) * r, r + Math.sin(a + 0.14) * r);
        c.fill();
    }
}

/** Прохладная дымка по краям сцены: время стоит. */
export function drawFreezeHaze (c: Ctx, size: number): void
{
    const r = size / 2;
    c.fillStyle = rad(c, r, r, r * 0.55, r * 1.35, [ [ 0, 'rgba(190,240,255,0)' ], [ 1, 'rgba(190,240,255,.85)' ] ]);
    c.fillRect(0, 0, size, size);
}
