import type { HeroOutfit } from '../../core/level';

// Общий «набор» рисования мишки Лапкинса: геометрия, винил-материал, скелет, материалы образов.
// Используется heroArt.ts (мишка и образы воды/лавы) и heroWorlds.ts (образы новых миров).
// Координаты — «единицы мишки»: x = 0 — середина, y = 0 — ступни, вверх — отрицательные y.

export type HeroState = 'calm' | 'panic' | 'saved';

export type Ctx = CanvasRenderingContext2D;
export type P = [ number, number ];
/** Материал «винила»: основной цвет, светлый (верх, блик) и тёмный (толщина, контур). */
export interface Mat { readonly b: string; readonly l: string; readonly d: string }

export const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, u: number): number => a + (b - a) * u;
export const m = (b: string, l: string, d: string): Mat => ({ b, l, d });

// ---------- геометрия: все фигуры — замкнутые списки точек ----------

export function xf (p: P[], x: number, y: number, rot = 0, sx = 1, sy = 1): P[]
{
    const c = Math.cos(rot);
    const s = Math.sin(rot);

    return p.map(([ px, py ]) => [ x + (px * sx) * c - (py * sy) * s, y + (px * sx) * s + (py * sy) * c ]);
}

export function ellPts (cx: number, cy: number, rx: number, ry: number, rot = 0, n = 0): P[]
{
    n = n || Math.max(24, Math.round((rx + ry) * 1.9));
    const p: P[] = [];

    for (let i = 0; i < n; i++)
    {
        const a = i / n * TAU;
        p.push([ Math.cos(a) * rx, Math.sin(a) * ry ]);
    }

    return xf(p, cx, cy, rot);
}

/** Суперэллипс («сквиркл») w × h, e — степень (2 — эллипс, больше — квадратнее). */
export function sqPts (cx: number, cy: number, w: number, h: number, e = 3): P[]
{
    const n = Math.round((w + h) * 1.3);
    const p: P[] = [];

    for (let i = 0; i < n; i++)
    {
        const a = i / n * TAU;
        const c = Math.cos(a);
        const s = Math.sin(a);
        p.push([ Math.sign(c) * Math.pow(Math.abs(c), 2 / e) * w / 2, Math.sign(s) * Math.pow(Math.abs(s), 2 / e) * h / 2 ]);
    }

    return xf(p, cx, cy);
}

/** Полуширина суперэллипса на высоте k (−1..1). */
export const sqHalf = (rx: number, e: number, k: number): number => rx * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(k), e)), 1 / e);

/** «Капсула» от (x1, y1) до (x2, y2) радиуса r (рука). */
export function capPts (x1: number, y1: number, x2: number, y2: number, r: number): P[]
{
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p: P[] = [];
    const n = Math.max(10, Math.round(r * 1.6));

    for (let i = 0; i <= n; i++)
    {
        const b = a - Math.PI / 2 + i / n * Math.PI;
        p.push([ x2 + Math.cos(b) * r, y2 + Math.sin(b) * r ]);
    }

    for (let i = 0; i <= n; i++)
    {
        const b = a + Math.PI / 2 + i / n * Math.PI;
        p.push([ x1 + Math.cos(b) * r, y1 + Math.sin(b) * r ]);
    }

    return p;
}

export function rrPts (x: number, y: number, w: number, h: number, r: number): P[]
{
    const p: P[] = [];
    const k = 6;
    r = Math.min(r, w / 2, h / 2);
    const corners: [ number, number, number ][] = [
        [ x + w - r, y + r, -Math.PI / 2 ], [ x + w - r, y + h - r, 0 ], [ x + r, y + h - r, Math.PI / 2 ], [ x + r, y + r, Math.PI ]
    ];

    for (const [ cx, cy, a0 ] of corners)
    {
        for (let i = 0; i <= k; i++)
        {
            const a = a0 + i / k * Math.PI / 2;
            p.push([ cx + Math.cos(a) * r, cy + Math.sin(a) * r ]);
        }
    }

    return p;
}

