import type { HeroOutfit } from '../../core/level';
import { drawHeroFigure } from './heroArt';
import type { Ctx } from './heroKit';
import { TAU } from './heroKit';

/**
 * Нижнее меню «Желейная полка» (макет design-demos/tabbar.html, вариант А): желейные кубики-значки вкладок,
 * мягкое свечение под активной вкладкой, лучи фона экранов вкладок, миниатюры гардероба.
 * Значки свои (сумка со звездой, голова Лапкинса, кусочек коврика-карты, лапка с молнией, два мишки с сердечком).
 */

export type TabId = 'shop' | 'hero' | 'world' | 'talents' | 'social';

/** Вкладки слева направо. */
export const TAB_IDS: readonly TabId[] = [ 'shop', 'hero', 'world', 'talents', 'social' ];

const INK = '#0B2E33';
const CREAM = '#FFF3DA';
const MINT = '#3BDDB0';
const MINT_D = '#1BA584';

/** Цвета кубиков вкладок: лицо, толщина. */
export const TAB_COLORS: Readonly<Record<TabId, readonly [ string, string ]>> = {
    shop: [ '#FFC93A', '#D4860E' ],
    hero: [ MINT, MINT_D ],
    world: [ '#2F8CFF', '#1A55C4' ],
    talents: [ '#A65CFF', '#6A2ED0' ],
    social: [ '#FF5468', '#C42446' ]
};

/** Текстура кубика вкладки (в размере активной вкладки; неактивные — уменьшенные). */
export const TAB_TEX = {
    size: 150,
    /** Центр лица кубика в текстуре. */
    cx: 75,
    cy: 68,
    faceW: 124,
    faceH: 116,
    r: 36,
    th: 11,
    outline: 5,
    /** Масштаб значка (значки нарисованы в единицах ±28). */
    icon: 2.2
} as const;

function rr (c: Ctx, x: number, y: number, w: number, h: number, r: number): void
{
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
}

function starPath (c: Ctx, x: number, y: number, r: number, ri = r * 0.45): void
{
    c.beginPath();

    for (let i = 0; i < 10; i++)
    {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const k = i % 2 ? ri : r;
        c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
    }

    c.closePath();
}

/** Желейная плашка: контур, толщина, лицо, блик (как кнопки игры). */
function jellyBox (c: Ctx, x: number, y: number, w: number, h: number, r: number, face: string, dark: string, th: number, outline: number): void
{
    rr(c, x - outline, y - outline, w + outline * 2, h + th + outline * 2, r + outline);
    c.fillStyle = INK;
    c.fill();
    rr(c, x, y + th, w, h, r);
    c.fillStyle = dark;
    c.fill();
    rr(c, x, y, w, h, r);
    c.fillStyle = face;
    c.fill();
    c.save();
    rr(c, x, y, w, h, r);
    c.clip();
    c.fillStyle = 'rgba(255,255,255,.3)';
    rr(c, x + r * 0.5, y + 6, w - r, Math.max(6, h * 0.16), h * 0.08);
    c.fill();
    c.restore();
}

// ---------- значки ----------

/** Сумка со звездой. */
function iconShop (c: Ctx): void
{
    c.lineJoin = 'round';
    c.lineWidth = 6;
    c.strokeStyle = INK;
    c.beginPath();
    c.arc(0, -8, 11, Math.PI, 0);
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = MINT_D;
    c.beginPath();
    c.arc(0, -8, 11, Math.PI, 0);
    c.stroke();
    const bag = (): void =>
    {
        c.beginPath();
        c.moveTo(-19, -9);
        c.lineTo(19, -9);
        c.lineTo(16, 20);
        c.quadraticCurveTo(0, 24, -16, 20);
        c.closePath();
    };
    bag();
    c.lineWidth = 6;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = '#FFC93A';
    c.fill();
    c.fillStyle = '#D4860E';
    c.beginPath();
    c.moveTo(-17, 13);
    c.lineTo(17, 13);
    c.lineTo(16, 20);
    c.quadraticCurveTo(0, 24, -16, 20);
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)';
    rr(c, -15, -6, 30, 4, 2);
    c.fill();
    starPath(c, 0, 4, 8.5);
    c.fillStyle = CREAM;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = INK;
    c.stroke();
}

