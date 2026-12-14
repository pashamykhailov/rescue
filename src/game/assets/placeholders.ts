import Phaser from 'phaser';
import type { RoomTheme } from '../../config/gameConfig';
import { KING_ART, ROOM, STYLE_COLORS, TILE_PALETTE } from '../../config/gameConfig';

// Ладони короля в панике: прижаты к щекам («один дома»), не машут в сторону огромной цифры.
const PANIC_HAND = { dx: 52, y: 120 } as const;

// Графика, нарисованная кодом. Функции рисуют одну текстуру: простые — в Graphics (Preload «запекает»
// их через generateTexture), фишки и эффекты нового стиля — в Canvas 2D (градиенты, кривые Безье).
// Всё рисуется один раз при загрузке, не каждый кадр. Внешних ассетов нет.

type G = Phaser.GameObjects.Graphics;
type Pt = { x: number; y: number };

export const TILE_TEXTURE_SIZE = 128;

// ---------- вспомогательные фигуры ----------

/** Заливает замкнутый многоугольник (fillPoints в Phaser 4 принимает Vector2). */
function fillPoly (g: G, pts: Pt[]): void
{
    g.fillPoints(pts.map((p) => new Phaser.Math.Vector2(p.x, p.y)), true);
}

function starPoints (cx: number, cy: number, spikes: number, outer: number, inner: number, rotation = -Math.PI / 2): Pt[]
{
    const pts: Pt[] = [];

    for (let i = 0; i < spikes * 2; i++)
    {
        const r = i % 2 === 0 ? outer : inner;
        const a = rotation + (i * Math.PI) / spikes;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }

    return pts;
}

function diamondPoints (cx: number, cy: number, size: number): Pt[]
{
    return [
        { x: cx, y: cy - size },
        { x: cx + size * 0.78, y: cy },
        { x: cx, y: cy + size },
        { x: cx - size * 0.78, y: cy }
    ];
}

function shade (color: number, factor: number): number
{
    const r = Math.min(255, Math.round(((color >> 16) & 0xff) * factor));
    const g = Math.min(255, Math.round(((color >> 8) & 0xff) * factor));
    const b = Math.min(255, Math.round((color & 0xff) * factor));

    return (r << 16) | (g << 8) | b;
}

// ---------- фишки (canvas: градиенты и кривые, которых нет в Graphics) ----------

type Ctx = CanvasRenderingContext2D;

const css = (color: number, alpha = 1): string =>
    `rgba(${(color >> 16) & 0xff},${(color >> 8) & 0xff},${color & 0xff},${alpha})`;

/** Путь скруглённого прямоугольника (свой, чтобы не зависеть от ctx.roundRect). */
function rrectPath (ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void
{
    const rr = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));

    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
}