/** Замкнутый сплайн Катмулла — Рома через опорные точки. */
export function smooth (ctrl: P[], per = 8): P[]
{
    const p: P[] = [];
    const n = ctrl.length;

    for (let i = 0; i < n; i++)
    {
        const p0 = ctrl[(i - 1 + n) % n];
        const p1 = ctrl[i];
        const p2 = ctrl[(i + 1) % n];
        const p3 = ctrl[(i + 2) % n];

        for (let j = 0; j < per; j++)
        {
            const t = j / per;
            const t2 = t * t;
            const t3 = t2 * t;
            const at = (k: 0 | 1): number => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
            p.push([ at(0), at(1) ]);
        }
    }

    return p;
}

export function leafPts (x: number, y: number, len: number, wid: number, rot: number): P[]
{
    const p: P[] = [];
    const n = 14;

    for (let i = 0; i <= n; i++)
    {
        const s = i / n;
        p.push([ wid * Math.sin(Math.PI * s) * (1 - 0.3 * s), -len * s ]);
    }

    for (let i = n - 1; i > 0; i--)
    {
        const s = i / n;
        p.push([ -wid * Math.sin(Math.PI * s) * (1 - 0.3 * s), -len * s ]);
    }

    return xf(p, x, y, rot);
}

/** Округлое сердечко w × h с центром в (x, y). */
export function heartPts (x: number, y: number, w: number, h: number): P[]
{
    const p: P[] = [];
    const n = 40;

    for (let i = 0; i < n; i++)
    {
        const a = i / n * TAU;
        const s = Math.sin(a);
        p.push([ 16 * s * s * s, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) ]);
    }

    return xf(p, x, y + h * 0.06, 0, w / 32, h / 29);
}

export function starPts (x: number, y: number, r: number, ri: number, rot = 0, k = 5): P[]
{
    const p: P[] = [];

    for (let i = 0; i < k * 2; i++)
    {
        const a = rot - Math.PI / 2 + i * Math.PI / k;
        const rr = i % 2 ? ri : r;
        p.push([ x + Math.cos(a) * rr, y + Math.sin(a) * rr ]);
    }

    return p;
}

/** Квадратичная кривая Безье a → c с опорой b (точки). */
export function qPts (a: P, b: P, c: P, n = 12): P[]
{
    const p: P[] = [];

    for (let i = 0; i <= n; i++)
    {
        const t = i / n;
        const u = 1 - t;
        p.push([ u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1] ]);
    }

    return p;
}

export function pathOf (pts: P[], closed = true): Path2D
{
    const path = new Path2D();
    pts.forEach(([ x, y ], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));

    if (closed)
    {
        path.closePath();
    }

    return path;
}

export function bbox (pts: P[]): [ number, number, number, number ]
{
    let a = 1e9;
    let b = 1e9;
    let c = -1e9;
    let d = -1e9;

    for (const [ x, y ] of pts)
    {
        a = Math.min(a, x);
        b = Math.min(b, y);
        c = Math.max(c, x);
        d = Math.max(d, y);
    }

    return [ a, b, c - a, d - b ];
}

// ---------- материал: глянцевый винил с толщиной «как у плиток» ----------

export interface PaintOpts { readonly th?: number; readonly nogloss?: boolean }

export function paint (c: Ctx, pts: P[], M: Mat, o: PaintOpts = {}): void
{
    const path = pathOf(pts);
    const [ bx, by, bw, bh ] = bbox(pts);
    // Толщина: тёмная копия, сдвинутая вниз.
    const th = o.th ?? Math.min(5, bh * 0.08);

    if (th > 0)
    {
        c.save();
        c.translate(0, th);
        c.fillStyle = M.d;
        c.fill(path);
        c.restore();
    }

    const g = c.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, M.l);
    g.addColorStop(0.42, M.b);
    g.addColorStop(1, M.b);
    c.fillStyle = g;
    c.fill(path);

    c.save();
    c.clip(path);
    c.strokeStyle = M.d;
    c.globalAlpha = 0.35;
    c.lineWidth = 4;
    c.save();
    c.translate(0, 2.5);
    c.stroke(path);
    c.restore();

    if (!o.nogloss)
    {
        c.globalAlpha = 0.5;
        c.fillStyle = '#FFFFFF';
        c.beginPath();
        c.ellipse(bx + bw * 0.42, by + bh * 0.2, bw * 0.3, Math.max(2, bh * 0.1), -0.15, 0, TAU);
        c.fill();
        c.globalAlpha = 0.8;
        c.beginPath();
        c.arc(bx + bw * 0.2, by + bh * 0.26, Math.max(1.2, Math.min(bw, bh) * 0.045), 0, TAU);
        c.fill();
    }

    c.restore();
    c.globalAlpha = 0.6;
    c.strokeStyle = M.d;
    c.lineWidth = 1.4;
    c.stroke(path);
    c.globalAlpha = 1;
}

