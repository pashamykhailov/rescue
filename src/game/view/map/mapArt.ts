import { STRINGS } from '../../../config/strings';
import { chapterInfo } from '../../../core/chapters';
import { drawNodeStamp } from '../../assets/pawArt';
import type { DecorItem, DecorKind, MapLayout, MapWorld } from './layout';
import { decorOf, hash, levelY, MAP, MAP_K, MAP_WIDTH, pathX, pathXAtY, seamY, seededRandom, worldOfChapter, yOfU } from './layout';

/**
 * Рисунок карты «Игровой коврик» в Canvas 2D (перенос макета design-demos/map-a.html).
 * Без Phaser: кусок-глава печётся в холст один раз (MapView), узлы и значки — текстуры манифеста.
 * Детали (игрушки, табличка, узлы) рисуются в единицах макета (ширина 390) и масштабируются на MAP_K.
 */
type C = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const K = MAP_K;
const INK = '#0B2E33';
const CREAM = '#FFF3DA';
/** Плотный шрифт (как FONT_HEAVY в ui.ts; без импорта — модуль не тянет Phaser). */
const FONT = '"Segoe UI Black", "Arial Black", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';
const FONT_BOLD = '"Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';

/** Цвета коврика: две основные плитки в шахматку, редкие цветные и цвет шва. */
export const MAT: Readonly<Record<MapWorld, { a: string; b: string; alt: readonly [ string, string, string ]; seam: string }>> = {
    water: { a: '#FFD3A8', b: '#FFE2C4', alt: [ '#CFF3E4', '#D2EEFA', '#FFE9A8' ], seam: '#C98B57' },
    lava: { a: '#4A1B38', b: '#55203F', alt: [ '#3C142D', '#63294A', '#4E1A2E' ], seam: '#1E0814' },
    sand: { a: '#FFDFA0', b: '#FFE9BC', alt: [ '#FFD08A', '#F7E7C4', '#FFF0C8' ], seam: '#C9924F' },
    snow: { a: '#D6EEFF', b: '#E6F5FF', alt: [ '#FFFFFF', '#CFE6FA', '#E8E0FF' ], seam: '#7FA8D0' },
    vines: { a: '#CDEFB0', b: '#DDF6C6', alt: [ '#FFE9A8', '#C4E8A0', '#FFD6E0' ], seam: '#6FA858' },
    air: { a: '#DCD2FF', b: '#E8E1FF', alt: [ '#CFE9FF', '#F5D6FF', '#D2C4FF' ], seam: '#8E7FD0' }
};

/**
 * Облик мира на карте: тёмный ли (лава — вечер), табличка главы (лицо, толщина, акцент «Глава N»),
 * цвет тумана «дальше — новые главы».
 */
export const MAP_LOOK: Readonly<Record<MapWorld, { dark: boolean; plate: string; plateDark: string; accent: string; fog: readonly [ number, number, number ] }>> = {
    water: { dark: false, plate: '#0F4A50', plateDark: '#08292D', accent: '#7FE6FF', fog: [ 255, 226, 196 ] },
    lava: { dark: true, plate: '#5A2140', plateDark: '#2E0D1F', accent: '#FFC24A', fog: [ 46, 13, 31 ] },
    sand: { dark: false, plate: '#7A4A22', plateDark: '#4A2A10', accent: '#FFD27A', fog: [ 255, 232, 190 ] },
    snow: { dark: false, plate: '#1F4E8C', plateDark: '#0F2C56', accent: '#BFE0FF', fog: [ 226, 242, 255 ] },
    vines: { dark: false, plate: '#1F6B3A', plateDark: '#0E3D1E', accent: '#A8EE88', fog: [ 222, 245, 200 ] },
    air: { dark: false, plate: '#3B2F8A', plateDark: '#1E1650', accent: '#7FE9FF', fog: [ 232, 224, 255 ] }
};

/** Желейная дорожка: пройденная часть яркая, впереди — бледная. */
const ROAD_DAY = { dark: '#16977A', face: '#3BDDB0', lite: '#A8F3DC', dash: '#FFFFFF', lockFace: '#A9E4D1', lockDark: '#7DBBA6' };
// Мятная дорожка Лапкинса — во всех светлых мирах; вечером (лава) — винная со светящимся пунктиром.
const ROAD: Readonly<Record<MapWorld, typeof ROAD_DAY>> = {
    water: ROAD_DAY,
    lava: { dark: '#2E0D1F', face: '#7A2E55', lite: '#B05A86', dash: '#FFC24A', lockFace: '#5C2645', lockDark: '#2A0B1C' },
    sand: ROAD_DAY,
    snow: ROAD_DAY,
    vines: ROAD_DAY,
    air: ROAD_DAY
};

/** Узлы: текущий (яркий) и закрытый (лицо, толщина, цвет цифры). */
const NODE_DAY = { cur: [ '#FFB230', '#D06A0C' ], lock: [ '#C9BFAE', '#9A8E7C', '#6E6352' ] } as const;
export const NODE_COLORS: Readonly<Record<MapWorld, { cur: readonly [ string, string ]; lock: readonly [ string, string, string ] }>> = {
    water: NODE_DAY,
    lava: { cur: [ '#FFD84A', '#D08A10' ], lock: [ '#8E6178', '#5A3149', '#F2D9E4' ] },
    sand: NODE_DAY,
    snow: NODE_DAY,
    vines: NODE_DAY,
    air: NODE_DAY
};

// ---------- цвет ----------

function rgb (hex: string): [ number, number, number ]
{
    const v = parseInt(hex.slice(1), 16);

    return [ v >> 16, (v >> 8) & 255, v & 255 ];
}

function mix (a: string, b: string, u: number): string
{
    const A = rgb(a);
    const B = rgb(b);
    const k = Math.min(1, Math.max(0, u));

    return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, '0')).join('');
}

function rgba (hex: string, a: number): string
{
    const [ r, g, b ] = rgb(hex);

    return `rgba(${r},${g},${b},${a})`;
}

// ---------- примитивы ----------

function rrPath (c: C, x: number, y: number, w: number, h: number, r: number): void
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

function circ (c: C, x: number, y: number, r: number): void
{
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
}

function ell (c: C, x: number, y: number, rx: number, ry: number, rot = 0): void
{
    c.beginPath();
    c.ellipse(x, y, rx, ry, rot, 0, TAU);
}

interface JellyOpts
{
    box?: [ number, number, number, number ];
    light?: string;
    bottom?: string;
    inner?: boolean;
    outline?: boolean;
}

/** «Желе»: тёмная толщина снизу, лицо с градиентом, внутренняя тень, тонкий контур. shape(c) строит путь. */
function jelly (c: C, shape: (c: C) => void, face: string, dark: string, th: number, o: JellyOpts = {}): void
{
    c.save();
    c.translate(0, th);
    shape(c);
    c.fillStyle = dark;
    c.fill();
    c.restore();
    shape(c);
    const [ , y0, , h ] = o.box ?? [ 0, -50, 0, 100 ];
    const g = c.createLinearGradient(0, y0, 0, y0 + h);
    g.addColorStop(0, o.light ?? mix(face, '#FFFFFF', 0.45));
    g.addColorStop(0.45, face);
    g.addColorStop(1, o.bottom ?? face);
    c.fillStyle = g;
    c.fill();

    if (o.inner !== false)
    {
        c.save();
        shape(c);
        c.clip();
        c.strokeStyle = rgba(dark, 0.45);
        c.lineWidth = 5;
        c.translate(0, 3);
        shape(c);
        c.stroke();
        c.restore();
    }

    if (o.outline !== false)
    {
        shape(c);
        c.strokeStyle = rgba(dark, 0.7);
        c.lineWidth = 1.5;
        c.stroke();
    }
}

function gloss (c: C, x: number, y: number, rx: number, ry: number, a = 0.55): void
{
    c.save();
    c.globalAlpha = a;
    c.fillStyle = '#FFFFFF';
    ell(c, x, y, rx, ry, -0.12);
    c.fill();
    c.restore();
}

function starPath (c: C, x: number, y: number, r: number, ri = r * 0.48, rot = 0): void
{
    c.beginPath();

    for (let i = 0; i < 10; i++)
    {
        const a = rot - Math.PI / 2 + i * Math.PI / 5;
        const rr = i % 2 ? ri : r;
        c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }

    c.closePath();
}