function circlePath (ctx: Ctx, x: number, y: number, r: number): void
{
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** Контур символа фишки с центром в (0, 0); u — «радиус» символа. Формы как в макете dir-mix. */
function symbolPath (ctx: Ctx, kind: number | 'arrow', u: number): void
{
    ctx.beginPath();

    switch (kind)
    {
        case 0: // сердце
            ctx.moveTo(0, u * 0.92);
            ctx.bezierCurveTo(-u * 1.3, u * 0.05, -u * 0.9, -u * 1.08, 0, -u * 0.42);
            ctx.bezierCurveTo(u * 0.9, -u * 1.08, u * 1.3, u * 0.05, 0, u * 0.92);
            break;
        case 1: // капля
            ctx.moveTo(0, -u * 1.08);
            ctx.bezierCurveTo(u * 0.35, -u * 0.58, u * 0.8, -u * 0.12, u * 0.8, u * 0.3);
            ctx.arc(0, u * 0.3, u * 0.8, 0, Math.PI);
            ctx.bezierCurveTo(-u * 0.8, -u * 0.12, -u * 0.35, -u * 0.58, 0, -u * 1.08);
            break;
        case 2: // треугольник
            ctx.moveTo(0, -u * 0.92);
            ctx.lineTo(u * 0.98, u * 0.74);
            ctx.lineTo(-u * 0.98, u * 0.74);
            break;
        case 3: // звезда
            for (let i = 0; i < 10; i++)
            {
                const a = -Math.PI / 2 + (i * Math.PI) / 5;
                const r = i % 2 ? u * 0.47 : u * 1.05;
                const x = Math.cos(a) * r;
                const y = Math.sin(a) * r + u * 0.06;

                if (i === 0)
                {
                    ctx.moveTo(x, y);
                }
                else
                {
                    ctx.lineTo(x, y);
                }
            }
            break;
        case 'arrow': // двойная стрелка спецфишки-линии
            ctx.moveTo(-u * 1.2, 0);
            ctx.lineTo(-u * 0.5, -u * 0.62);
            ctx.lineTo(-u * 0.5, -u * 0.22);
            ctx.lineTo(u * 0.5, -u * 0.22);
            ctx.lineTo(u * 0.5, -u * 0.62);
            ctx.lineTo(u * 1.2, 0);
            ctx.lineTo(u * 0.5, u * 0.62);
            ctx.lineTo(u * 0.5, u * 0.22);
            ctx.lineTo(-u * 0.5, u * 0.22);
            ctx.lineTo(-u * 0.5, u * 0.62);
            break;
        default: // ромб
            ctx.moveTo(0, -u * 1.02);
            ctx.lineTo(u * 0.8, 0);
            ctx.lineTo(0, u * 1.02);
            ctx.lineTo(-u * 0.8, 0);
    }

    ctx.closePath();
}

/** Сторона фишки внутри текстуры и низ фишки (под ним — 2 px запаса на сглаживание). */
const TILE_S = TILE_TEXTURE_SIZE - 4;
const TILE_BOTTOM = TILE_TEXTURE_SIZE - 2;

/**
 * Желейный леденец как в макете: тёмная «толщина» снизу, грань с градиентом от светлого,
 * светлый внутренний кант, глянцевый блик, искра и белый символ с тёмной тенью.
 */
function drawJelly (ctx: Ctx, color: number, kind: 'plain' | 'row' | 'col'): void
{
    const { base, dark, light } = TILE_PALETTE[color];
    const S = TILE_S;
    const th = Math.round(S * 0.12);
    const faceH = S - th;
    const L = -S / 2;
    const fy = -S;
    const R = S * 0.27;

    ctx.save();
    ctx.translate(TILE_TEXTURE_SIZE / 2, TILE_BOTTOM);

    // Толщина: тёмная подложка, выглядывает снизу грани.
    ctx.fillStyle = css(dark);
    rrectPath(ctx, L, fy + faceH * 0.4, S, -(fy + faceH * 0.4), R);
    ctx.fill();

    // Грань.
    const g = ctx.createLinearGradient(0, fy, 0, fy + faceH);
    g.addColorStop(0, css(light));
    g.addColorStop(0.32, css(base));
    g.addColorStop(1, css(base));
    ctx.fillStyle = g;
    rrectPath(ctx, L, fy, S, faceH, R);
    ctx.fill();

    ctx.save();
    rrectPath(ctx, L, fy, S, faceH, R);
    ctx.clip();
    // Мягкое затемнение низа грани.
    ctx.fillStyle = 'rgba(0,0,0,0.10)';
    ctx.beginPath();
    ctx.ellipse(0, fy + faceH + 2, S * 0.62, faceH * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    if (kind !== 'plain')
    {
        // Полосы вдоль направления очистки.
        ctx.fillStyle = 'rgba(255,255,255,0.28)';

        if (kind === 'row')
        {
            ctx.fillRect(L, fy + faceH * 0.3, S, S * 0.07);
            ctx.fillRect(L, fy + faceH * 0.72, S, S * 0.07);
        }
        else
        {
            ctx.fillRect(-S * 0.26, fy, S * 0.07, faceH);
            ctx.fillRect(S * 0.19, fy, S * 0.07, faceH);
        }
    }

    ctx.restore();

    // Светлый внутренний кант.
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = S * 0.045;
    rrectPath(ctx, L + S * 0.06, fy + S * 0.05, S - S * 0.12, faceH - S * 0.1, R * 0.8);
    ctx.stroke();

    // Глянец и искра.
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    rrectPath(ctx, L + S * 0.13, fy + S * 0.09, S * 0.74, faceH * 0.3, S * 0.14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    circlePath(ctx, L + S * 0.2, fy + S * 0.19, S * 0.055);
    ctx.fill();

    // Символ: тень цвета толщины, затем белый.
    const sym: number | 'arrow' = kind === 'plain' ? color : 'arrow';
    const u = S * (kind === 'plain' ? 0.24 : 0.3);

    ctx.translate(0, fy + faceH * 0.58);

    if (kind === 'col')
    {
        ctx.rotate(Math.PI / 2);
    }

    ctx.lineJoin = 'round';
    const shadowShift = S * 0.045;

    ctx.save();
    // Тень всегда вниз по экрану, даже для повёрнутой стрелки.
    ctx.translate(kind === 'col' ? shadowShift : 0, kind === 'col' ? 0 : shadowShift);
    symbolPath(ctx, sym, u);
    ctx.fillStyle = css(dark);
    ctx.fill();
    ctx.strokeStyle = css(dark);
    ctx.lineWidth = S * 0.07;
    ctx.stroke();
    ctx.restore();

    symbolPath(ctx, sym, u);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = S * 0.05;
    ctx.stroke();

    ctx.restore();
}

export function drawTile (ctx: Ctx, color: number): void
{
    drawJelly(ctx, color, 'plain');
}

/** Линейная спецфишка: полосы и двойная стрелка вдоль направления очистки. */
export function drawLineTile (ctx: Ctx, color: number, orientation: 'row' | 'col'): void
{
    drawJelly(ctx, color, orientation);
}

/** Цветная бомба: тёмный глянцевый шар с точками всех цветов и радужным ореолом. */
export function drawBombTile (ctx: Ctx): void
{
    const S = TILE_S;
    const r = S * 0.43;
    const cx = TILE_TEXTURE_SIZE / 2;
    const cy = TILE_BOTTOM - S / 2 - 4;

    // Ореол из цветов фишек.
    ctx.lineWidth = S * 0.05;
    TILE_PALETTE.forEach((p, i) =>
    {
        const a0 = -Math.PI / 2 + (i * Math.PI * 2) / TILE_PALETTE.length;
        ctx.strokeStyle = css(p.base, 0.55);
        ctx.beginPath();
        ctx.arc(cx, cy, r + S * 0.035, a0, a0 + (Math.PI * 2) / TILE_PALETTE.length);
        ctx.stroke();
    });

    // Тень-толщина и сам шар.
    ctx.fillStyle = '#04070c';
    circlePath(ctx, cx, cy + 5, r);
    ctx.fill();
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.45, r * 0.1, cx, cy, r);
    g.addColorStop(0, '#56617e');
    g.addColorStop(0.55, '#232a3c');
    g.addColorStop(1, '#10141f');
    ctx.fillStyle = g;
    circlePath(ctx, cx, cy, r);
    ctx.fill();

    // Цветные точки по наклонному кольцу: дальние меньше.
    TILE_PALETTE.forEach((p, i) =>
    {
        const a = 0.5 + (i * Math.PI * 2) / TILE_PALETTE.length;
        const px = cx + Math.cos(a) * r * 0.55;
        const py = cy + Math.sin(a) * r * 0.42 + 4;
        const depth = (Math.sin(a) + 1) / 2;
        const pr = S * (0.073 + depth * 0.036);

        ctx.fillStyle = css(p.base);
        circlePath(ctx, px, py, pr);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        circlePath(ctx, px - pr * 0.3, py - pr * 0.35, pr * 0.32);
        ctx.fill();
    });

    // Блик.
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.34, cy - r * 0.5, r * 0.3, r * 0.17, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    circlePath(ctx, cx - r * 0.6, cy - r * 0.22, S * 0.035);
    ctx.fill();
}

/**
 * Слот клетки: белая основа с тёмной полосой сверху (вдавленность). Красится tint-ом в цвет темы,
 * поэтому одна текстура годится для всех миров.
 */
export function drawBoardCell (ctx: Ctx): void
{
    ctx.fillStyle = '#ffffff';
    rrectPath(ctx, 2, 2, 100, 100, 26);
    ctx.fill();
    ctx.save();
    rrectPath(ctx, 2, 2, 100, 100, 26);
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    rrectPath(ctx, 2, 2, 100, 14, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.fillRect(2, 2, 6, 100);
    ctx.restore();
}

/** Рамка выбора: кремовый скруглённый контур с тёмной обводкой — читается на любом цвете. */
export function drawSelectRing (ctx: Ctx): void
{
    const s = TILE_TEXTURE_SIZE;
    const r = TILE_S * 0.3;

    ctx.lineJoin = 'round';
    ctx.strokeStyle = css(STYLE_COLORS.ink, 0.55);
    ctx.lineWidth = 14;
    rrectPath(ctx, 9, 9, s - 18, s - 18, r);
    ctx.stroke();
    ctx.strokeStyle = css(STYLE_COLORS.cream);
    ctx.lineWidth = 8;
    rrectPath(ctx, 9, 9, s - 18, s - 18, r);
    ctx.stroke();
}

/** Размер плашки «−N%». */
export const RELIEF_PILL = { width: 176, height: 86 } as const;

/** Плашка «−N%»: мятное желе с тёмной обводкой и толщиной — читается поверх любых плиток. */
export function drawReliefPill (ctx: Ctx): void
{
    const { width: w } = RELIEF_PILL;
    const faceH = 62;
    const thick = 9;
    const o = 5;

    ctx.fillStyle = css(STYLE_COLORS.ink);
    rrectPath(ctx, 2, 2, w - 4, faceH + thick + o * 2, (faceH + o * 2) / 2);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.mintDark);
    rrectPath(ctx, 2 + o, 2 + o + thick, w - 4 - o * 2, faceH, faceH / 2);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.mint);
    rrectPath(ctx, 2 + o, 2 + o, w - 4 - o * 2, faceH, faceH / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rrectPath(ctx, 2 + o + 18, 2 + o + 6, w - 4 - o * 2 - 36, 14, 7);
    ctx.fill();
}

// ---------- частицы и эффекты ----------

export function drawParticleDot (g: G): void
{
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 8);
}

export function drawParticleBubble (g: G): void
{
    g.lineStyle(3, 0xffffff, 0.9);
    g.strokeCircle(12, 12, 9);
    g.fillStyle(0xffffff, 0.25);
    g.fillCircle(12, 12, 8);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(8, 8, 3);
}

export function drawParticleSpark (g: G): void
{
    g.fillStyle(0xffffff, 0.35);
    g.fillEllipse(8, 14, 16, 28);
    g.fillStyle(0xffffff, 1);
    fillPoly(g, diamondPoints(8, 14, 12));
}

export function drawParticleStar (g: G): void
{
    g.fillStyle(0xffffff, 1);
    fillPoly(g, starPoints(16, 16, 5, 15, 6.5));
}

/** Луч очистки линии: яркий центр, мягкие края по вертикали. */
export function drawBeam (g: G): void
{
    const bands = [ 0.12, 0.25, 0.45, 0.8, 1, 0.8, 0.45, 0.25, 0.12 ];
    const h = 64 / bands.length;

    bands.forEach((alpha, i) =>
    {
        g.fillStyle(0xffffff, alpha);
        g.fillRect(0, i * h, 64, h + 0.5);
    });
}

// ---------- король (canvas, стиль игрушки из макета dir-mix / dir-1) ----------

export type KingMood = 'calm' | 'panic' | 'saved';

const K = {
    skin: '#F2C79B', skinD: '#D99F72', robe: '#2FB79A', robeD: '#1F8771', robeL: '#6FDCC0', trim: '#FAF3E3',
    crown: '#D3DCE8', crownD: '#97A4B8', gem: '#5EF2C8', must: '#C8642A', mustD: '#9A4518', ink: '#2A1B14'
} as const;

function ellPath (ctx: Ctx, x: number, y: number, rx: number, ry: number): void
{
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function starPath (ctx: Ctx, x: number, y: number, r: number): void
{
    ctx.beginPath();

    for (let i = 0; i < 10; i++)
    {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? r * 0.46 : r;
        const px = x + Math.cos(a) * rr;
        const py = y + Math.sin(a) * rr;

        if (i === 0)
        {
            ctx.moveTo(px, py);
        }
        else
        {
            ctx.lineTo(px, py);
        }
    }

    ctx.closePath();
}

function sweatDropPath (ctx: Ctx, x: number, y: number, r: number): void
{
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.5);
    ctx.bezierCurveTo(x + r * 0.4, y - r * 0.8, x + r, y - r * 0.2, x + r, y + r * 0.2);
    ctx.arc(x, y + r * 0.2, r, 0, Math.PI);
    ctx.bezierCurveTo(x - r, y - r * 0.2, x - r * 0.4, y - r * 0.8, x, y - r * 1.5);
}

/**
 * Король-игрушка собственного дизайна: круглый, в мятной мантии, в круглых очках, с рыжими
 * закрученными усами и серебряной короной с тремя зубцами. Без бороды.
 * Рисуется в координатах 200×260 с масштабом KING_ART.width / 200 (чёткость при увеличении).
 */
export function drawKing (ctx: Ctx, mood: KingMood): void
{
    ctx.save();
    ctx.scale(KING_ART.width / 200, KING_ART.height / 260);

    const cx = 100;
    const headY = 96;
    const panic = mood === 'panic';
    const saved = mood === 'saved';

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Ботинки.
    ctx.fillStyle = K.ink;
    ellPath(ctx, cx - 26, 250, 21, 10);
    ctx.fill();
    ellPath(ctx, cx + 26, 250, 21, 10);
    ctx.fill();

    // Руки: внизу (спокоен), ладони у щёк (паника — сами ладони рисуются поверх головы), разведены (спасён).
    const arm = (side: -1 | 1) =>
    {
        let hx: number;
        let hy: number;

        if (panic)
        {
            hx = cx + side * PANIC_HAND.dx;
            hy = PANIC_HAND.y;
        }
        else if (saved)
        {
            hx = cx + side * 74;
            hy = 120 + side * 4;
        }
        else
        {
            hx = cx + side * 66;
            hy = 214;
        }

        ctx.strokeStyle = K.robeD;
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(cx + side * 48, 182);
        ctx.lineTo(hx, hy);
        ctx.stroke();

        if (!panic)
        {
            drawHand(hx, hy);
        }
    };

    const drawHand = (hx: number, hy: number) =>
    {
        ctx.fillStyle = K.skinD;
        circlePath(ctx, hx, hy + 2.5, 13);
        ctx.fill();
        ctx.fillStyle = K.skin;
        circlePath(ctx, hx, hy, 13);
        ctx.fill();
    };

    arm(-1);
    arm(1);

    // Мантия с толщиной и бликом.
    ctx.fillStyle = K.robeD;
    ellPath(ctx, cx, 202, 67, 57);
    ctx.fill();
    ctx.fillStyle = K.robe;
    ellPath(ctx, cx, 194, 62, 52);
    ctx.fill();
    ctx.fillStyle = css(0x6fdcc0, 0.55);
    ellPath(ctx, cx - 26, 176, 16, 10);
    ctx.fill();

    // Меховая оторочка с хвостиками.
    ctx.fillStyle = K.trim;
    rrectPath(ctx, cx - 9, 150, 18, 94, 8);
    ctx.fill();
    ellPath(ctx, cx, 150, 52, 13);
    ctx.fill();
    ctx.fillStyle = K.ink;
    [ -34, -12, 12, 34 ].forEach((dx) => ctx.fillRect(cx + dx - 2, 146, 4, 8));
    ctx.fillRect(cx - 2, 186, 4, 8);
    ctx.fillRect(cx - 2, 214, 4, 8);

    // Пуговицы-самоцветы.
    ctx.fillStyle = K.gem;
    circlePath(ctx, cx + 24, 186, 5);
    ctx.fill();
    circlePath(ctx, cx + 24, 210, 5);
    ctx.fill();

    // Голова с тенью снизу и уши.
    ctx.fillStyle = K.skinD;
    circlePath(ctx, cx, headY + 4, 52);
    ctx.fill();
    ctx.fillStyle = K.skin;
    circlePath(ctx, cx, headY, 52);
    ctx.fill();
    circlePath(ctx, cx - 52, headY + 6, 12);
    ctx.fill();
    circlePath(ctx, cx + 52, headY + 6, 12);
    ctx.fill();

    // Корона: серебряный обод и три зубца, тёмная толщина снизу, блик и мятные камни.
    const crownShape = (dy: number) =>
    {
        rrectPath(ctx, cx - 42, 44 + dy, 84, 20, 6);
        ctx.fill();

        for (const [ x0, xt, x1, yt ] of [ [ -42, -34, -18, 8 ], [ -14, 0, 14, 0 ], [ 18, 34, 42, 8 ] ])
        {
            ctx.beginPath();
            ctx.moveTo(cx + x0, 50 + dy);
            ctx.lineTo(cx + xt, yt + dy);
            ctx.lineTo(cx + x1, 50 + dy);
            ctx.fill();
        }
    };

    ctx.fillStyle = K.crownD;
    crownShape(4);
    ctx.fillStyle = K.crown;
    crownShape(0);
    ctx.fillStyle = 'rgba(255,255,255,.7)';
    rrectPath(ctx, cx - 36, 47, 30, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = K.gem;
    circlePath(ctx, cx, 54, 7);
    ctx.fill();
    circlePath(ctx, cx - 28, 55, 5);
    ctx.fill();
    circlePath(ctx, cx + 28, 55, 5);
    ctx.fill();
    circlePath(ctx, cx, 8, 5);
    ctx.fill();

    // Румянец.
    ctx.fillStyle = `rgba(255,143,143,${panic ? 0.25 : 0.55})`;
    ellPath(ctx, cx - 34, headY + 22, 10, 6);
    ctx.fill();
    ellPath(ctx, cx + 34, headY + 22, 10, 6);
    ctx.fill();

    // Глаза за круглыми очками.
    const eyeY = headY - 6;

    if (saved)
    {
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(cx - 20, eyeY + 6, 9, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx + 20, eyeY + 6, 9, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
    }
    else
    {
        if (panic)
        {
            ctx.fillStyle = '#FFFFFF';
            circlePath(ctx, cx - 20, eyeY, 12);
            ctx.fill();
            circlePath(ctx, cx + 20, eyeY, 12);
            ctx.fill();
        }

        const pupil = panic ? 4 : 6;
        ctx.fillStyle = K.ink;
        circlePath(ctx, cx - 20, eyeY, pupil);
        ctx.fill();
        circlePath(ctx, cx + 20, eyeY, pupil);
        ctx.fill();
    }

    ctx.strokeStyle = K.ink;
    ctx.lineWidth = 4;
    circlePath(ctx, cx - 20, eyeY, 16);
    ctx.stroke();
    circlePath(ctx, cx + 20, eyeY, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 4, eyeY);
    ctx.lineTo(cx + 4, eyeY);
    ctx.stroke();

    // Блики на стёклах.
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx - 20, eyeY, 11, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 20, eyeY, 11, Math.PI * 1.15, Math.PI * 1.45);
    ctx.stroke();

    // Брови: при панике подняты домиком.
    ctx.strokeStyle = K.must;
    ctx.lineWidth = 5;
    ctx.beginPath();

    if (panic)
    {
        ctx.moveTo(cx - 34, eyeY - 22);
        ctx.lineTo(cx - 10, eyeY - 31);
        ctx.moveTo(cx + 34, eyeY - 22);
        ctx.lineTo(cx + 10, eyeY - 31);
    }
    else
    {
        ctx.moveTo(cx - 32, eyeY - 25);
        ctx.lineTo(cx - 10, eyeY - 25);
        ctx.moveTo(cx + 32, eyeY - 25);
        ctx.lineTo(cx + 10, eyeY - 25);
    }

    ctx.stroke();

    // Нос.
    ctx.fillStyle = K.skinD;
    circlePath(ctx, cx, headY + 14, 9);
    ctx.fill();

    // Рот.
    const mY = headY + 36;

    if (panic)
    {
        ctx.fillStyle = K.ink;
        ellPath(ctx, cx, mY + 3, 9, 12);
        ctx.fill();
        ctx.fillStyle = '#D9534F';
        ellPath(ctx, cx, mY + 9, 5, 3.5);
        ctx.fill();
    }
    else if (saved)
    {
        ctx.fillStyle = K.ink;
        ctx.beginPath();
        ctx.arc(cx, mY - 4, 15, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#D9534F';
        ellPath(ctx, cx, mY + 6, 6, 3);
        ctx.fill();
    }
    else
    {
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, mY - 6, 10, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
    }

    // Закрученные усы с толщиной.
    ctx.fillStyle = K.mustD;
    ellPath(ctx, cx - 14, headY + 27, 14, 6);
    ctx.fill();
    ellPath(ctx, cx + 14, headY + 27, 14, 6);
    ctx.fill();
    ctx.fillStyle = K.must;
    ellPath(ctx, cx - 14, headY + 24, 14, 6);
    ctx.fill();
    ellPath(ctx, cx + 14, headY + 24, 14, 6);
    ctx.fill();
    ctx.strokeStyle = K.must;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(cx - 31, headY + 18, 6, Math.PI * 0.3, Math.PI * 1.7, true);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 31, headY + 18, 6, Math.PI * 0.7, Math.PI * 2.3, false);
    ctx.stroke();

    // Паника: ладони прижаты к щекам поверх головы — с тёмным контуром и пальцами, чтобы не сливались с лицом.
    if (panic)
    {
        for (const side of [ -1, 1 ])
        {
            const hx = cx + side * PANIC_HAND.dx;
            const hy = PANIC_HAND.y;
            drawHand(hx, hy);
            ctx.strokeStyle = K.skinD;
            ctx.lineWidth = 3;
            circlePath(ctx, hx, hy, 13);
            ctx.stroke();
            ctx.lineWidth = 2.4;
            ctx.beginPath();

            for (const dy of [ -5, 0, 5 ])
            {
                ctx.moveTo(hx - side * 2, hy + dy);
                ctx.lineTo(hx - side * 11, hy + dy - 1);
            }

            ctx.stroke();
        }
    }

    // Детали настроения: капли пота / звёздочки.
    if (panic)
    {
        for (const [ x, y, r ] of [ [ cx + 66, headY - 40, 7 ], [ cx - 70, headY - 26, 6 ], [ cx + 82, headY - 8, 5 ] ])
        {
            ctx.fillStyle = '#8FD3FF';
            sweatDropPath(ctx, x, y, r);
            ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.9)';
            circlePath(ctx, x - 2, y, 2);
            ctx.fill();
        }
    }
    else if (saved)
    {
        for (const [ x, y, r ] of [ [ cx - 82, 40, 12 ], [ cx + 84, 26, 10 ], [ cx + 72, 150, 8 ] ])
        {
            ctx.fillStyle = '#D4860E';
            starPath(ctx, x, y + 2, r);
            ctx.fill();
            ctx.fillStyle = '#FFE066';
            starPath(ctx, x, y, r);
            ctx.fill();
        }
    }

    ctx.restore();
}

// ---------- комната-коробка ----------

/** Текстура рамки комнаты для NineSlice: лицевая грань с дыркой и толщина снизу. */
export const ROOM_FRAME = { width: 160, height: 176, slice: 48, sliceBottom: 64, thickness: 16 } as const;

/** Рамка коробки: толстый скруглённый бортик с толщиной, светлой кромкой и «заклёпками». Центр прозрачный. */
export function drawRoomFrame (ctx: Ctx, theme: RoomTheme): void
{
    const { width: w, thickness: th } = ROOM_FRAME;
    const h = ROOM_FRAME.height - th;
    const fw = ROOM.frameWidth;
    const outerR = 44;
    const innerR = 22;

    const ring = (dy: number, color: string) =>
    {
        ctx.beginPath();
        // Внешний контур и дырка (evenodd вырезает середину).
        const addRR = (x: number, y: number, rw: number, rh: number, r: number) =>
        {
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + rw, y, x + rw, y + rh, r);
            ctx.arcTo(x + rw, y + rh, x, y + rh, r);
            ctx.arcTo(x, y + rh, x, y, r);
            ctx.arcTo(x, y, x + rw, y, r);
            ctx.closePath();
        };
        addRR(0, dy, w, h, outerR);
        addRR(fw, fw, w - fw * 2, h - fw * 2, innerR);
        ctx.fillStyle = color;
        ctx.fill('evenodd');
    };

    ring(th, css(theme.frameDark));
    ring(0, css(theme.frame));

    // Светлая кромка сверху.
    ctx.strokeStyle = css(theme.frameLight);
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(outerR, 2.8);
    ctx.lineTo(w - outerR, 2.8);
    ctx.stroke();

    // Тень внутренней кромки.
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.lineWidth = 5;
    rrectPath(ctx, fw - 1.5, fw - 1.5, w - fw * 2 + 3, h - fw * 2 + 3, innerR + 1);
    ctx.stroke();

    // Заклёпки в углах.
    ctx.fillStyle = 'rgba(255,243,218,.35)';

    for (const [ x, y ] of [ [ 17, 17 ], [ w - 17, 17 ], [ 17, h - 17 ], [ w - 17, h - 17 ] ])
    {
        circlePath(ctx, x, y, 4.6);
        ctx.fill();
    }
}