/** Трубка (шланг, оправа маски, ремешок): тёмная тень, основной цвет, светлый блик. */
export function tube (c: Ctx, pts: P[], w: number, M: Mat, closed = false): void
{
    const path = pathOf(pts, closed);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.strokeStyle = M.d;
    c.lineWidth = w + 2;
    c.save();
    c.translate(0, 2);
    c.stroke(path);
    c.restore();
    c.strokeStyle = M.b;
    c.lineWidth = w;
    c.stroke(path);
    c.strokeStyle = M.l;
    c.globalAlpha = 0.7;
    c.lineWidth = Math.max(1, w * 0.3);
    c.save();
    c.translate(-w * 0.12, -w * 0.18);
    c.stroke(path);
    c.restore();
    c.globalAlpha = 1;
}

export function flat (c: Ctx, pts: P[], col: string, a = 1): void
{
    c.globalAlpha = a;
    c.fillStyle = col;
    c.fill(pathOf(pts));
    c.globalAlpha = 1;
}

/** Наша эмблема — лапка (подушечка и четыре пальчика). */
export function paw (c: Ctx, x: number, y: number, s: number, col: string): void
{
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y + s * 0.35, s * 0.62, s * 0.5, 0, 0, TAU);
    c.fill();

    for (const [ dx, dy ] of [ [ -0.62, -0.25 ], [ -0.22, -0.62 ], [ 0.22, -0.62 ], [ 0.62, -0.25 ] ])
    {
        c.beginPath();
        c.ellipse(x + dx * s, y + dy * s, s * 0.2, s * 0.25, dx * 0.5, 0, TAU);
        c.fill();
    }
}

export function sparkle (c: Ctx, x: number, y: number, r: number, col: string, a = 1): void
{
    flat(c, starPts(x, y, r, r * 0.32, 0, 4), col, a);
}

// ---------- «скелет» мишки (Б2, мордочка крупнее, чем в макете) ----------

export const RIG = {
    fur: m('#45DAB0', '#AEF4DD', '#16977A'),
    furL: m('#CFF6E4', '#F0FFF8', '#86CFB4'),
    head: { x: 0, y: -118, rx: 72, ry: 55, e: 2.35 },
    body: { x: 0, y: -40, rx: 45, ry: 33, e: 2.3 },
    ears: { dx: 51, y: -160, rx: 18, ry: 17, inner: 0.55 },
    legs: { dx: 21, y: -10, rx: 17, ry: 12 },
    sh: { x: 37, y: -58 },
    armW: 21,
    handR: 12,
    armLen: 27,
    muzzle: { y: -93, rx: 28.5, ry: 19.5 },
    eye: { dx: 33, y: -116, rx: 10.8, ry: 10.8 },
    nose: { y: -102, w: 18, h: 14, col: '#4A1D45' },
    /** Рот и его масштаб (рот в макете мелкий для игры). */
    mouth: { y: -89, k: 1.3 },
    cheek: { dx: 51, y: -96, rx: 12, ry: 7.5, a: 0.66 },
    belly: { rx: 0.56, ry: 0.58 },
    leaf: { x: 2, y: -171, s: 1.1 },
    /** Маска водолаза поднята на лоб. */
    maskY: -147
} as const;

export type Rig = typeof RIG;

export const headPts = (hy: number): P[] => sqPts(RIG.head.x, hy, RIG.head.rx * 2, RIG.head.ry * 2, RIG.head.e);
export const bodyPts = (): P[] => sqPts(RIG.body.x, RIG.body.y, RIG.body.rx * 2, RIG.body.ry * 2, RIG.body.e);
export const hatY = (hy: number): number => hy - RIG.head.ry * 0.74;