function star (c: C, x: number, y: number, r: number, on: boolean, rot = 0): void
{
    c.lineJoin = 'round';
    starPath(c, x, y + 1.6, r, r * 0.5, rot);
    c.fillStyle = on ? '#C98A12' : 'rgba(11,46,51,.25)';
    c.fill();
    starPath(c, x, y, r, r * 0.5, rot);

    if (on)
    {
        const g = c.createLinearGradient(0, y - r, 0, y + r);
        g.addColorStop(0, '#FFF1A8');
        g.addColorStop(0.5, '#FFC93A');
        g.addColorStop(1, '#F5A814');
        c.fillStyle = g;
    }
    else
    {
        c.fillStyle = 'rgba(255,243,218,.55)';
    }

    c.fill();
    c.strokeStyle = on ? '#B97A0C' : 'rgba(11,46,51,.35)';
    c.lineWidth = 1.3;
    c.stroke();
}

/** Три звезды дугой над узлом (n — сколько горят). */
function starArc (c: C, x: number, y: number, n: number, s = 9): void
{
    ([ [ -1, 4, -0.28 ], [ 0, 0, 0 ], [ 1, 4, 0.28 ] ] as const).forEach(([ k, dy, rot ], i) =>
        star(c, x + k * s * 2.1, y + dy, k ? s : s * 1.18, i < n, rot));
}

function label (c: C, txt: string, x: number, y: number, size: number, fill: string, stroke?: string, sw = 0): void
{
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    if (sw && stroke)
    {
        c.lineJoin = 'round';
        c.lineWidth = sw;
        c.strokeStyle = stroke;
        c.strokeText(txt, x, y);
    }

    c.fillStyle = fill;
    c.fillText(txt, x, y);
}

function lockIcon (c: C, x: number, y: number, s: number, body: string, dark: string): void
{
    c.save();
    c.translate(x, y);
    c.lineWidth = s * 0.22;
    c.strokeStyle = dark;
    c.beginPath();
    c.arc(0, -s * 0.15, s * 0.34, Math.PI, 0);
    c.lineTo(s * 0.34, s * 0.05);
    c.moveTo(-s * 0.34, -s * 0.15);
    c.lineTo(-s * 0.34, s * 0.05);
    c.stroke();
    rrPath(c, -s * 0.55, -s * 0.05 + 2, s * 1.1, s * 0.8, s * 0.2);
    c.fillStyle = dark;
    c.fill();
    rrPath(c, -s * 0.55, -s * 0.05, s * 1.1, s * 0.8, s * 0.2);
    c.fillStyle = body;
    c.fill();
    circ(c, 0, s * 0.3, s * 0.1);
    c.fillStyle = dark;
    c.fill();
    c.restore();
}

function glow (c: C, x: number, y: number, r: number, col: string, a = 1): void
{
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
}

function shadowEll (c: C, x: number, y: number, rx: number, ry: number, a = 0.22, col = '#0B2E33'): void
{
    c.save();
    c.translate(x, y);
    c.scale(1, ry / rx);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, rgba(col, a));
    g.addColorStop(1, rgba(col, 0));
    c.fillStyle = g;
    circ(c, 0, 0, rx);
    c.fill();
    c.restore();
}