/** Голова Лапкинса в кружке (настоящий рисунок мишки). */
function iconHero (c: Ctx, outfit: HeroOutfit): void
{
    c.beginPath();
    c.arc(0, 2, 24, 0, TAU);
    c.fillStyle = '#CFF7EA';
    c.fill();
    c.save();
    c.clip();
    c.translate(0, 60);
    c.scale(0.42, 0.42);
    drawHeroFigure(c, outfit, 'calm');
    c.restore();
    c.beginPath();
    c.arc(0, 2, 24, 0, TAU);
    c.lineWidth = 3.5;
    c.strokeStyle = INK;
    c.stroke();
}

/** Мир: кусочек коврика-карты с мятной дорожкой, узлом и флажком. */
function iconWorld (c: Ctx): void
{
    c.rotate(-0.12);
    rr(c, -21, -19, 42, 40, 9);
    c.strokeStyle = INK;
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = '#FFD7B0';
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.beginPath();
    c.arc(-21, 0, 5, -Math.PI / 2, Math.PI / 2);
    c.fill();
    c.lineCap = 'round';
    c.strokeStyle = MINT_D;
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(-14, 18);
    c.bezierCurveTo(-18, 2, 14, 6, 8, -12);
    c.stroke();
    c.strokeStyle = MINT;
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = '#FF9A2E';
    c.strokeStyle = INK;
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(-8, 8, 5.5, 0, TAU);
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(8, -12);
    c.lineTo(8, -27);
    c.stroke();
    c.fillStyle = '#FF5468';
    c.beginPath();
    c.moveTo(8, -27);
    c.lineTo(20, -23);
    c.lineTo(8, -19);
    c.closePath();
    c.fill();
    c.stroke();
}

/** Таланты: лапка с молнией (как супер-приём «Лапка-батарейка»). */
function iconTalents (c: Ctx): void
{
    const pads: readonly (readonly [ number, number, number, number ])[] = [ [ -14, -10, 6, 7.5 ], [ -5, -18, 6, 7.5 ], [ 6, -18, 6, 7.5 ], [ 15, -10, 6, 7.5 ], [ 0, 6, 15, 13 ] ];
    const pad = ([ x, y, rx, ry ]: readonly [ number, number, number, number ]): void =>
    {
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, TAU);
    };
    c.lineWidth = 6;
    c.strokeStyle = INK;
    pads.forEach((p) => { pad(p); c.stroke(); });
    c.fillStyle = '#A65CFF';
    pads.forEach((p) => { pad(p); c.fill(); });
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.beginPath();
    c.ellipse(-5, 0, 6, 3.5, -0.4, 0, TAU);
    c.fill();
    c.beginPath();
    c.moveTo(3, -4);
    c.lineTo(-7, 9);
    c.lineTo(0, 9);
    c.lineTo(-3, 19);
    c.lineTo(8, 4);
    c.lineTo(1, 4);
    c.closePath();
    c.fillStyle = '#FFE27A';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = INK;
    c.stroke();
}

/** Общение: два мишки-кружка и сердечко в облачке. */
function iconSocial (c: Ctx): void
{
    const head = (x: number, y: number, r: number, col: string): void =>
    {
        c.lineWidth = 5;
        c.strokeStyle = INK;
        [ -1, 1 ].forEach((k) =>
        {
            c.beginPath();
            c.arc(x + k * r * 0.72, y - r * 0.72, r * 0.36, 0, TAU);
            c.stroke();
            c.fillStyle = col;
            c.fill();
        });
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();
        c.fillStyle = col;
        c.fill();
        c.fillStyle = INK;
        c.beginPath();
        c.arc(x - r * 0.35, y - r * 0.05, r * 0.11, 0, TAU);
        c.arc(x + r * 0.35, y - r * 0.05, r * 0.11, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)';
        c.beginPath();
        c.ellipse(x, y + r * 0.35, r * 0.38, r * 0.26, 0, 0, TAU);
        c.fill();
    };
    head(9, 8, 12, '#FFB08A');
    head(-8, 4, 14, MINT);
    rr(c, 6, -27, 22, 17, 8);
    c.fillStyle = CREAM;
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = INK;
    c.stroke();
    c.fillStyle = '#FF5468';
    c.beginPath();
    c.moveTo(17, -13);
    c.bezierCurveTo(9, -18, 11, -25, 17, -21);
    c.bezierCurveTo(23, -25, 25, -18, 17, -13);
    c.fill();
}