/**
 * Линии для подъёма жидкости (в единицах мишки от ступней; только картинка, игровые значения не меняются):
 * угроза 0 — пол, порог паники — грудь (верх животика: в начале уровня костюм почти весь над поверхностью),
 * угроза 1 — подбородок (низ мордочки: в панике всё лицо — глаза, рот, лапки на щеках, пот — над поверхностью).
 */
export const HERO_LINES = {
    chest: -46,
    /** Чуть ниже низа мордочки: гребни волн и кромка лавы не задевают открытый рот паники. */
    chin: RIG.muzzle.y + RIG.muzzle.ry + 6,
    /** Верх головы (без ушей и шапок), виски — для реплик и капель пота. */
    headTop: RIG.head.y - RIG.head.ry,
    headRx: RIG.head.rx,
    headY: RIG.head.y
} as const;

// ---------- материалы образов ----------

export const MT = {
    wet: m('#FFC93A', '#FFE9A0', '#C98A12'), coral: m('#FF4D5E', '#FF8A96', '#B81F3C'), fire: m('#E8483A', '#FF8A6E', '#9E2219'),
    boot: m('#2A2D3A', '#565B70', '#111219'), black: m('#262A38', '#4F566E', '#10121A'), white: m('#F2F6FA', '#FFFFFF', '#A9B8C8'),
    grey: m('#9AA8B8', '#C9D3DE', '#66768A'), gold: m('#FFC93A', '#FFF1B0', '#B97E0C'), brown: m('#8A5A34', '#B98656', '#5A3518'),
    glove: m('#FFE27A', '#FFF6C8', '#C9961E'), mint: m('#3BDDB0', '#A8F3DC', '#1BA584'),
    ninja: m('#30334F', '#5B6088', '#161829'), paper: m('#FFF3DA', '#FFFFFF', '#D9BE90'),
    hero: m('#A65CFF', '#CFA2FF', '#6A2FC4'), cape: m('#FFB13B', '#FFD98A', '#C46A12'),
    tri: m('#3A2238', '#6B4766', '#1C0E1B'), robe: m('#3D3FA8', '#6E72E8', '#20226E'),
    trench: m('#C8954D', '#EDC487', '#8A5F25'), fedora: m('#4E4152', '#7A6A80', '#2A2130'),
    leather: m('#2A2733', '#5A5468', '#121016'), red: m('#E8384F', '#FF7F8F', '#A31B32'), tee: m('#FFF3DA', '#FFFFFF', '#E2C79C')
} as const;

export const PINK_IN = m('#FFB8C6', '#FFE0E7', '#E88AA0');
export const LEAF_STEM = m('#2F9E4A', '#6BD66B', '#1E6B30');
export const LEAF_A = m('#5BCF3A', '#B5F58F', '#2E8A22');
export const LEAF_B = m('#4CC23A', '#A6EE82', '#2E8A22');

export type PropKind = 'hose' | 'walkie' | 'scroll' | 'spyglass' | 'wand' | 'magnifier';

/** Образ: материалы одежды и «слои» поверх мишки (все необязательны). */
export interface Outfit
{
    readonly body?: Mat;
    readonly legs?: Mat;
    readonly sleeve?: Mat;
    readonly glove?: Mat;
    /** Предмет в правой лапе (в покое и радости; в панике лапы у щёк). */
    readonly prop?: PropKind;
    /** Свой предмет в правой лапе (новые миры): рисуется в точке лапы. */
    propDraw? (c: Ctx, x: number, y: number, state: HeroState): void;
    back? (c: Ctx, R: Rig): void;
    deco? (c: Ctx, R: Rig): void;
    feet? (c: Ctx, R: Rig): void;
    front? (c: Ctx, R: Rig): void;
    faceUnder? (c: Ctx, R: Rig, hy: number): void;
    head? (c: Ctx, R: Rig, hy: number, state: HeroState): void;
    over? (c: Ctx, R: Rig, hy: number): void;
    /** Где листик мяты, если шапка закрывает макушку: x, y, наклон. */
    leaf? (R: Rig, hy: number): P | [ number, number, number ];
    /** Особая поза лап в покое (рок-звезда держит гитару). */
    hold? (R: Rig): [ P, P ];
}


export type OutfitMap = Partial<Record<HeroOutfit, Outfit>>;