/** Полоса по ломаной (дорожка). */
function strokePts (c: C, pts: readonly [ number, number ][], w: number, col: string, dash?: number[]): void
{
    c.beginPath();
    pts.forEach(([ x, y ], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = w;
    c.strokeStyle = col;
    c.setLineDash(dash ?? []);
    c.stroke();
    c.setLineDash([]);
}

/** Рисует в единицах макета вокруг точки (x, y) карты. */
function at (c: C, x: number, y: number, draw: () => void, flip = 1): void
{
    c.save();
    c.translate(x, y);
    c.scale(K * flip, K);
    draw();
    c.restore();
}

// ---------- коврик-пазл ----------

interface MatTile
{
    readonly r: number;
    readonly k: number;
    readonly w: MapWorld;
    readonly col: string;
    readonly x: number;
    readonly y: number;
}

/** Мир плитки: у шва глав плитки «перемешаны» (коврик собран из двух наборов). */
function tileWorld (layout: MapLayout, row: number, col: number): MapWorld
{
    const T = MAP.tile;
    const cy = (row + 0.5) * T;
    const ch = layout.chapterAtY(cy);

    // Швы над и под главой плитки.
    for (const lower of [ ch, ch - 1 ])
    {
        if (lower < 1 || lower >= layout.maxChapter)
        {
            continue;
        }

        const s = seamY(lower);

        if (Math.abs(cy - s) < T * 2.2)
        {
            const k = (hash(row * 31 + col * 7 + 3) % 1000) / 1000;

            return (cy - s) / (T * 2.2) + (k - 0.5) * 1.7 < 0 ? worldOfChapter(lower + 1) : worldOfChapter(lower);
        }
    }

    return worldOfChapter(ch);
}

function tileColor (row: number, col: number, world: MapWorld): string
{
    const M = MAT[world];
    const h = hash(row * 97 + col * 13 + 1) % 100;

    if (h < 9)
    {
        return M.alt[h % 3];
    }

    return (row + col) % 2 ? M.a : M.b;
}

function drawMat (c: C, layout: MapLayout, y0: number, y1: number): void
{
    const T = MAP.tile;
    const r0 = Math.floor(y0 / T) - 1;
    const r1 = Math.ceil(y1 / T) + 1;
    const tiles: MatTile[] = [];

    for (let r = r0; r <= r1; r++)
    {
        for (let k = 0; k < 4; k++)
        {
            const w = tileWorld(layout, r, k);
            tiles.push({ r, k, w, col: tileColor(r, k, w), x: k * T, y: r * T });
        }
    }

    const idx = new Map(tiles.map((o) => [ `${o.r}:${o.k}`, o ]));
    tiles.forEach((o) =>
    {
        c.fillStyle = o.col;
        c.fillRect(o.x, o.y, T + 0.5, T + 0.5);
    });

    // Зубцы пазла: плитка выпускает «язычок» вправо и вверх (в какую сторону — из хэша).
    const tab = (x: number, y: number, dx: number, dy: number, col: string, seam: string) =>
    {
        at(c, x, y, () =>
        {
            c.fillStyle = col;
            c.beginPath();
            c.arc(dx * 7, dy * 7, 9, 0, TAU);
            c.fill();
            c.fillRect(-(dy ? 5 : 0) + (dx < 0 ? -7 : 0), -(dx ? 5 : 0) + (dy < 0 ? -7 : 0), dx ? 7 : 10, dy ? 7 : 10);
            c.strokeStyle = rgba(seam, 0.22);
            c.lineWidth = 1.4;
            c.beginPath();
            c.arc(dx * 7, dy * 7, 9, Math.atan2(dy, dx) - 2.2, Math.atan2(dy, dx) + 2.2);
            c.stroke();
        });
    };

    tiles.forEach((o) =>
    {
        const hR = hash(o.r * 5 + o.k * 11);
        const hU = hash(o.r * 17 + o.k * 3 + 9);

        if (o.k < 3)
        {
            const nb = idx.get(`${o.r}:${o.k + 1}`);

            if (nb)
            {
                const out = hR % 2;
                const src = out ? o : nb;
                tab(o.x + T, o.y + T / 2, out ? 1 : -1, 0, src.col, MAT[src.w].seam);
            }
        }

        const up = idx.get(`${o.r - 1}:${o.k}`);

        if (up)
        {
            const out = hU % 2;
            const src = out ? o : up;
            tab(o.x + T / 2, o.y, 0, out ? -1 : 1, src.col, MAT[src.w].seam);
        }
    });

    // Швы плиток.
    tiles.forEach((o) =>
    {
        c.strokeStyle = rgba(MAT[o.w].seam, MAP_LOOK[o.w].dark ? 0.5 : 0.2);
        c.lineWidth = 1.3 * K;
        c.strokeRect(o.x + 1, o.y + 1, T - 2, T - 2);
    });

    // Фактура пенки: мелкие светлые точки.
    const R = seededRandom(Math.floor(y0));
    c.fillStyle = 'rgba(255,255,255,.18)';
    const dots = (y1 - y0) / K / 4;

    for (let i = 0; i < dots; i++)
    {
        c.fillRect(R() * MAP_WIDTH, y0 + R() * (y1 - y0), 1.4 * K, 1.4 * K);
    }

    // Мягкая тень по краям — взгляд к дорожке.
    const g = c.createLinearGradient(0, 0, MAP_WIDTH, 0);
    g.addColorStop(0, 'rgba(60,20,30,.14)');
    g.addColorStop(0.18, 'rgba(60,20,30,0)');
    g.addColorStop(0.82, 'rgba(60,20,30,0)');
    g.addColorStop(1, 'rgba(60,20,30,.14)');
    c.fillStyle = g;
    c.fillRect(0, y0, MAP_WIDTH, y1 - y0);
}

// ---------- дорожка ----------

function pathPts (u0: number, u1: number, du = 0.03): [ number, number ][]
{
    const p: [ number, number ][] = [];

    for (let u = u0; u <= u1 + 1e-6; u += du)
    {
        p.push([ pathX(u), yOfU(u) ]);
    }

    return p;
}

interface RoadPart
{
    readonly pts: [ number, number ][];
    readonly w: MapWorld;
    readonly done: boolean;
}

function drawRoad (c: C, layout: MapLayout, chapters: readonly number[], current: number): void
{
    const parts: RoadPart[] = [];

    for (const ch of chapters)
    {
        const [ a, b ] = layout.chapterU(ch);
        const w = worldOfChapter(ch);

        if (current > a)
        {
            parts.push({ pts: pathPts(a, Math.min(b, current)), w, done: true });
        }

        if (current < b)
        {
            parts.push({ pts: pathPts(Math.max(a, current), b), w, done: false });
        }
    }

    const shifted = (dx: number, dy: number, fn: () => void) =>
    {
        c.save();
        c.translate(dx * K, dy * K);
        fn();
        c.restore();
    };

    parts.forEach((p) => shifted(0, 9, () => strokePts(c, p.pts, 44 * K, 'rgba(60,20,30,.16)')));
    parts.forEach((p) => shifted(0, 6, () => strokePts(c, p.pts, 40 * K, p.done ? ROAD[p.w].dark : ROAD[p.w].lockDark)));
    parts.forEach((p) => strokePts(c, p.pts, 40 * K, p.done ? ROAD[p.w].face : ROAD[p.w].lockFace));
    parts.forEach((p) => shifted(-2, -6, () =>
    {
        c.globalAlpha = p.done ? 0.55 : 0.35;
        strokePts(c, p.pts, 9 * K, ROAD[p.w].lite);
    }));
    parts.forEach((p) =>
    {
        c.save();

        if (MAP_LOOK[p.w].dark)
        {
            c.shadowColor = ROAD[p.w].dash;
            c.shadowBlur = p.done ? 8 * K : 0;
        }

        c.globalAlpha = p.done ? 0.95 : 0.45;
        strokePts(c, p.pts, 5 * K, ROAD[p.w].dash, [ 2 * K, 15 * K ]);
        c.restore();
    });
}

// ---------- игрушки ----------

interface Mtl { face: string; dark: string }

const MTL = (face: string, dark: string): Mtl => ({ face, dark });

function J (c: C, shape: (c: C) => void, M: Mtl, th = 4, box: [ number, number, number, number ] = [ 0, -30, 0, 60 ]): void
{
    jelly(c, shape, M.face, M.dark, th, { box });
}

/** Цветок из пяти круглых лепестков с жёлтой серединкой. */
function flowerAt (c: C, x: number, y: number, r: number, col: string): void
{
    c.fillStyle = col;

    for (let i = 0; i < 5; i++)
    {
        const a = (i / 5) * TAU;
        circ(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.5);
        c.fill();
    }

    circ(c, x, y, r * 0.38);
    c.fillStyle = '#FFE27A';
    c.fill();
}

const ITEMS: Record<DecorItem['kind'] | 'pool' | 'duck', (c: C, s: number) => void> = {
    pool (c, s)
    {
        c.save();
        c.scale(1, 0.55);
        jelly(c, (cc) => ell(cc, 0, 0, 38 * s, 30 * s), '#7FDDF5', '#1A86B8', 7, { box: [ 0, -30, 0, 60 ], light: '#D6F6FF', inner: false });
        ell(c, 0, 3, 30 * s, 22 * s);
        c.fillStyle = '#46C8EA';
        c.fill();
        c.strokeStyle = 'rgba(255,255,255,.6)';
        c.lineWidth = 3;
        ell(c, 0, 3, 20 * s, 13 * s);
        c.stroke();
        c.restore();
    },
    duck (c, s)
    {
        shadowEll(c, 0, 6, 22 * s, 5, 0.18);
        J(c, (cc) => ell(cc, 0, 0, 20 * s, 12 * s), MTL('#FFD23A', '#D4920E'), 3, [ 0, -12, 0, 24 ]);
        J(c, (cc) => circ(cc, 11 * s, -14 * s, 10 * s), MTL('#FFD23A', '#D4920E'), 3, [ 0, -24, 0, 20 ]);
        c.fillStyle = '#FF7A2E';
        ell(c, 22 * s, -12 * s, 6 * s, 3.4 * s, 0.15);
        c.fill();
        circ(c, 14 * s, -17 * s, 2.2 * s);
        c.fillStyle = INK;
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)';
        ell(c, 7 * s, -20 * s, 3.4 * s, 2 * s, -0.4);
        c.fill();
        c.strokeStyle = '#D4920E';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-10 * s, -2 * s);
        c.quadraticCurveTo(-2 * s, 3 * s, 6 * s, -3 * s);
        c.stroke();
    },
    duckPool (c, s)
    {
        ITEMS.pool(c, s);
        c.save();
        c.translate(0, -4 * s);
        ITEMS.duck(c, s * 0.9);
        c.restore();
    },
    weedPool (c, s)
    {
        ITEMS.pool(c, s);
        ([ [ -10, 0.0, 26 ], [ 0, 0.4, 34 ], [ 11, -0.3, 24 ] ] as const).forEach(([ dx, b, h ]) =>
        {
            c.lineCap = 'round';
            [ [ '#2C8F22', 7 ], [ '#5BCF3A', 4.5 ] ].forEach(([ col, lw ], i) =>
            {
                c.strokeStyle = col as string;
                c.lineWidth = (lw as number) * s;
                c.beginPath();
                c.moveTo(dx * s, -i);
                c.quadraticCurveTo((dx + 8 + b * 10) * s, -h * 0.5 * s, (dx - 2) * s, -h * s);
                c.stroke();
            });
        });
    },
    buoy (c, s)
    {
        shadowEll(c, 2, 12 * s, 30 * s, 8 * s, 0.22);
        c.save();
        c.scale(1, 0.62);
        const ring = (cc: C) =>
        {
            cc.beginPath();
            cc.arc(0, 0, 28 * s, 0, TAU);
            cc.arc(0, 0, 13 * s, 0, TAU, true);
        };
        c.save();
        c.translate(0, 9);
        ring(c);
        c.fillStyle = '#9E1A33';
        c.fill();
        c.restore();

        for (let i = 0; i < 8; i++)
        {
            c.beginPath();
            c.arc(0, 0, 28 * s, i * TAU / 8, (i + 1) * TAU / 8);
            c.arc(0, 0, 13 * s, (i + 1) * TAU / 8, i * TAU / 8, true);
            c.closePath();
            c.fillStyle = i % 2 ? '#FFF3DA' : '#FF4D5E';
            c.fill();
        }

        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(0, 0, 22 * s, -2.6, -1.4);
        c.stroke();
        c.strokeStyle = 'rgba(158,26,51,.5)';
        c.lineWidth = 1.4;
        ring(c);
        c.stroke();
        c.restore();
    },
    lighthouse (c, s)
    {
        shadowEll(c, 4, 4, 30 * s, 7 * s, 0.25);
        J(c, (cc) => ell(cc, 0, 0, 24 * s, 8 * s), MTL('#B9A48A', '#7E6A52'), 3, [ 0, -8, 0, 16 ]);
        const body = (cc: C) =>
        {
            cc.beginPath();
            cc.moveTo(-15 * s, -2 * s);
            cc.lineTo(-10 * s, -62 * s);
            cc.lineTo(10 * s, -62 * s);
            cc.lineTo(15 * s, -2 * s);
            cc.closePath();
        };
        J(c, body, MTL('#FFF3DA', '#D9B98A'), 0, [ 0, -62 * s, 0, 60 * s ]);
        c.save();
        body(c);
        c.clip();
        c.fillStyle = '#FF4D5E';
        [ -50, -26 ].forEach((y) => c.fillRect(-20 * s, y * s, 40 * s, 12 * s));
        c.restore();
        J(c, (cc) => rrPath(cc, -13 * s, -72 * s, 26 * s, 12 * s, 3), MTL('#3BDDB0', '#1BA584'), 2, [ 0, -72 * s, 0, 12 * s ]);
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(-12 * s, -72 * s);
            cc.lineTo(0, -84 * s);
            cc.lineTo(12 * s, -72 * s);
            cc.closePath();
        }, MTL('#FF4D5E', '#B81F3C'), 2, [ 0, -84 * s, 0, 12 * s ]);
        c.fillStyle = '#FFE27A';
        c.fillRect(-6 * s, -70 * s, 12 * s, 7 * s);
    },
    bucket (c, s)
    {
        shadowEll(c, 3, 3, 32 * s, 7 * s, 0.22);
        J(c, (cc) => ell(cc, 12 * s, 0, 18 * s, 8 * s), MTL('#FFE4A8', '#D9B070'), 3, [ 0, -8, 0, 16 ]);
        const b = (cc: C) =>
        {
            cc.beginPath();
            cc.moveTo(-18 * s, -30 * s);
            cc.lineTo(18 * s, -30 * s);
            cc.lineTo(13 * s, 0);
            cc.lineTo(-13 * s, 0);
            cc.closePath();
        };
        J(c, b, MTL('#2F8CFF', '#1A55C4'), 3, [ 0, -30 * s, 0, 30 * s ]);
        J(c, (cc) => ell(cc, 0, -30 * s, 18 * s, 5 * s), MTL('#1A55C4', '#123C8A'), 0, [ 0, -35 * s, 0, 10 * s ]);
        c.strokeStyle = '#FFF3DA';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, -30 * s, 17 * s, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.85)';
        c.fillRect(-10 * s, -20 * s, 20 * s, 4 * s);
        c.save();
        c.translate(22 * s, -10 * s);
        c.rotate(0.5);
        J(c, (cc) => rrPath(cc, -3 * s, -26 * s, 6 * s, 22 * s, 2), MTL('#FFC93A', '#C98A12'), 2, [ 0, -26 * s, 0, 22 * s ]);
        J(c, (cc) => rrPath(cc, -8 * s, -6 * s, 16 * s, 14 * s, 5), MTL('#FF4D5E', '#B81F3C'), 2, [ 0, -6 * s, 0, 14 * s ]);
        c.restore();
    },
    boat (c, s)
    {
        shadowEll(c, 0, 6, 30 * s, 6 * s, 0.2);
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(-28 * s, -10 * s);
            cc.lineTo(28 * s, -10 * s);
            cc.quadraticCurveTo(20 * s, 6 * s, 0, 6 * s);
            cc.quadraticCurveTo(-20 * s, 6 * s, -28 * s, -10 * s);
            cc.closePath();
        }, MTL('#FF4D5E', '#B81F3C'), 3, [ 0, -10 * s, 0, 16 * s ]);
        c.fillStyle = '#FFF3DA';
        c.fillRect(-20 * s, -9 * s, 40 * s, 3 * s);
        c.strokeStyle = '#8A5A34';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, -10 * s);
        c.lineTo(0, -58 * s);
        c.stroke();
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(3 * s, -56 * s);
            cc.quadraticCurveTo(26 * s, -34 * s, 24 * s, -14 * s);
            cc.lineTo(3 * s, -14 * s);
            cc.closePath();
        }, MTL('#FFF3DA', '#D9B98A'), 2, [ 0, -56 * s, 0, 42 * s ]);
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(-3 * s, -48 * s);
            cc.quadraticCurveTo(-18 * s, -30 * s, -18 * s, -16 * s);
            cc.lineTo(-3 * s, -16 * s);
            cc.closePath();
        }, MTL('#3BDDB0', '#1BA584'), 2, [ 0, -48 * s, 0, 32 * s ]);
        c.fillStyle = '#FFC93A';
        c.beginPath();
        c.moveTo(0, -58 * s);
        c.lineTo(12 * s, -54 * s);
        c.lineTo(0, -50 * s);
        c.fill();
    },
    starfish (c, s)
    {
        shadowEll(c, 0, 4, 18 * s, 5 * s, 0.18);
        c.save();
        c.scale(1, 0.8);
        jelly(c, (cc) => starPath(cc, 0, 0, 19 * s, 9 * s, 0.2), '#FF8A70', '#C9472E', 4, { box: [ 0, -19, 0, 38 ] });
        c.fillStyle = 'rgba(255,255,255,.65)';
        [ [ 0, -8 ], [ 7, -1 ], [ -7, -1 ], [ 4, 6 ], [ -4, 6 ] ].forEach(([ x, y ]) =>
        {
            circ(c, x * s, y * s, 1.6 * s);
            c.fill();
        });
        c.restore();
    },
    shells (c, s)
    {
        ([ [ -10, 0, '#FFB8C6', '#E88AA0' ], [ 9, 6, '#FFF3DA', '#D9B98A' ], [ 2, -10, '#CDEFFA', '#7FB9D0' ] ] as const).forEach(([ x, y, f, d ]) =>
        {
            c.save();
            c.translate(x * s, y * s);
            jelly(c, (cc) =>
            {
                cc.beginPath();
                cc.moveTo(-8 * s, 3 * s);
                cc.quadraticCurveTo(-9 * s, -9 * s, 0, -9 * s);
                cc.quadraticCurveTo(9 * s, -9 * s, 8 * s, 3 * s);
                cc.closePath();
            }, f, d, 2, { box: [ 0, -9, 0, 12 ] });
            c.strokeStyle = rgba(d, 0.8);
            c.lineWidth = 1.2;
            [ -4, 0, 4 ].forEach((k) =>
            {
                c.beginPath();
                c.moveTo(0, 3 * s);
                c.lineTo(k * 1.6 * s, -7 * s);
                c.stroke();
            });
            c.restore();
        });
    },
    volcano (c, s)
    {
        shadowEll(c, 4, 4, 40 * s, 9 * s, 0.4, '#14030C');
        const cone = (cc: C) =>
        {
            cc.beginPath();
            cc.moveTo(-36 * s, 0);
            cc.quadraticCurveTo(-16 * s, -30 * s, -11 * s, -50 * s);
            cc.lineTo(11 * s, -50 * s);
            cc.quadraticCurveTo(16 * s, -30 * s, 36 * s, 0);
            cc.closePath();
        };
        jelly(c, cone, '#7A3A4A', '#3A1420', 4, { box: [ 0, -50 * s, 0, 50 * s ], light: '#A15A68' });
        c.save();
        cone(c);
        c.clip();
        c.fillStyle = '#FF7A22';
        [ [ -6, 16 ], [ 4, 26 ], [ 0, 9 ] ].forEach(([ x, l ]) =>
        {
            rrPath(c, (x - 3) * s, -50 * s, 7 * s, l * s, 3.5 * s);
            c.fill();
        });
        c.fillStyle = '#FFC24A';
        rrPath(c, -3 * s, -50 * s, 4 * s, 14 * s, 2 * s);
        c.fill();
        c.restore();
        ell(c, 0, -50 * s, 11 * s, 3.8 * s);
        c.fillStyle = '#FFC24A';
        c.fill();
        c.save();
        c.globalCompositeOperation = 'lighter';
        glow(c, 0, -52 * s, 30 * s, '#FF7A22', 0.55);
        c.restore();
    },
    rocks (c, s)
    {
        shadowEll(c, 2, 4, 30 * s, 6 * s, 0.4, '#14030C');
        [ [ -10, 0, 16, 12 ], [ 10, 2, 12, 9 ], [ 0, -9, 10, 9 ] ].forEach(([ x, y, rx, ry ], i) =>
        {
            c.save();
            c.translate(x * s, y * s);
            jelly(c, (cc) => ell(cc, 0, 0, rx * s, ry * s, i * 0.3), '#3A2433', '#1A0C16', 3, { box: [ 0, -ry, 0, ry * 2 ], light: '#5E4155' });
            c.strokeStyle = '#FF8A3A';
            c.lineWidth = 1.8;
            c.shadowColor = '#FF7A22';
            c.shadowBlur = 6;
            c.beginPath();
            c.moveTo(-rx * 0.5 * s, -ry * 0.2 * s);
            c.lineTo(-rx * 0.1 * s, ry * 0.2 * s);
            c.lineTo(rx * 0.3 * s, -ry * 0.1 * s);
            c.lineTo(rx * 0.55 * s, ry * 0.3 * s);
            c.stroke();
            c.restore();
        });
    },
    coals (c, s)
    {
        [ [ -8, 0 ], [ 6, 3 ], [ 0, -6 ] ].forEach(([ x, y ]) =>
        {
            c.save();
            c.translate(x * s, y * s);
            jelly(c, (cc) => ell(cc, 0, 0, 7 * s, 5.5 * s), '#2E1A26', '#14030C', 2, { box: [ 0, -6, 0, 12 ], light: '#4E3442' });
            c.fillStyle = '#FF7A22';
            circ(c, 1, 1, 2);
            c.fill();
            c.restore();
        });
        c.save();
        c.globalCompositeOperation = 'lighter';
        glow(c, 0, 0, 22 * s, '#FF5A1A', 0.25);
        c.restore();
    },
    lantern (c, s)
    {
        shadowEll(c, 0, 2, 14 * s, 4 * s, 0.35, '#14030C');
        c.strokeStyle = '#2E1A26';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(0, -38 * s);
        c.quadraticCurveTo(0, -48 * s, 12 * s, -48 * s);
        c.stroke();
        c.save();
        c.globalCompositeOperation = 'lighter';
        glow(c, 14 * s, -34 * s, 34 * s, '#FFB238', 0.5);
        c.restore();
        c.save();
        c.translate(14 * s, -34 * s);
        jelly(c, (cc) => ell(cc, 0, 0, 12 * s, 14 * s), '#FFB238', '#D0601A', 2, { box: [ 0, -14, 0, 28 ], light: '#FFF0B0' });
        c.strokeStyle = 'rgba(208,96,26,.6)';
        c.lineWidth = 1.2;
        [ -5, 0, 5 ].forEach((k) =>
        {
            c.beginPath();
            c.ellipse(0, 0, Math.abs(k) * s + 1, 13 * s, 0, 0, TAU);
            c.stroke();
        });
        c.fillStyle = '#5A2140';
        c.fillRect(-6 * s, -16 * s, 12 * s, 4 * s);
        c.fillRect(-6 * s, 12 * s, 12 * s, 4 * s);
        c.restore();
    },
    mushrooms (c, s)
    {
        shadowEll(c, 0, 3, 26 * s, 6 * s, 0.4, '#14030C');
        [ [ -10, 0, 1 ], [ 12, 3, 0.75 ] ].forEach(([ x, y, k ]) =>
        {
            c.save();
            c.translate(x * s, y * s);
            const q = s * k;
            jelly(c, (cc) => rrPath(cc, -5 * q, -20 * q, 10 * q, 20 * q, 4 * q), '#FFF3DA', '#C9A98A', 2, { box: [ 0, -20, 0, 20 ] });
            c.save();
            c.globalCompositeOperation = 'lighter';
            glow(c, 0, -22 * q, 26 * q, '#3BDDB0', 0.35);
            c.restore();
            jelly(c, (cc) =>
            {
                cc.beginPath();
                cc.moveTo(-16 * q, -18 * q);
                cc.quadraticCurveTo(-16 * q, -36 * q, 0, -36 * q);
                cc.quadraticCurveTo(16 * q, -36 * q, 16 * q, -18 * q);
                cc.closePath();
            }, '#3BDDB0', '#147A60', 3, { box: [ 0, -36, 0, 18 ], light: '#B5FBE6' });
            c.fillStyle = '#E9FFF7';
            [ [ -7, -26, 2.6 ], [ 5, -29, 2 ], [ 9, -22, 1.6 ] ].forEach(([ a, b, r ]) =>
            {
                circ(c, a * q, b * q, r * q);
                c.fill();
            });
            c.restore();
        });
    },
    truck (c, s)
    {
        shadowEll(c, 0, 6, 38 * s, 7 * s, 0.4, '#14030C');
        J(c, (cc) => rrPath(cc, -34 * s, -26 * s, 50 * s, 24 * s, 6 * s), MTL('#FF4D5E', '#9E1A33'), 3, [ 0, -26 * s, 0, 24 * s ]);
        J(c, (cc) => rrPath(cc, 12 * s, -34 * s, 24 * s, 32 * s, 6 * s), MTL('#FF4D5E', '#9E1A33'), 3, [ 0, -34 * s, 0, 32 * s ]);
        c.fillStyle = '#BFF2FF';
        rrPath(c, 18 * s, -30 * s, 13 * s, 10 * s, 3);
        c.fill();
        c.strokeStyle = '#E9EEF4';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(-32 * s, -32 * s);
        c.lineTo(8 * s, -32 * s);
        c.moveTo(-32 * s, -38 * s);
        c.lineTo(8 * s, -38 * s);

        for (let i = 0; i < 6; i++)
        {
            c.moveTo((-30 + i * 7) * s, -32 * s);
            c.lineTo((-30 + i * 7) * s, -38 * s);
        }

        c.stroke();
        c.fillStyle = '#FFC24A';
        c.fillRect(-30 * s, -16 * s, 42 * s, 4 * s);
        [ -22, 24 ].forEach((x) =>
        {
            J(c, (cc) => circ(cc, x * s, -2 * s, 8 * s), MTL('#262A38', '#10121A'), 2, [ 0, -10, 0, 16 ]);
            circ(c, x * s, -2 * s, 3 * s);
            c.fillStyle = '#C9D3DE';
            c.fill();
        });
        J(c, (cc) => rrPath(cc, 20 * s, -40 * s, 8 * s, 6 * s, 2), MTL('#3BDDB0', '#1BA584'), 1, [ 0, -40, 0, 6 ]);
    },
    lavaPool (c, s)
    {
        c.save();
        c.scale(1, 0.55);
        jelly(c, (cc) => ell(cc, 0, 0, 36 * s, 28 * s), '#3A1A2A', '#14030C', 6, { box: [ 0, -28, 0, 56 ], light: '#5E3446', inner: false });
        const g = c.createRadialGradient(0, 2, 2, 0, 2, 28 * s);
        g.addColorStop(0, '#FFD27A');
        g.addColorStop(0.5, '#FF7A22');
        g.addColorStop(1, '#C42E10');
        ell(c, 0, 2, 28 * s, 20 * s);
        c.fillStyle = g;
        c.fill();
        c.restore();
        c.save();
        c.globalCompositeOperation = 'lighter';
        glow(c, 0, 0, 44 * s, '#FF6A1A', 0.35);
        c.restore();
    },

    // ---------- пустыня ----------
    cactus (c, s)
    {
        shadowEll(c, 2, 3, 26 * s, 6 * s, 0.22);
        // Горшок.
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(-15 * s, -16 * s);
            cc.lineTo(15 * s, -16 * s);
            cc.lineTo(11 * s, 0);
            cc.lineTo(-11 * s, 0);
            cc.closePath();
        }, MTL('#FF8A5C', '#C2502A'), 3, [ 0, -16 * s, 0, 16 * s ]);
        J(c, (cc) => rrPath(cc, -17 * s, -20 * s, 34 * s, 7 * s, 3), MTL('#FFA77E', '#C2502A'), 2, [ 0, -20 * s, 0, 7 * s ]);
        const green = MTL('#5BCF6A', '#2C8A42');
        J(c, (cc) => rrPath(cc, -7 * s, -62 * s, 14 * s, 44 * s, 7 * s), green, 2, [ 0, -62 * s, 0, 44 * s ]);
        J(c, (cc) => rrPath(cc, -19 * s, -48 * s, 10 * s, 22 * s, 5 * s), green, 2, [ 0, -48 * s, 0, 22 * s ]);
        J(c, (cc) => rrPath(cc, -19 * s, -32 * s, 16 * s, 8 * s, 4 * s), green, 1, [ 0, -32 * s, 0, 8 * s ]);
        J(c, (cc) => rrPath(cc, 9 * s, -54 * s, 10 * s, 20 * s, 5 * s), green, 2, [ 0, -54 * s, 0, 20 * s ]);
        J(c, (cc) => rrPath(cc, 3 * s, -40 * s, 16 * s, 8 * s, 4 * s), green, 1, [ 0, -40 * s, 0, 8 * s ]);
        // Цветок на макушке.
        c.fillStyle = '#FF6A8A';
        [ 0, 1, 2, 3, 4 ].forEach((i) =>
        {
            const a = (i / 5) * TAU;
            circ(c, Math.cos(a) * 4 * s, -64 * s + Math.sin(a) * 4 * s, 3.4 * s);
            c.fill();
        });
        circ(c, 0, -64 * s, 2.4 * s);
        c.fillStyle = '#FFE27A';
        c.fill();
    },
    pyramid (c, s)
    {
        shadowEll(c, 4, 3, 36 * s, 7 * s, 0.22);
        const tri = (cc: C) =>
        {
            cc.beginPath();
            cc.moveTo(0, -46 * s);
            cc.lineTo(34 * s, 0);
            cc.lineTo(-34 * s, 0);
            cc.closePath();
        };
        J(c, tri, MTL('#FFD27A', '#C98A3E'), 4, [ 0, -46 * s, 0, 46 * s ]);
        // Тёмный бок и кирпичики.
        c.fillStyle = 'rgba(160,90,30,.28)';
        c.beginPath();
        c.moveTo(0, -46 * s);
        c.lineTo(34 * s, 0);
        c.lineTo(6 * s, 0);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(160,90,30,.35)';
        c.lineWidth = 1.6;
        [ -12, -24, -35 ].forEach((y) =>
        {
            const w = (46 + y) / 46 * 34;
            c.beginPath();
            c.moveTo(-w * s, y * s);
            c.lineTo(w * s, y * s);
            c.stroke();
        });
        J(c, (cc) => rrPath(cc, -6 * s, -12 * s, 12 * s, 12 * s, 5 * s), MTL('#7A4A22', '#4A2A10'), 0, [ 0, -12 * s, 0, 12 * s ]);
    },

    // ---------- мороз ----------
    snowman (c, s)
    {
        shadowEll(c, 2, 3, 26 * s, 6 * s, 0.2, '#1F4E8C');
        const snow = MTL('#FFFFFF', '#AFCDEB');
        J(c, (cc) => circ(cc, 0, -15 * s, 17 * s), snow, 3, [ 0, -32 * s, 0, 34 * s ]);
        J(c, (cc) => circ(cc, 0, -40 * s, 12 * s), snow, 3, [ 0, -52 * s, 0, 24 * s ]);
        // Шарф и ведёрко.
        J(c, (cc) => rrPath(cc, -12 * s, -31 * s, 24 * s, 6 * s, 3), MTL('#FF4D5E', '#B81F3C'), 1, [ 0, -31 * s, 0, 6 * s ]);
        J(c, (cc) => rrPath(cc, 4 * s, -31 * s, 6 * s, 14 * s, 3), MTL('#FF4D5E', '#B81F3C'), 1, [ 0, -31 * s, 0, 14 * s ]);
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(-9 * s, -50 * s);
            cc.lineTo(9 * s, -50 * s);
            cc.lineTo(6 * s, -63 * s);
            cc.lineTo(-6 * s, -63 * s);
            cc.closePath();
        }, MTL('#2F8CFF', '#1A55C4'), 2, [ 0, -63 * s, 0, 13 * s ]);
        c.fillStyle = INK;
        [ [ -4, -43 ], [ 4, -43 ], [ 0, -20 ], [ 0, -12 ] ].forEach(([ x, y ]) =>
        {
            circ(c, x * s, y * s, 1.8 * s);
            c.fill();
        });
        c.fillStyle = '#FF8A3D';
        c.beginPath();
        c.moveTo(0, -40 * s);
        c.lineTo(11 * s, -38 * s);
        c.lineTo(0, -36 * s);
        c.closePath();
        c.fill();
    },
    pine (c, s)
    {
        shadowEll(c, 2, 3, 26 * s, 6 * s, 0.2, '#1F4E8C');
        J(c, (cc) => rrPath(cc, -4 * s, -12 * s, 8 * s, 12 * s, 2), MTL('#9A5A24', '#5E3410'), 2, [ 0, -12 * s, 0, 12 * s ]);
        const tier = (y: number, w: number, h: number) => (cc: C) =>
        {
            cc.beginPath();
            cc.moveTo(0, (y - h) * s);
            cc.lineTo(w * s, y * s);
            cc.lineTo(-w * s, y * s);
            cc.closePath();
        };
        const green = MTL('#2CA86A', '#16704A');
        J(c, tier(-10, 24, 24), green, 3, [ 0, -34 * s, 0, 24 * s ]);
        J(c, tier(-26, 19, 22), green, 3, [ 0, -48 * s, 0, 22 * s ]);
        J(c, tier(-40, 14, 22), green, 3, [ 0, -62 * s, 0, 22 * s ]);
        // Снег на лапах.
        c.fillStyle = '#FFFFFF';
        [ [ -10, -13, 7 ], [ 9, -14, 6 ], [ -6, -29, 6 ], [ 7, -30, 5 ], [ 0, -46, 5 ] ].forEach(([ x, y, r ]) =>
        {
            ell(c, x * s, y * s, r * s, 2.6 * s);
            c.fill();
        });
        starPath(c, 0, -63 * s, 6 * s);
        c.fillStyle = '#FFD23A';
        c.fill();
    },
    snowballs (c, s)
    {
        [ [ -9, 0, 9 ], [ 8, 2, 7 ], [ 0, -9, 6 ] ].forEach(([ x, y, r ]) =>
        {
            shadowEll(c, x * s, (y + r * 0.6) * s, r * s, 2.4 * s, 0.16, '#1F4E8C');
            J(c, (cc) => circ(cc, x * s, (y - r * 0.4) * s, r * s), MTL('#FFFFFF', '#AFCDEB'), 2, [ 0, (y - r) * s, 0, r * 2 * s ]);
        });
    },

    // ---------- джунгли ----------
    palm (c, s)
    {
        shadowEll(c, 4, 3, 30 * s, 6 * s, 0.22);
        c.lineCap = 'round';
        [ [ '#7A4A22', 9 ], [ '#C07A3C', 6 ] ].forEach(([ col, lw ]) =>
        {
            c.strokeStyle = col as string;
            c.lineWidth = (lw as number) * s;
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(-8 * s, -30 * s, 4 * s, -58 * s);
            c.stroke();
        });
        const leaf = (rot: number, len: number) =>
        {
            c.save();
            c.translate(4 * s, -58 * s);
            c.rotate(rot);
            jelly(c, (cc) =>
            {
                cc.beginPath();
                cc.moveTo(0, 0);
                cc.quadraticCurveTo(len * 0.5 * s, -12 * s, len * s, 4 * s);
                cc.quadraticCurveTo(len * 0.5 * s, 2 * s, 0, 0);
                cc.closePath();
            }, '#5BCF3A', '#2C8F22', 2, { box: [ 0, -12 * s, 0, 16 * s ], inner: false });
            c.restore();
        };
        leaf(-2.6, 30);
        leaf(-0.5, 30);
        leaf(-1.6, 24);
        leaf(-3.4, 22);
        leaf(0.3, 22);
        c.fillStyle = '#8A5A34';
        [ [ -2, -55 ], [ 6, -54 ] ].forEach(([ x, y ]) =>
        {
            circ(c, x * s, y * s, 3.6 * s);
            c.fill();
        });
    },
    flowerBush (c, s)
    {
        shadowEll(c, 2, 3, 30 * s, 6 * s, 0.2);
        const green = MTL('#5BCF3A', '#2C8F22');
        J(c, (cc) => circ(cc, -12 * s, -14 * s, 14 * s), green, 3, [ 0, -28 * s, 0, 28 * s ]);
        J(c, (cc) => circ(cc, 12 * s, -14 * s, 13 * s), green, 3, [ 0, -27 * s, 0, 26 * s ]);
        J(c, (cc) => circ(cc, 0, -24 * s, 15 * s), green, 3, [ 0, -39 * s, 0, 30 * s ]);
        ([ [ -12, -20, '#FF6A8A' ], [ 6, -30, '#FFC93A' ], [ 14, -12, '#FF8A3D' ], [ -2, -12, '#FF6A8A' ] ] as const).forEach(([ x, y, col ]) =>
        {
            flowerAt(c, x * s, y * s, 5 * s, col);
        });
    },
    flowers (c, s)
    {
        ([ [ -10, 0, '#FF6A8A' ], [ 8, 4, '#FFC93A' ], [ 1, -8, '#FF8A3D' ] ] as const).forEach(([ x, y, col ]) =>
        {
            c.strokeStyle = '#2C8F22';
            c.lineWidth = 2.5;
            c.beginPath();
            c.moveTo(x * s, (y + 8) * s);
            c.lineTo(x * s, y * s);
            c.stroke();
            flowerAt(c, x * s, y * s, 6 * s, col);
        });
    },

    // ---------- космос ----------
    rocket (c, s)
    {
        shadowEll(c, 2, 3, 26 * s, 6 * s, 0.24, '#1E1650');
        // Стабилизаторы.
        [ -1, 1 ].forEach((sd) => J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(sd * 8 * s, -26 * s);
            cc.lineTo(sd * 20 * s, -4 * s);
            cc.lineTo(sd * 8 * s, -8 * s);
            cc.closePath();
        }, MTL('#FF4D5E', '#B81F3C'), 2, [ 0, -26 * s, 0, 22 * s ]));
        J(c, (cc) =>
        {
            cc.beginPath();
            cc.moveTo(0, -66 * s);
            cc.quadraticCurveTo(14 * s, -48 * s, 11 * s, -6 * s);
            cc.lineTo(-11 * s, -6 * s);
            cc.quadraticCurveTo(-14 * s, -48 * s, 0, -66 * s);
            cc.closePath();
        }, MTL('#FFF3DA', '#B8A8D8'), 3, [ 0, -66 * s, 0, 60 * s ]);
        J(c, (cc) => circ(cc, 0, -40 * s, 6.5 * s), MTL('#7FE9FF', '#3B2F8A'), 2, [ 0, -46 * s, 0, 13 * s ]);
        c.fillStyle = '#FF4D5E';
        c.beginPath();
        c.moveTo(0, -66 * s);
        c.quadraticCurveTo(7 * s, -58 * s, 9 * s, -52 * s);
        c.lineTo(-9 * s, -52 * s);
        c.quadraticCurveTo(-7 * s, -58 * s, 0, -66 * s);
        c.fill();
        // Пламя.
        c.fillStyle = '#FFC93A';
        ell(c, 0, -1 * s, 6 * s, 7 * s);
        c.fill();
        c.fillStyle = '#FF8A3D';
        ell(c, 0, -3 * s, 3.4 * s, 4.4 * s);
        c.fill();
    },
    planetToy (c, s)
    {
        shadowEll(c, 2, 3, 30 * s, 6 * s, 0.22, '#1E1650');
        J(c, (cc) => rrPath(cc, -3 * s, -18 * s, 6 * s, 18 * s, 2), MTL('#9AA8C8', '#4A5678'), 1, [ 0, -18 * s, 0, 18 * s ]);
        J(c, (cc) => ell(cc, 0, -1 * s, 14 * s, 5 * s), MTL('#9AA8C8', '#4A5678'), 2, [ 0, -6 * s, 0, 10 * s ]);
        J(c, (cc) => circ(cc, 0, -36 * s, 18 * s), MTL('#B89CFF', '#6A4CC8'), 3, [ 0, -54 * s, 0, 36 * s ]);
        c.strokeStyle = '#FFE27A';
        c.lineWidth = 3.5 * s;
        ell(c, 0, -36 * s, 30 * s, 8 * s, -0.25);
        c.stroke();
        c.fillStyle = 'rgba(255,255,255,.35)';
        circ(c, -7 * s, -42 * s, 5 * s);
        c.fill();
    },
    stars (c, s)
    {
        ([ [ -10, -4, 7, '#FFE27A' ], [ 9, 2, 5, '#FFFFFF' ], [ 2, -14, 4, '#7FE9FF' ] ] as const).forEach(([ x, y, r, col ]) =>
        {
            starPath(c, x * s, y * s, r * s);
            c.fillStyle = col;
            c.fill();
        });
    }
};