/** Значок вкладки в единицах ±28 с центром в начале координат. */
export function drawTabIcon (c: Ctx, id: TabId, outfit: HeroOutfit): void
{
    c.save();

    switch (id)
    {
        case 'shop': iconShop(c); break;
        case 'hero': iconHero(c, outfit); break;
        case 'world': iconWorld(c); break;
        case 'talents': iconTalents(c); break;
        case 'social': iconSocial(c); break;
    }

    c.restore();
}

/** Желейный кубик вкладки со значком (TAB_TEX.size × TAB_TEX.size). */
export function drawTabTile (c: Ctx, id: TabId, outfit: HeroOutfit): void
{
    const T = TAB_TEX;
    const [ face, dark ] = TAB_COLORS[id];
    jellyBox(c, T.cx - T.faceW / 2, T.cy - T.faceH / 2, T.faceW, T.faceH, T.r, face, dark, T.th, T.outline);
    c.save();
    c.translate(T.cx, T.cy + 2);
    c.scale(T.icon, T.icon);
    drawTabIcon(c, id, outfit);
    c.restore();
}

/** Мягкое белое свечение (64×64). */
export function drawTabGlow (c: Ctx): void
{
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.45, 'rgba(255,255,255,.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
}

/** Лучи-«солнышко» фона экранов вкладок (белые, 256×256, центр посередине). */
export function drawTabRays (c: Ctx): void
{
    const n = 14;
    c.translate(128, 128);
    c.fillStyle = '#FFFFFF';

    for (let i = 0; i < n; i++)
    {
        const a = (i / n) * TAU;
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 128, a - 0.085, a + 0.085);
        c.closePath();
        c.fill();
    }
}

// ---------- гардероб ----------

/** Ряд миниатюр гардероба: 5 ячеек, шаг step, ячейка cell×cellH. */
export const WARDROBE_ROW = { step: 132, cellW: 118, cellH: 124, r: 30 } as const;

/**
 * Миниатюры образов одного мира поверх ячеек: открытые — мишка по пояс в ячейке, закрытые — силуэт и замок.
 * Размер холста: step·5 × cellH.
 */
export function drawWardrobeRow (c: Ctx, outfits: readonly HeroOutfit[], unlocked: readonly boolean[]): void
{
    const W = WARDROBE_ROW;
    const inset = 7;

    outfits.forEach((outfit, i) =>
    {
        const cx = W.step * i + W.step / 2;
        const x = cx - W.cellW / 2 + inset;
        const y = inset;
        const w = W.cellW - inset * 2;
        const h = W.cellH - inset * 2 - 4;
        c.save();
        rr(c, x, y, w, h, W.r - inset);
        c.clip();
        // Голова и плечи в ячейке: ступни ниже ячейки.
        c.translate(cx, W.cellH + 36);
        c.scale(0.8, 0.8);

        if (unlocked[i])
        {
            drawHeroFigure(c, outfit, 'calm');
        }
        else
        {
            // Силуэт: тот же мишка, залитый однотонно.
            c.globalAlpha = 0.22;
            drawHeroFigure(c, outfit, 'calm');
        }

        c.restore();

        if (!unlocked[i])
        {
            c.fillStyle = 'rgba(11,46,51,.28)';
            rr(c, x, y, w, h, W.r - inset);
            c.fill();
            drawLock(c, cx, W.cellH / 2 - 2);
        }
    });
}

function drawLock (c: Ctx, x: number, y: number): void
{
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(x, y, 30, 0, TAU);
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    c.arc(x, y - 5, 10, Math.PI, 0);
    c.stroke();
    c.fillStyle = INK;
    rr(c, x - 15, y - 5, 30, 22, 5);
    c.fill();
    c.fillStyle = CREAM;
    c.beginPath();
    c.arc(x, y + 5, 3.5, 0, TAU);
    c.fill();
}

/** Крупный мишка гардероба (холст WARDROBE_BEAR, ступни внизу посередине). */
export const WARDROBE_BEAR = { width: 320, height: 340, footY: 318, scale: 1.3 } as const;

export function drawWardrobeBear (c: Ctx, outfit: HeroOutfit): void
{
    const B = WARDROBE_BEAR;
    c.clearRect(0, 0, B.width, B.height);
    c.save();
    c.translate(B.width / 2, B.footY);
    c.scale(B.scale, B.scale);
    drawHeroFigure(c, outfit, 'saved');
    c.restore();
}