/** Игрушечный кубик с буквой (на них стоит король). */
export function drawRoomBlock (ctx: Ctx, letter: string, letterColor: string): void
{
    const w = ROOM.blockWidth;
    const h = ROOM.blockHeight;
    const thick = 10;
    const r = 15;

    ctx.fillStyle = css(STYLE_COLORS.creamDark);
    rrectPath(ctx, 0, thick - 1, w, h - thick + 1, r);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.cream);
    rrectPath(ctx, 0, 0, w, h - thick - 1, r);
    ctx.fill();
    ctx.strokeStyle = 'rgba(11,46,51,.12)';
    ctx.lineWidth = 3.5;
    rrectPath(ctx, 7, 7, w - 14, h - thick - 15, 9);
    ctx.stroke();

    ctx.font = `900 37px "Segoe UI Black", "Arial Black", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = letterColor;
    ctx.fillText(letter, w / 2, (h - thick) / 2 + 2);
}

/** Пузырёк в воде: кольцо с бликом. */
export function drawWaterBubble (ctx: Ctx): void
{
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 2.6;
    circlePath(ctx, 12, 12, 9.5);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    circlePath(ctx, 8.6, 8.6, 3);
    ctx.fill();
}

/** Вертикальный градиент «темнее ко дну» для воды (растягивается по высоте). */
export function drawWaterDepth (ctx: Ctx): void
{
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, css(0x1195cc, 0));
    g.addColorStop(1, css(0x1195cc, 0.85));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
}

/** Тень под верхней кромкой стены: белый градиент сверху вниз, цвет и сила — tint и alpha из темы. */
export function drawWallTopShade (ctx: Ctx): void
{
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
}

/** Свет на стене снизу вверх (у поверхности лавы — сильнее). Белый: цвет задаёт tint. */
export function drawWallWash (ctx: Ctx): void
{
    const g = ctx.createLinearGradient(0, 0, 0, 64);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.6, 'rgba(255,255,255,.38)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 64);
}

/** Мягкая тёплая светящаяся точка (уголёк, ореол лампочки). Рисуется в режиме ADD. */
export function drawGlowDot (ctx: Ctx): void
{
    const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,240,180,1)');
    g.addColorStop(0.25, 'rgba(255,190,80,.85)');
    g.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 32, 32);
}

/**
 * Глубина лавы: от прозрачного у поверхности через красный к густому вину у дна (непрозрачно).
 * Растягивается от поверхности до дна — в панике комната не превращается в сплошную оранжевую заливку.
 */
export function drawLavaDepth (ctx: Ctx): void
{
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, 'rgba(255,122,34,0)');
    g.addColorStop(0.3, 'rgba(214,66,30,1)');
    g.addColorStop(0.62, 'rgba(150,34,30,1)');
    g.addColorStop(1, 'rgba(92,18,36,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 128);
}

// ---------- интерфейс: желейные кнопки, узлы карты уровней, значки (меню, пауза, результат) ----------

/**
 * Кнопка-желе для NineSlice — два слоя: «основа» (толщина) и «лицо», которое при нажатии
 * проседает на толщину (макет dir-1: «нажатие = просадка»). Оба слоя в тёмном контуре, как плашка «−N%».
 */
export const JELLY = { size: 96, radius: 30, outline: 4, slice: 34 } as const;

/** Основа кнопки: контур и тёмная толщина (видна под лицом снизу). */
export function drawJellyBase (ctx: Ctx, dark: number): void
{
    const { size: s, radius: r, outline: o } = JELLY;

    ctx.fillStyle = css(STYLE_COLORS.ink);
    rrectPath(ctx, 0, 0, s, s, r);
    ctx.fill();
    ctx.fillStyle = css(dark);
    rrectPath(ctx, o, o, s - o * 2, s - o * 2, r - o);
    ctx.fill();
}

/** Лицо кнопки: контур, цвет, светлая кромка сверху и блик. */
export function drawJellyFace (ctx: Ctx, face: number): void
{
    const { size: s, radius: r, outline: o } = JELLY;

    ctx.fillStyle = css(STYLE_COLORS.ink);
    rrectPath(ctx, 0, 0, s, s, r);
    ctx.fill();
    ctx.fillStyle = css(face);
    rrectPath(ctx, o, o, s - o * 2, s - o * 2, r - o);
    ctx.fill();
    // Чуть темнее к низу лица — объём.
    const g = ctx.createLinearGradient(0, s * 0.45, 0, s - o);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.12)');
    ctx.fillStyle = g;
    rrectPath(ctx, o, o, s - o * 2, s - o * 2, r - o);
    ctx.fill();
    ctx.fillStyle = css(shade(face, 1.12), 1);
    rrectPath(ctx, o + 2, o + 2, s - o * 2 - 4, 6, 3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    rrectPath(ctx, 16, 10, s - 32, 18, 9);
    ctx.fill();
}

/** Узел уровня на карте меню: круглый леденец (лицо + основа, как у кнопки). */
export const LEVEL_NODE = { size: 112, outline: 4, thickness: 12 } as const;

export function drawNodeBase (ctx: Ctx, dark: number): void
{
    const { size: s, outline: o } = LEVEL_NODE;

    ctx.fillStyle = css(STYLE_COLORS.ink);
    circlePath(ctx, s / 2, s / 2, s / 2);
    ctx.fill();
    ctx.fillStyle = css(dark);
    circlePath(ctx, s / 2, s / 2, s / 2 - o);
    ctx.fill();
}

export function drawNodeFace (ctx: Ctx, face: number): void
{
    const { size: s, outline: o } = LEVEL_NODE;
    const c = s / 2;

    ctx.fillStyle = css(STYLE_COLORS.ink);
    circlePath(ctx, c, c, c);
    ctx.fill();
    const g = ctx.createLinearGradient(0, o, 0, s - o);
    g.addColorStop(0, css(shade(face, 1.14)));
    g.addColorStop(0.55, css(face));
    g.addColorStop(1, css(shade(face, 0.86)));
    ctx.fillStyle = g;
    circlePath(ctx, c, c, c - o);
    ctx.fill();
    // Блик-полумесяц сверху.
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ellPath(ctx, c - 8, c - 30, 30, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    circlePath(ctx, c + 30, c - 22, 4.5);
    ctx.fill();
}

/** Замочек закрытого уровня: кремовый, в тёмном контуре. */
export function drawUiLock (ctx: Ctx): void
{
    const ink = css(STYLE_COLORS.ink);
    const cream = css(STYLE_COLORS.cream);

    ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.arc(26, 26, 12, Math.PI, 0);
    ctx.lineTo(38, 32);
    ctx.moveTo(14, 26);
    ctx.lineTo(14, 32);
    ctx.stroke();
    ctx.strokeStyle = cream;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = ink;
    rrectPath(ctx, 3, 28, 46, 32, 10);
    ctx.fill();
    ctx.fillStyle = cream;
    rrectPath(ctx, 7, 32, 38, 24, 7);
    ctx.fill();
    ctx.fillStyle = ink;
    circlePath(ctx, 26, 42, 4.5);
    ctx.fill();
    ctx.fillRect(24, 43, 4, 8);
}

/** Галочка пройденного уровня: мятный кружок с кремовой галочкой, в тёмном контуре. */
export function drawUiCheck (ctx: Ctx): void
{
    ctx.fillStyle = css(STYLE_COLORS.ink);
    circlePath(ctx, 24, 24, 23);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.mint);
    circlePath(ctx, 24, 24, 19);
    ctx.fill();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = css(STYLE_COLORS.ink);
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(14, 25);
    ctx.lineTo(21, 32);
    ctx.lineTo(34, 16);
    ctx.stroke();
    ctx.strokeStyle = css(STYLE_COLORS.cream);
    ctx.lineWidth = 5;
    ctx.stroke();
}

/** Клубок сажи/пара для экрана провала: мягкое белое облачко (красится tint-ом). */
export function drawUiPuff (ctx: Ctx): void
{
    const g = ctx.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 48, 48);
}

// ---------- HUD уровня (макет dir-mix) ----------

/**
 * Желейная плашка HUD для NineSlice: лицевая грань со скруглением, снизу толщина, сверху блик.
 * Растягивается до любого размера (не меньше slice + sliceBottom по высоте).
 */
export const HUD_PILL = { width: 96, height: 96, radius: 28, thickness: 11, slice: 32, sliceBottom: 44 } as const;

export function drawHudPill (ctx: Ctx, face: number, thick: number): void
{
    const { width: w, height: h, radius: r, thickness: th } = HUD_PILL;
    const faceH = h - th;

    ctx.fillStyle = css(thick);
    rrectPath(ctx, 0, th, w, faceH, r);
    ctx.fill();
    ctx.fillStyle = css(face);
    rrectPath(ctx, 0, 0, w, faceH, r);
    ctx.fill();
    // Блик в верхней части лицевой грани.
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    rrectPath(ctx, 14, 7, w - 28, 20, 10);
    ctx.fill();
}

/** Колба-шкала: кремовый капсульный корпус с толщиной и пустой «трубкой» внутри (NineSlice по высоте). */
export const HUD_FLASK = { width: 64, height: 160, wall: 10, thickness: 8, slice: 40, sliceBottom: 48 } as const;

export function drawHudFlask (ctx: Ctx, track: number, dark: number): void
{
    const { width: w, height: h, wall, thickness: th } = HUD_FLASK;
    const bodyH = h - th;

    ctx.fillStyle = css(dark);
    rrectPath(ctx, 0, th, w, bodyH, w / 2);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.cream);
    rrectPath(ctx, 0, 0, w, bodyH, w / 2);
    ctx.fill();
    ctx.fillStyle = css(track);
    rrectPath(ctx, wall, wall, w - wall * 2, bodyH - wall * 2, (w - wall * 2) / 2);
    ctx.fill();
}

/** Секундомер для плашки таймера: белый, красится tint-ом (тёмный на креме, кремовый на тревожной плашке). */
export function drawHudStopwatch (ctx: Ctx): void
{
    ctx.strokeStyle = '#FFFFFF';
    ctx.fillStyle = '#FFFFFF';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    circlePath(ctx, 24, 28, 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(24, 28);
    ctx.lineTo(24, 18);
    ctx.moveTo(24, 28);
    ctx.lineTo(32, 32);
    ctx.stroke();
    rrectPath(ctx, 18, 2, 12, 6, 3);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(38, 12);
    ctx.lineTo(41, 9);
    ctx.stroke();
}

/** Значок паузы: две тёмные полоски (кремовая плашка под ними — HUD_PILL). */
export function drawHudPauseBars (ctx: Ctx): void
{
    ctx.fillStyle = css(STYLE_COLORS.ink);
    rrectPath(ctx, 0, 0, 10, 34, 5);
    ctx.fill();
    rrectPath(ctx, 20, 0, 10, 34, 5);
    ctx.fill();
}

// ---------- эффекты этапа 5 (движение) ----------

/**
 * Кадры блеска для фишки: косая мягкая полоса в разных местах грани, обрезанная по форме грани
 * (геометрия как в drawJelly). Кадр i — в квадрате i·128..(i+1)·128. Полоса пробегает, когда кадры
 * переключаются по очереди — один спрайт на всё поле, без шейдеров.
 */
export function drawGlossFrames (ctx: Ctx, frames: number): void
{
    const S = TILE_S;
    const th = Math.round(S * 0.12);
    const faceH = S - th;
    const R = S * 0.27;

    for (let i = 0; i < frames; i++)
    {
        const u = frames > 1 ? i / (frames - 1) : 0.5;
        // Центр полосы от левого края грани за правый (с запасом на наклон).
        const bx = -S * 0.95 + u * S * 1.9;

        ctx.save();
        ctx.translate(i * TILE_TEXTURE_SIZE + TILE_TEXTURE_SIZE / 2, TILE_BOTTOM);
        rrectPath(ctx, -S / 2, -S, S, faceH, R);
        ctx.clip();

        const g = ctx.createLinearGradient(bx - S * 0.2, 0, bx + S * 0.2, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.62)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        // Косая полоса: верх правее низа.
        ctx.beginPath();
        ctx.moveTo(bx - S * 0.1 + S * 0.25, -S);
        ctx.lineTo(bx + S * 0.2 + S * 0.25, -S);
        ctx.lineTo(bx + S * 0.2 - S * 0.25, -th);
        ctx.lineTo(bx - S * 0.1 - S * 0.25, -th);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}

/** Кольцо-всплеск (белое, цвет задаёт tint). */
export function drawRing (ctx: Ctx): void
{
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    circlePath(ctx, 48, 48, 40);
    ctx.stroke();
}

/** Виньетка: прозрачный центр, плотные края (растягивается на всю комнату, цвет — tint). */
export function drawVignette (ctx: Ctx): void
{
    const g = ctx.createRadialGradient(64, 64, 26, 64, 64, 90);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,1)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
}

/** Капля пота с бликом. */
export function drawSweatDrop (ctx: Ctx): void
{
    ctx.fillStyle = '#8FD3FF';
    sweatDropPath(ctx, 12, 18, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    circlePath(ctx, 9.5, 19, 2.4);
    ctx.fill();
}

/**
 * Закрытые глаза короля (кусок текстуры короля 2×: x 120..280, y 140..220 — область очков).
 * Рисуется поверх спрайта короля с тем же положением и масштабом (KingView).
 */
export const KING_BLINK = { width: 160, height: 80, x: 120, y: 140 } as const;

export function drawKingBlink (ctx: Ctx): void
{
    ctx.save();
    ctx.scale(KING_ART.width / 200, KING_ART.height / 260);
    ctx.translate(-KING_BLINK.x / 2, -KING_BLINK.y / 2);

    const cx = 100;
    const eyeY = 90;

    for (const ex of [ cx - 20, cx + 20 ])
    {
        // Веко цвета кожи внутри очков, по нему — тёмная дуга закрытого глаза.
        ctx.fillStyle = K.skin;
        circlePath(ctx, ex, eyeY, 13.5);
        ctx.fill();
        ctx.strokeStyle = K.ink;
        ctx.lineWidth = 3.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY - 4, 8, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
    }

    ctx.restore();
}

/** Флажок гирлянды: белый треугольник (цвет — tint), верх по центру текстуры. */
export function drawRoomFlag (ctx: Ctx): void
{
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(3, 2);
    ctx.lineTo(37, 2);
    ctx.lineTo(20, 36);
    ctx.closePath();
    ctx.fill();
    // Лёгкая тень по низу — флажок не плоский.
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath();
    ctx.moveTo(12, 20);
    ctx.lineTo(28, 20);
    ctx.lineTo(20, 36);
    ctx.closePath();
    ctx.fill();
}

// ---------- значки настроек (звук, музыка, вибрация) ----------

/** Размер значков настроек (квадрат). Рисуются «чернилами» — лягут на мятное или кремовое желе. */
export const SETTING_ICON = 56;

/** Динамик со звуковыми дугами. */
export function drawUiSound (ctx: Ctx): void
{
    ctx.fillStyle = css(STYLE_COLORS.ink);
    ctx.strokeStyle = css(STYLE_COLORS.ink);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 21);
    ctx.lineTo(16, 21);
    ctx.lineTo(29, 9);
    ctx.lineTo(29, 47);
    ctx.lineTo(16, 35);
    ctx.lineTo(6, 35);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 5;

    for (const r of [ 10, 19 ])
    {
        ctx.beginPath();
        ctx.arc(30, 28, r, -Math.PI / 3.4, Math.PI / 3.4);
        ctx.stroke();
    }
}

/** Две ноты под общим ребром. */
export function drawUiMusic (ctx: Ctx): void
{
    ctx.fillStyle = css(STYLE_COLORS.ink);
    ctx.strokeStyle = css(STYLE_COLORS.ink);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [ x, y ] of [ [ 15, 42 ], [ 39, 37 ] ])
    {
        ctx.beginPath();
        ctx.ellipse(x, y, 8.5, 6.5, -0.4, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(22, 41);
    ctx.lineTo(22, 12);
    ctx.lineTo(46, 7);
    ctx.lineTo(46, 36);
    ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(22, 14);
    ctx.lineTo(46, 9);
    ctx.stroke();
}

/** Телефон с зигзагами вибрации по бокам. */
export function drawUiVibrate (ctx: Ctx): void
{
    ctx.strokeStyle = css(STYLE_COLORS.ink);
    ctx.fillStyle = css(STYLE_COLORS.ink);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    rrectPath(ctx, 17, 6, 22, 44, 6);
    ctx.fill();
    ctx.fillStyle = css(STYLE_COLORS.cream);
    rrectPath(ctx, 21, 12, 14, 28, 2);
    ctx.fill();
    ctx.lineWidth = 4;

    for (const side of [ -1, 1 ])
    {
        const x0 = 28 + side * 18;
        ctx.beginPath();
        ctx.moveTo(x0, 14);
        ctx.lineTo(x0 + side * 5, 21);
        ctx.lineTo(x0, 28);
        ctx.lineTo(x0 + side * 5, 35);
        ctx.lineTo(x0, 42);
        ctx.stroke();
    }
}

/** Перечёркивание «выключено»: коралловая черта в тёмном контуре. */
export function drawUiSlash (ctx: Ctx): void
{
    ctx.lineCap = 'round';
    ctx.strokeStyle = css(STYLE_COLORS.ink);
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(9, 9);
    ctx.lineTo(47, 47);
    ctx.stroke();
    ctx.strokeStyle = css(0xff6b6b);
    ctx.lineWidth = 6;
    ctx.stroke();
}