export function drawItem (c: C, d: DecorItem): void
{
    at(c, d.x, d.y, () => ITEMS[d.kind](c, d.s), d.flip);
}

// ---------- переход между главами: табличка на столбиках из кубиков ----------

const BLOCKS = [ [ '#FF5468', '#C42446' ], [ '#2F8CFF', '#1A55C4' ], [ '#FFC93A', '#D4860E' ], [ '#5BCF3A', '#2C8F22' ], [ '#A65CFF', '#6A2ED0' ] ];

function block (c: C, x: number, y: number, sz: number, i: number, sym: number): void
{
    const [ f, d ] = BLOCKS[((i % 5) + 5) % 5];
    c.save();
    c.translate(x, y);
    jelly(c, (cc) => rrPath(cc, -sz / 2, -sz / 2, sz, sz, sz * 0.24), f, d, 5, { box: [ 0, -sz / 2, 0, sz ] });
    gloss(c, -sz * 0.08, -sz * 0.3, sz * 0.3, sz * 0.08, 0.5);
    c.fillStyle = '#FFFFFF';
    c.globalAlpha = 0.95;
    const r = sz * 0.2;

    if (sym === 0)
    {
        c.beginPath();
        c.moveTo(0, r * 1.1);
        c.bezierCurveTo(-r * 2, -r * 0.2, -r * 0.8, -r * 1.6, 0, -r * 0.5);
        c.bezierCurveTo(r * 0.8, -r * 1.6, r * 2, -r * 0.2, 0, r * 1.1);
        c.fill();
    }
    else if (sym === 1)
    {
        c.beginPath();
        c.moveTo(0, -r * 1.5);
        c.quadraticCurveTo(r * 1.1, 0, r * 0.9, r * 0.4);
        c.arc(0, r * 0.4, r * 0.9, 0, Math.PI);
        c.quadraticCurveTo(-r * 1.1, 0, 0, -r * 1.5);
        c.fill();
    }
    else if (sym === 2)
    {
        starPath(c, 0, 1, sz * 0.25, sz * 0.12);
        c.fill();
    }
    else if (sym === 3)
    {
        c.beginPath();
        c.moveTo(0, -sz * 0.22);
        c.lineTo(sz * 0.24, sz * 0.18);
        c.lineTo(-sz * 0.24, sz * 0.18);
        c.closePath();
        c.fill();
    }
    else
    {
        c.beginPath();
        c.moveTo(0, -sz * 0.24);
        c.lineTo(sz * 0.2, 0);
        c.lineTo(0, sz * 0.24);
        c.lineTo(-sz * 0.2, 0);
        c.closePath();
        c.fill();
    }

    c.restore();
}

