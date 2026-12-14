import Phaser from 'phaser';
import { KING_ART, TILE_COLORS, UI_COLORS } from '../../config/gameConfig';

// Временная графика, нарисованная кодом. Каждая функция рисует одну текстуру в Graphics,
// затем Preload «запекает» её через generateTexture. Внешних ассетов нет.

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

function heartPoints (cx: number, cy: number, size: number): Pt[]
{
    const pts: Pt[] = [];

    for (let i = 0; i < 48; i++)
    {
        const t = (i / 48) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        pts.push({ x: cx + (x * size) / 17, y: cy - (y * size) / 17 });
    }

    return pts;
}

function dropPoints (cx: number, cy: number, size: number): Pt[]
{
    const pts: Pt[] = [];
    const r = size * 0.62;
    const by = cy + size * 0.28;

    // Острый кончик сверху, круглое дно снизу.
    pts.push({ x: cx, y: cy - size });

    for (let i = 0; i <= 24; i++)
    {
        const a = -Math.PI * 0.18 + (i / 24) * (Math.PI * 1.36);
        pts.push({ x: cx + Math.cos(a) * r, y: by + Math.sin(a) * r });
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

function trianglePoints (cx: number, cy: number, size: number): Pt[]
{
    return [
        { x: cx, y: cy - size },
        { x: cx + size * 0.98, y: cy + size * 0.72 },
        { x: cx - size * 0.98, y: cy + size * 0.72 }
    ];
}

/** Символ цвета: у каждого цвета своя форма, чтобы фишки различались без цвета. */
function symbolPoints (color: number, cx: number, cy: number, size: number): Pt[]
{
    switch (color)
    {
        case 0: return heartPoints(cx, cy + size * 0.05, size);
        case 1: return dropPoints(cx, cy, size);
        case 2: return trianglePoints(cx, cy + size * 0.1, size);
        case 3: return starPoints(cx, cy + size * 0.06, 5, size * 1.05, size * 0.45);
        default: return diamondPoints(cx, cy, size * 1.05);
    }
}

function shade (color: number, factor: number): number
{
    const r = Math.min(255, Math.round(((color >> 16) & 0xff) * factor));
    const g = Math.min(255, Math.round(((color >> 8) & 0xff) * factor));
    const b = Math.min(255, Math.round((color & 0xff) * factor));

    return (r << 16) | (g << 8) | b;
}

// ---------- фишки ----------

function drawTileBase (g: G, color: number): void
{
    const s = TILE_TEXTURE_SIZE;
    const base = TILE_COLORS[color];

    g.fillStyle(shade(base, 0.62), 1);
    g.fillRoundedRect(4, 8, s - 8, s - 10, 30);
    g.fillStyle(base, 1);
    g.fillRoundedRect(4, 4, s - 8, s - 14, 30);
    g.fillStyle(0xffffff, 0.22);
    g.fillRoundedRect(16, 10, s - 32, 34, 16);
}

function drawSymbol (g: G, color: number, size: number): void
{
    const c = TILE_TEXTURE_SIZE / 2;

    g.fillStyle(0x000000, 0.28);
    fillPoly(g, symbolPoints(color, c, c + 3, size));
    g.fillStyle(0xffffff, 1);
    fillPoly(g, symbolPoints(color, c, c - 2, size));
}

export function drawTile (g: G, color: number): void
{
    drawTileBase(g, color);
    drawSymbol(g, color, 30);
}

/** Линейная спецфишка: полоса со стрелками вдоль направления очистки. */
export function drawLineTile (g: G, color: number, orientation: 'row' | 'col'): void
{
    const s = TILE_TEXTURE_SIZE;
    const c = s / 2;

    drawTileBase(g, color);

    g.fillStyle(0xffffff, 0.9);

    if (orientation === 'row')
    {
        g.fillRect(14, c - 7, s - 28, 14);
        g.fillTriangle(6, c - 2, 24, c - 18, 24, c + 14);
        g.fillTriangle(s - 6, c - 2, s - 24, c - 18, s - 24, c + 14);
    }
    else
    {
        g.fillRect(c - 7, 12, 14, s - 30);
        g.fillTriangle(c, 4, c - 16, 22, c + 16, 22);
        g.fillTriangle(c, s - 12, c - 16, s - 30, c + 16, s - 30);
    }

    g.fillStyle(shade(TILE_COLORS[color], 0.55), 1);
    g.fillCircle(c, c - 2, 25);
    g.fillStyle(0xffffff, 1);
    fillPoly(g, symbolPoints(color, c, c - 2, 17));
}

/** Цветная бомба: тёмный шар с точками всех цветов. */
export function drawBombTile (g: G): void
{
    const s = TILE_TEXTURE_SIZE;
    const c = s / 2;

    g.fillStyle(0x15102a, 1);
    g.fillCircle(c, c + 3, 54);
    g.fillStyle(0x2d2350, 1);
    g.fillCircle(c, c, 54);

    TILE_COLORS.forEach((col, i) =>
    {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / TILE_COLORS.length;
        g.fillStyle(col, 1);
        g.fillCircle(c + Math.cos(a) * 32, c + Math.sin(a) * 32, 12);
    });

    g.fillStyle(0xffffff, 1);
    fillPoly(g, starPoints(c, c, 4, 18, 6));
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(c - 20, c - 26, 10);
}

export function drawBoardCell (g: G): void
{
    g.fillStyle(UI_COLORS.boardCell, 1);
    g.fillRoundedRect(2, 2, 100, 100, 18);
}

export function drawSelectRing (g: G): void
{
    g.lineStyle(10, 0xffffff, 1);
    g.strokeRoundedRect(7, 7, TILE_TEXTURE_SIZE - 14, TILE_TEXTURE_SIZE - 14, 30);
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

// ---------- король ----------

export type KingMood = 'calm' | 'panic' | 'saved';

const KING_SKIN = 0xf2c79b;
const KING_SKIN_DARK = 0xd99f72;
const KING_ROBE = 0x2fb79a;
const KING_ROBE_DARK = 0x1f8771;
const KING_TRIM = 0xfaf3e3;
const KING_CROWN = 0xc9d3e0;
const KING_GEM = 0x5ef2c8;
const KING_MUSTACHE = 0xc8642a;
const KING_INK = 0x2a1b14;

/**
 * Король собственного дизайна: невысокий, круглый, в мятной мантии,
 * в круглых очках, с рыжими закрученными усами и серебряной короной-зубцами. Без бороды.
 */
export function drawKing (g: G, mood: KingMood): void
{
    const w = KING_ART.width;
    const cx = w / 2;
    const headY = 96;
    const armsUp = mood !== 'calm';

    // Ноги.
    g.fillStyle(KING_INK, 1);
    g.fillEllipse(cx - 26, 250, 40, 18);
    g.fillEllipse(cx + 26, 250, 40, 18);

    // Руки (за телом, если подняты).
    const drawArm = (side: -1 | 1) =>
    {
        const sx = cx + side * 50;
        const hx = armsUp ? cx + side * 86 : cx + side * 66;
        const hy = armsUp ? 112 + (mood === 'saved' ? -10 : 0) : 212;

        g.lineStyle(20, KING_ROBE_DARK, 1);
        g.beginPath();
        g.moveTo(sx, 182);
        g.lineTo(hx, hy);
        g.strokePath();
        g.fillStyle(KING_SKIN, 1);
        g.fillCircle(hx, hy, 13);
    };

    drawArm(-1);
    drawArm(1);

    // Тело-мантия.
    g.fillStyle(KING_ROBE_DARK, 1);
    g.fillEllipse(cx, 200, 132, 112);
    g.fillStyle(KING_ROBE, 1);
    g.fillEllipse(cx, 194, 124, 104);

    // Меховая оторочка с хвостиками.
    g.fillStyle(KING_TRIM, 1);
    g.fillRoundedRect(cx - 9, 150, 18, 92, 8);
    g.fillEllipse(cx, 150, 104, 26);
    g.fillStyle(KING_INK, 1);
    [ -34, -12, 12, 34 ].forEach((dx) => g.fillRect(cx + dx - 2, 146, 4, 8));
    g.fillRect(cx - 2, 186, 4, 8);
    g.fillRect(cx - 2, 214, 4, 8);

    // Пуговицы-самоцветы.
    g.fillStyle(KING_GEM, 1);
    g.fillCircle(cx + 22, 186, 5);
    g.fillCircle(cx + 22, 210, 5);

    // Голова.
    g.fillStyle(KING_SKIN_DARK, 1);
    g.fillCircle(cx, headY + 3, 52);
    g.fillStyle(KING_SKIN, 1);
    g.fillCircle(cx, headY, 52);

    // Уши.
    g.fillCircle(cx - 52, headY + 6, 12);
    g.fillCircle(cx + 52, headY + 6, 12);

    // Корона: серебряный обод с тремя высокими зубцами и мятными камнями.
    g.fillStyle(KING_CROWN, 1);
    g.fillRoundedRect(cx - 42, 44, 84, 20, 6);
    g.fillTriangle(cx - 42, 50, cx - 34, 8, cx - 18, 50);
    g.fillTriangle(cx - 14, 50, cx, 0, cx + 14, 50);
    g.fillTriangle(cx + 18, 50, cx + 34, 8, cx + 42, 50);
    g.fillStyle(KING_GEM, 1);
    g.fillCircle(cx, 54, 7);
    g.fillCircle(cx - 28, 55, 5);
    g.fillCircle(cx + 28, 55, 5);
    g.fillCircle(cx, 8, 5);

    // Румянец.
    g.fillStyle(0xff8f8f, mood === 'panic' ? 0.25 : 0.5);
    g.fillEllipse(cx - 34, headY + 22, 20, 12);
    g.fillEllipse(cx + 34, headY + 22, 20, 12);

    // Глаза за круглыми очками.
    const eyeY = headY - 6;

    if (mood === 'saved')
    {
        // Счастливые прищуренные глаза-дуги.
        g.lineStyle(5, KING_INK, 1);
        g.beginPath();
        g.arc(cx - 20, eyeY + 6, 9, Math.PI * 1.1, Math.PI * 1.9, false);
        g.strokePath();
        g.beginPath();
        g.arc(cx + 20, eyeY + 6, 9, Math.PI * 1.1, Math.PI * 1.9, false);
        g.strokePath();
    }
    else
    {
        const pupil = mood === 'panic' ? 4 : 6;

        if (mood === 'panic')
        {
            g.fillStyle(0xffffff, 1);
            g.fillCircle(cx - 20, eyeY, 11);
            g.fillCircle(cx + 20, eyeY, 11);
        }

        g.fillStyle(KING_INK, 1);
        g.fillCircle(cx - 20, eyeY, pupil);
        g.fillCircle(cx + 20, eyeY, pupil);
    }

    g.lineStyle(4, KING_INK, 1);
    g.strokeCircle(cx - 20, eyeY, 16);
    g.strokeCircle(cx + 20, eyeY, 16);
    g.lineBetween(cx - 4, eyeY, cx + 4, eyeY);

    // Брови: при панике подняты домиком.
    g.lineStyle(5, KING_MUSTACHE, 1);

    if (mood === 'panic')
    {
        g.lineBetween(cx - 34, eyeY - 22, cx - 10, eyeY - 30);
        g.lineBetween(cx + 34, eyeY - 22, cx + 10, eyeY - 30);
    }
    else
    {
        g.lineBetween(cx - 32, eyeY - 24, cx - 10, eyeY - 24);
        g.lineBetween(cx + 32, eyeY - 24, cx + 10, eyeY - 24);
    }

    // Нос.
    g.fillStyle(KING_SKIN_DARK, 1);
    g.fillCircle(cx, headY + 14, 9);

    // Рот.
    const mouthY = headY + 36;

    if (mood === 'calm')
    {
        g.lineStyle(4, KING_INK, 1);
        g.beginPath();
        g.arc(cx, mouthY - 6, 10, Math.PI * 0.15, Math.PI * 0.85, false);
        g.strokePath();
    }
    else if (mood === 'panic')
    {
        g.fillStyle(KING_INK, 1);
        g.fillEllipse(cx, mouthY + 2, 18, 22);
        g.fillStyle(0xd9534f, 1);
        g.fillEllipse(cx, mouthY + 8, 10, 7);
    }
    else
    {
        g.fillStyle(KING_INK, 1);
        g.slice(cx, mouthY - 4, 15, 0, Math.PI, false);
        g.fillPath();
        g.fillStyle(0xd9534f, 1);
        g.fillEllipse(cx, mouthY + 6, 12, 6);
    }

    // Закрученные усы.
    g.fillStyle(KING_MUSTACHE, 1);
    g.fillEllipse(cx - 14, headY + 24, 28, 12);
    g.fillEllipse(cx + 14, headY + 24, 28, 12);
    g.fillCircle(cx - 30, headY + 19, 6);
    g.fillCircle(cx + 30, headY + 19, 6);

    // Детали настроения.
    if (mood === 'panic')
    {
        g.fillStyle(0x8fd3ff, 1);
        fillPoly(g, dropPoints(cx + 58, headY - 40, 12));
        fillPoly(g, dropPoints(cx - 60, headY - 28, 9));
    }
    else if (mood === 'saved')
    {
        g.fillStyle(0xffe066, 1);
        fillPoly(g, starPoints(cx - 76, 40, 5, 14, 6));
        fillPoly(g, starPoints(cx + 78, 30, 5, 11, 5));
        fillPoly(g, starPoints(cx + 70, 236, 4, 9, 3));
    }
}

// ---------- комната ----------

export const ROOM_SIZE = { width: 720, height: 430 } as const;

/** Цвета стены и пола комнаты: ими же сцена продолжает комнату за края на широких экранах. */
export const ROOM_WALL_COLOR = 0x4a3a7a;
export const ROOM_FLOOR_COLOR = 0x7a4e2d;
/** Верх пола (от верха текстуры комнаты). */
export const ROOM_FLOOR_TOP = ROOM_SIZE.height - 64;

/** Тронный зал: стены с полосами, арочное окно, флажки и деревянный пол. */
export function drawRoom (g: G): void
{
    const { width, height } = ROOM_SIZE;
    const floorY = ROOM_FLOOR_TOP;

    g.fillStyle(ROOM_WALL_COLOR, 1);
    g.fillRect(0, 0, width, height);

    g.fillStyle(0x54448a, 1);

    for (let x = 0; x < width; x += 60)
    {
        g.fillRect(x, 0, 30, floorY);
    }

    // Окно.
    g.fillStyle(0x2b2152, 1);
    g.fillRoundedRect(width / 2 - 92, 60, 184, 190, { tl: 92, tr: 92, bl: 8, br: 8 });
    g.fillStyle(0x1b3a6b, 1);
    g.fillRoundedRect(width / 2 - 80, 72, 160, 170, { tl: 80, tr: 80, bl: 4, br: 4 });
    g.fillStyle(0xfff2b3, 1);
    g.fillCircle(width / 2 + 34, 118, 18);
    g.fillStyle(0x1b3a6b, 1);
    g.fillCircle(width / 2 + 42, 112, 15);
    g.fillStyle(0xffffff, 0.8);
    [ [ -40, 110 ], [ -10, 150 ], [ -50, 190 ], [ 30, 200 ], [ 50, 160 ] ].forEach(([ dx, y ]) =>
    {
        g.fillCircle(width / 2 + dx, y, 2.5);
    });
    g.fillStyle(0x2b2152, 1);
    g.fillRect(width / 2 - 3, 72, 6, 170);
    g.fillRect(width / 2 - 80, 156, 160, 6);

    // Флажки.
    const flag = (x: number, color: number) =>
    {
        g.fillStyle(0x2b2152, 1);
        g.fillRect(x - 40, 40, 80, 8);
        g.fillStyle(color, 1);
        fillPoly(g, [ { x: x - 32, y: 48 }, { x: x + 32, y: 48 }, { x: x + 32, y: 170 }, { x, y: 146 }, { x: x - 32, y: 170 } ]);
        g.fillStyle(0xffffff, 0.9);
        fillPoly(g, starPoints(x, 96, 5, 16, 7));
    };

    flag(110, 0x2fb79a);
    flag(width - 110, 0x2fb79a);

    // Плинтус и пол.
    g.fillStyle(0x2b2152, 1);
    g.fillRect(0, floorY - 10, width, 10);
    g.fillStyle(ROOM_FLOOR_COLOR, 1);
    g.fillRect(0, floorY, width, height - floorY);
    g.fillStyle(0x6a4126, 1);

    for (let x = 0; x < width; x += 90)
    {
        g.fillRect(x, floorY, 4, height - floorY);
    }

    g.fillRect(0, floorY + 30, width, 3);

    // Ковёр под королём.
    g.fillStyle(0xb8325a, 1);
    g.fillEllipse(width / 2, floorY + 26, 300, 34);
}

/** Высота пола комнаты от верха текстуры (на нём стоит король). */
export const ROOM_FLOOR_Y = ROOM_SIZE.height - 40;

// ---------- интерфейс ----------

export function drawButton (g: G, width: number, height: number): void
{
    g.fillStyle(0xb8860b, 1);
    g.fillRoundedRect(0, 6, width, height - 6, 24);
    g.fillStyle(UI_COLORS.accent, 1);
    g.fillRoundedRect(0, 0, width, height - 10, 24);
    g.fillStyle(0xffffff, 0.25);
    g.fillRoundedRect(12, 6, width - 24, (height - 10) * 0.38, 14);
}

export function drawPanel (g: G): void
{
    g.fillStyle(0x000000, 0.35);
    g.fillRoundedRect(0, 8, 560, 560, 36);
    g.fillStyle(UI_COLORS.panel, 1);
    g.fillRoundedRect(0, 0, 560, 560, 36);
    g.lineStyle(6, 0xffffff, 0.15);
    g.strokeRoundedRect(3, 3, 554, 554, 34);
}

export function drawLevelNode (g: G, variant: 'open' | 'locked' | 'done'): void
{
    const fill = variant === 'locked' ? 0x4d4566 : variant === 'done' ? 0x2fb79a : 0x3e8ef7;

    g.fillStyle(shade(fill, 0.6), 1);
    g.fillCircle(60, 64, 54);
    g.fillStyle(fill, 1);
    g.fillCircle(60, 58, 54);
    g.fillStyle(0xffffff, 0.2);
    g.fillEllipse(60, 30, 60, 22);
}

export function drawIconPause (g: G): void
{
    g.fillStyle(0x000000, 0.3);
    g.fillCircle(32, 34, 30);
    g.fillStyle(0xffffff, 0.92);
    g.fillCircle(32, 32, 30);
    g.fillStyle(UI_COLORS.panel, 1);
    g.fillRoundedRect(20, 18, 9, 28, 3);
    g.fillRoundedRect(35, 18, 9, 28, 3);
}

export function drawIconLock (g: G): void
{
    g.lineStyle(7, 0xffffff, 1);
    g.beginPath();
    g.arc(24, 22, 12, Math.PI, 0, false);
    g.strokePath();
    g.lineBetween(12, 22, 12, 28);
    g.lineBetween(36, 22, 36, 28);
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(4, 26, 40, 30, 7);
    g.fillStyle(0x4d4566, 1);
    g.fillCircle(24, 39, 5);
    g.fillRect(22, 40, 4, 9);
}

export function drawIconCheck (g: G): void
{
    g.fillStyle(0xffffff, 1);
    g.fillCircle(20, 20, 20);
    g.lineStyle(6, 0x2fb79a, 1);
    g.beginPath();
    g.moveTo(10, 21);
    g.lineTo(17, 28);
    g.lineTo(30, 13);
    g.strokePath();
}