/** Табличка главы ch: «Глава N» и мир. */
function chapterPlate (c: C, ch: number, w: number): void
{
    const h = 50;
    const world = worldOfChapter(ch);
    const look = MAP_LOOK[world];
    const face = look.plate;
    const dark = look.plateDark;
    jelly(c, (cc) => rrPath(cc, -w / 2, -h / 2, w, h, 16), face, dark, 6, { box: [ 0, -h / 2, 0, h ], light: mix(face, '#FFFFFF', 0.18) });
    gloss(c, -w * 0.12, -h * 0.28, w * 0.34, 4, 0.18);
    label(c, STRINGS.map.chapter(ch), 0, -7, 13, look.accent);
    label(c, STRINGS.world[world], 0, 11, 18, CREAM);
}

/** Х таблички над швом под главой ch + 1. */
function gateX (lower: number): number
{
    return Math.min(240 * K, Math.max(150 * K, pathXAtY(seamY(lower))));
}

/** Переход от главы lower к lower + 1: тени столбиков (back) или столбики с табличкой (front). */
function drawGate (c: C, lower: number, part: 'back' | 'front'): void
{
    const y = seamY(lower);
    const x = gateX(lower);
    const half = 96;
    const sz = 34;
    // Номер главы над швом — с 1, как в макете (там главы считались с 0).
    const ch = lower + 1;
    const m = lower;

    at(c, x, y, () =>
    {
        if (part === 'back')
        {
            shadowEll(c, -half, 80, 30, 8, 0.3);
            shadowEll(c, half, 80, 30, 8, 0.3);

            return;
        }

        [ -1, 1 ].forEach((sd) =>
        {
            for (let i = 0; i < 2; i++)
            {
                block(c, sd * half, 62 - i * (sz + 2), sz, m * 3 + i + (sd > 0 ? 2 : 0), (m + i + (sd > 0 ? 1 : 0)) % 5);
            }
        });
        c.save();
        c.translate(0, -14);
        chapterPlate(c, ch, 232);
        c.restore();
    });
}

// ---------- старт и «дальше — новые главы» ----------

function drawStart (c: C): void
{
    at(c, pathX(-0.2), levelY(1) + 120 * K, () =>
    {
        jelly(c, (cc) => rrPath(cc, -64, -20, 128, 40, 14), '#0F4A50', '#08292D', 6, { box: [ 0, -20, 0, 40 ], light: '#1F6A71' });
        label(c, STRINGS.map.start, 0, 0, 20, CREAM);
    });
}

function drawTopFog (c: C, layout: MapLayout): void
{
    const yT = levelY(layout.lastLevel) - 70 * K;
    const world = worldOfChapter(layout.maxChapter);
    const [ r, g, b ] = MAP_LOOK[world].fog;
    const grad = c.createLinearGradient(0, yT - 240 * K, 0, yT + 30 * K);
    grad.addColorStop(0, `rgba(${r},${g},${b},.96)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    c.fillStyle = grad;
    c.fillRect(0, layout.top - 10, MAP_WIDTH, yT + 30 * K - layout.top + 10);

    at(c, MAP_WIDTH / 2, yT - 120 * K, () =>
    {
        jelly(c, (cc) => rrPath(cc, -122, -26, 244, 52, 18), '#FFF3DA', '#E2C79C', 6, { box: [ 0, -26, 0, 52 ] });
        label(c, STRINGS.map.moreTitle, 0, -6, 16, INK);
        c.font = `800 12px ${FONT_BOLD}`;
        c.fillStyle = 'rgba(11,46,51,.7)';
        c.fillText(STRINGS.map.moreHint, 0, 13);
    });
}

// ---------- кусок-глава целиком ----------

/**
 * Статичный фон главы ch (коврик, дорожка, игрушки, табличка) в холсте c высотой (bottom − top).
 * toys — купленные игрушки (см. decorOf).
 * Соседние куски рисуют общие детали у границы одинаково, поэтому стык не виден.
 */
export function drawChapterChunk (c: C, layout: MapLayout, ch: number, current: number, toys: readonly DecorKind[]): void
{
    const top = Math.floor(layout.chapterTop(ch));
    const bottom = Math.ceil(layout.chapterBottom(ch));
    const margin = 140 * K;

    c.save();
    c.translate(0, -top);
    c.beginPath();
    c.rect(0, top, MAP_WIDTH, bottom - top);
    c.clip();

    drawMat(c, layout, top, bottom);

    const seams: number[] = [];

    for (let lower = Math.max(1, ch - 1); lower <= Math.min(layout.maxChapter - 1, ch); lower++)
    {
        const s = seamY(lower);

        if (s > top - margin && s < bottom + margin)
        {
            seams.push(lower);
        }
    }

    seams.forEach((s) => drawGate(c, s, 'back'));

    const near = [ ch - 1, ch, ch + 1 ].filter((n) => n >= 1 && n <= layout.maxChapter);
    drawRoad(c, layout, near, current);

    for (const n of near)
    {
        decorOf(layout, n, toys).forEach((d) =>
        {
            if (d.y > top - margin && d.y < bottom + margin)
            {
                drawItem(c, d);
            }
        });
    }

    seams.forEach((s) => drawGate(c, s, 'front'));

    if (ch === 1)
    {
        drawStart(c);
    }

    if (ch === layout.maxChapter)
    {
        drawTopFog(c, layout);
    }

    c.restore();
}

// ---------- текстуры узлов и значков (манифест) ----------

/** Размеры текстур узлов в пикселях игры и точка центра узла в них. */
export const MAP_NODE_TEX = {
    small: { width: 160, height: 170, cx: 70, cy: 98 },
    current: { width: 176, height: 176, cx: 88, cy: 84 }
} as const;

/** Пройденный узел: кремовый, звёзды дугой сверху (stars — сколько горят), справа снизу — печать-лапка. */
export function drawDoneNode (c: C, world: MapWorld, stars: number): void
{
    const t = MAP_NODE_TEX.small;
    const r = 26;
    at(c, t.cx, t.cy, () =>
    {
        shadowEll(c, 0, 13, 30, 8, MAP_LOOK[world].dark ? 0.45 : 0.22, MAP_LOOK[world].dark ? '#14030C' : '#3C141E');
        jelly(c, (cc) => circ(cc, 0, 0, r), '#FFF3DA', '#D9B98A', 6, { box: [ 0, -r, 0, r * 2 ] });
        gloss(c, -3, -r * 0.55, r * 0.5, r * 0.16, 0.7);
        starArc(c, 0, -r - 9, stars, 8.5);
        // Маленькая печать-лапка Лапкинса: «пройдено».
        drawNodeStamp(c, 24, 18, 0.27, -14);
    });
}

/** Закрытый узел: приглушённый, значок замочка справа снизу. */
export function drawLockedNode (c: C, world: MapWorld): void
{
    const t = MAP_NODE_TEX.small;
    const N = NODE_COLORS[world];
    const r = 26;
    at(c, t.cx, t.cy, () =>
    {
        shadowEll(c, 0, 13, 30, 8, MAP_LOOK[world].dark ? 0.45 : 0.22, MAP_LOOK[world].dark ? '#14030C' : '#3C141E');
        jelly(c, (cc) => circ(cc, 0, 0, r), N.lock[0], N.lock[1], 6, { box: [ 0, -r, 0, r * 2 ] });
        gloss(c, -3, -r * 0.55, r * 0.45, r * 0.14, 0.3);
        c.save();
        c.translate(r * 0.72, r * 0.62);
        circ(c, 0, 1.5, 11);
        c.fillStyle = N.lock[1];
        c.fill();
        circ(c, 0, 0, 11);
        c.fillStyle = MAP_LOOK[world].dark ? '#3A1530' : '#FFF3DA';
        c.fill();
        lockIcon(c, 0, -1, 11, MAP_LOOK[world].dark ? '#C99AB2' : '#9A8E7C', MAP_LOOK[world].dark ? '#7A4A63' : '#6E6352');
        c.restore();
    });
}

/** Текущий уровень: крупный яркий узел в белом ободке (свечение и кольца — отдельно, живые). */
export function drawCurrentNode (c: C, world: MapWorld): void
{
    const t = MAP_NODE_TEX.current;
    const N = NODE_COLORS[world];
    const r = 35;
    at(c, t.cx, t.cy, () =>
    {
        shadowEll(c, 0, 16, 38, 10, 0.3);
        jelly(c, (cc) => circ(cc, 0, 0, r + 4), '#FFFFFF', '#E2C79C', 8, { box: [ 0, -r, 0, r * 2 ], light: '#FFFFFF', inner: false });
        jelly(c, (cc) => circ(cc, 0, 0, r - 2), N.cur[0], N.cur[1], 4, { box: [ 0, -r, 0, r * 2 ] });
        gloss(c, -4, -r * 0.55, r * 0.5, r * 0.18, 0.55);
    });
}

/** Звезда для плашки счёта (48×48). */
export function drawStarIcon (c: C): void
{
    c.save();
    c.translate(24, 24);
    c.scale(1.9, 1.9);
    star(c, 0, 0, 11, true);
    c.restore();
}

/** Стрелка «к текущему» (вверх; вниз — поворотом), 48×48. */
export function drawArrowIcon (c: C): void
{
    c.strokeStyle = INK;
    c.lineWidth = 6.5;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(24, 40);
    c.lineTo(24, 10);
    c.moveTo(10, 24);
    c.lineTo(24, 10);
    c.lineTo(38, 24);
    c.stroke();
}

/** Вертикальная белая полоса «плотно внизу → прозрачно вверху» (затемнения у краёв экрана, красится tint-ом). */
export function drawFadeStrip (c: C, w: number, h: number): void
{
    const g = c.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, 'rgba(255,255,255,.98)');
    g.addColorStop(0.45, 'rgba(255,255,255,.75)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
}

/** Подписи плашки главы: «Глава N» и мир. */
export function chapterLabel (ch: number): { title: string; world: string; worldId: MapWorld }
{
    const worldId = chapterInfo(ch).threatType;

    return { title: STRINGS.map.chapter(ch), world: STRINGS.world[worldId], worldId };
}
