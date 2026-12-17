import type { SealId } from '../../core/goods';
import { drawLeaf, heartPts } from './heroArt';
import { skin } from './skin';

// Знак Лапкинса — «Лапка-печать» (утверждённый вариант А из design-demos/paw-logo.html).
// Желейная мятная печать с волнистым краем, пунктирным кольцом, четырьмя кремовыми пальчиками,
// сливовой подушечкой-сердечком (как нос мишки) и листиком мяты сверху.
// Всё рисуется в Canvas 2D один раз в текстуры. Координаты печати — «единицы макета»: радиус края ≈ 58.

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
/** Плотный шрифт (как FONT_HEAVY в ui.ts; без импорта — модуль не тянет Phaser). */
const FONT = '"Segoe UI Black", "Arial Black", system-ui, -apple-system, Roboto, "Noto Sans", Arial, sans-serif';
const INK = '#0B2E33';
const CREAM = '#FFF3DA';

/** Цвета желе: стопы градиента сверху вниз и цвет толщины. */
interface Jelly { readonly stops: readonly [ number, string ][]; readonly dark: string }

const MINT: Jelly = { stops: [ [ 0, '#A8F3DC' ], [ 0.55, '#3BDDB0' ], [ 1, '#2CC69C' ] ], dark: '#14876B' };
const CREAM_J: Jelly = { stops: [ [ 0, '#FFFFFF' ], [ 0.6, '#FFF3DA' ], [ 1, '#F6E2BE' ] ], dark: '#D9BE90' };
const PLUM: Jelly = { stops: [ [ 0, '#8A4A80' ], [ 0.6, '#4A1D45' ], [ 1, '#3A1236' ] ], dark: '#22091F' };

/** Цвета печати на карте и на победе (магазин). */
const SEAL: Readonly<Record<SealId, Jelly>> = {
    mint: MINT,
    blueberry: { stops: [ [ 0, '#C3CEFF' ], [ 0.55, '#7F95F5' ], [ 1, '#6A80E6' ] ], dark: '#3A4BA8' },
    raspberry: { stops: [ [ 0, '#FFC9DE' ], [ 0.55, '#FF82B2' ], [ 1, '#F26A9E' ] ], dark: '#B8336B' }
};

/** Размеры текстур печати: px на единицу макета и центр печати в текстуре. */
export const PAW_STAMP_TEX = {
    /** Крупная (логотип, загрузка). */
    big: { scale: 3.4, width: 440, height: 540, cx: 220, cy: 300 },
    /** Маленькая (бегунок загрузки). */
    small: { scale: 0.8, width: 104, height: 128, cx: 52, cy: 71 },
    /** Печать «СПАСЁН • УРОВЕНЬ N» на победе (перерисовывается под номер уровня). */
    ring: { scale: 1.7, width: 230, height: 270, cx: 115, cy: 150 }
} as const;

/** Надпись «Лапкинс» + «Pawkins»: px на единицу макета и размер текстуры (центр — середина). */
export const BRAND_WORD_TEX = { scale: 1.8, width: 560, height: 260 } as const;

function grad (c: Ctx, J: Jelly, y0: number, y1: number): CanvasGradient
{
    const g = c.createLinearGradient(0, y0, 0, y1);
    J.stops.forEach(([ at, col ]) => g.addColorStop(at, col));

    return g;
}

/** Волнистый край печати: окружность радиуса r с n волнами амплитуды a (доля радиуса). */
function scallopPath (r: number, n: number, a: number): Path2D
{
    const p = new Path2D();
    const steps = n * 10;

    for (let i = 0; i < steps; i++)
    {
        const t = (i / steps) * TAU;
        const rr = r * (1 + a * Math.cos(n * t));
        const x = Math.cos(t) * rr;
        const y = Math.sin(t) * rr;

        if (i)
        {
            p.lineTo(x, y);
        }
        else
        {
            p.moveTo(x, y);
        }
    }

    p.closePath();

    return p;
}

function heartPath (w: number, h: number, cy: number): Path2D
{
    // heartPts центрирует сердечко чуть ниже, чем макет (сдвиг 0.146·h) — поправляем.
    const pts = heartPts(0, cy - h * 0.146, w, h);
    const p = new Path2D();
    pts.forEach(([ x, y ], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();

    return p;
}

/** Пальчики: центр, радиусы и наклон (градусы); ширина лапки ≈ 100 единиц. */
const TOES: readonly (readonly [ number, number, number, number, number ])[] = [
    [ -37, -8, 11, 13.5, -32 ], [ -14, -33, 11.5, 14, -10 ], [ 14, -33, 11.5, 14, 10 ], [ 37, -8, 11, 13.5, 32 ]
];

export interface PawOpts
{
    readonly toe?: 'cream' | 'mint';
    /** Толщина (сдвиг тёмной копии вниз), единицы лапки. */
    readonly depth?: number;
    /** Блики на пальчиках и подушечке. */
    readonly gloss?: boolean;
}

/** Лапка Лапкинса: 4 пальчика и подушечка-сердечко. Центр (x, y), масштаб s (s = 1 — ширина ≈ 100). */
export function drawPaw (c: Ctx, x: number, y: number, s: number, o: PawOpts = {}): void
{
    const toeJ = o.toe === 'mint' ? MINT : CREAM_J;
    const depth = o.depth ?? 5;
    const heart = heartPath(58, 46, 19);
    const toes = (dy: number, fill: string | CanvasGradient): void =>
    {
        c.fillStyle = fill;

        for (const [ tx, ty, rx, ry, r ] of TOES)
        {
            c.beginPath();
            c.ellipse(tx, ty + dy, rx, ry, r * DEG, 0, TAU);
            c.fill();
        }
    };

    c.save();
    c.translate(x, y);
    c.scale(s, s);

    if (depth > 0)
    {
        toes(depth, toeJ.dark);
        c.save();
        c.translate(0, depth);
        c.fillStyle = PLUM.dark;
        c.fill(heart);
        c.restore();
    }

    toes(0, grad(c, toeJ, -47, 6));
    c.fillStyle = grad(c, PLUM, -4, 42);
    c.fill(heart);

    if (o.gloss !== false)
    {
        c.fillStyle = '#FFFFFF';
        c.globalAlpha = 0.7;

        for (const [ tx, ty, , , r ] of TOES)
        {
            // Блик пальчика повёрнут вместе с ним (как в макете: rotate вокруг центра пальчика).
            const a = r * DEG;
            const dx = -3 * Math.cos(a) + 6 * Math.sin(a);
            const dy = -3 * Math.sin(a) - 6 * Math.cos(a);
            c.beginPath();
            c.ellipse(tx + dx, ty + dy, 4.5, 3, a, 0, TAU);
            c.fill();
        }

        c.globalAlpha = 0.42;
        c.beginPath();
        c.ellipse(-13, 5, 9, 5, -28 * DEG, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
    }

    c.restore();
}

/**
 * Печать целиком с центром в (0, 0), в единицах макета (край ≈ 58, с листиком сверху до ≈ −85, толщина вниз до ≈ 68).
 * ring — надпись по кругу (тогда лапка мельче, надпись внутри пунктира).
 */
export function drawPawStamp (c: Ctx, ring?: string, seal: SealId = 'mint'): void
{
    const J = SEAL[seal];
    const edge = scallopPath(58, 14, 0.045);

    // Толщина и лицо желе.
    c.save();
    c.translate(0, 7);
    c.fillStyle = J.dark;
    c.fill(edge);
    c.restore();
    c.fillStyle = grad(c, J, -61, 61);
    c.fill(edge);
    c.strokeStyle = J.dark;
    c.lineWidth = 1.5;
    c.stroke(edge);

    // Пунктирное кольцо из кремовых точек.
    c.save();
    c.strokeStyle = CREAM;
    c.globalAlpha = 0.95;
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.setLineDash([ 1, 8.6 ]);
    c.beginPath();
    c.arc(0, 0, 46, 0, TAU);
    c.stroke();
    c.restore();

    // Блик.
    c.save();
    c.globalAlpha = 0.45;
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(-20, -36, 20, 8, -24 * DEG, 0, TAU);
    c.fill();
    c.restore();

    if (ring)
    {
        drawRingText(c, ring, 30.5, 14.5);
        drawPaw(c, 0, 3, 0.36, { depth: 4 });
    }
    else
    {
        drawPaw(c, 0, 4, 0.62, { depth: 5 });
    }

    drawLeaf(c, 10, -60, 1.05, 12 * DEG);
}

/**
 * Надпись по кругу: буквы стоят на окружности радиуса r (основание к центру) и делят весь круг поровну —
 * текст замыкается сам на себя без «обрезанного» начала. Первое слово — по центру сверху.
 */
function drawRingText (c: Ctx, text: string, r: number, size: number): void
{
    const chars = [ ...text ];
    let fs = size;
    c.font = `900 ${fs}px ${FONT}`;
    const mid = r + fs * 0.35;
    const circ = TAU * mid;
    let widths = chars.map((ch) => c.measureText(ch).width);
    let total = widths.reduce((a, b) => a + b, 0);

    // Длинный номер уровня — шрифт мельче, чтобы буквы не налезали друг на друга.
    if (total > circ * 0.9)
    {
        fs = fs * (circ * 0.9) / total;
        c.font = `900 ${fs}px ${FONT}`;
        widths = chars.map((ch) => c.measureText(ch).width);
        total = widths.reduce((a, b) => a + b, 0);
    }

    const gap = (circ - total) / chars.length;
    const first = text.indexOf(' ');
    const firstW = widths.slice(0, first < 0 ? chars.length : first).reduce((a, b) => a + b, 0) + gap * Math.max(0, first - 1);
    let a = -firstW / 2 / mid;

    c.save();
    c.fillStyle = CREAM;
    // Тонкая тёмно-мятная обводка — буквы читаются на светлом желе.
    c.strokeStyle = MINT.dark;
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';

    chars.forEach((ch, i) =>
    {
        const half = widths[i] / 2 / mid;
        a += half;
        c.save();
        c.rotate(a);
        c.strokeText(ch, 0, -r);
        c.fillText(ch, 0, -r);
        c.restore();
        a += half + gap / mid;
    });

    c.restore();
}

/** Текстура печати: масштаб и центр — из PAW_STAMP_TEX. */
export function drawPawStampTexture (c: Ctx, size: keyof typeof PAW_STAMP_TEX, ring?: string): void
{
    const t = PAW_STAMP_TEX[size];
    c.save();
    c.translate(t.cx, t.cy);
    c.scale(t.scale, t.scale);
    // Знак игры всегда мятный, печать победы — та, что выбрал игрок.
    drawPawStamp(c, ring, ring ? skin().seal : 'mint');
    c.restore();
}

/** Маленькая печать на пройденном узле карты (рисует mapArt в узел, в единицах узла). */
export function drawNodeStamp (c: Ctx, x: number, y: number, s: number, rotDeg: number): void
{
    c.save();
    c.translate(x, y);
    c.rotate(rotDeg * DEG);
    c.scale(s, s);
    drawPawStamp(c, undefined, skin().seal);
    c.restore();
}

// ---------- надпись «Лапкинс» + «Pawkins» ----------

interface WordOpts
{
    /** Ширина слова (сжатие по горизонтали, как textLength в макете); 0 — как есть. */
    readonly len: number;
    readonly sw: number;
    readonly depth: number;
    /** Мятное свечение вокруг (на тёмном фоне). */
    readonly glow?: string;
}

/** Желейная надпись: толщина, тёмный контур, мятная заливка и блик сверху. Базовая линия — y. */
function jellyWord (c: Ctx, text: string, x: number, y: number, size: number, o: WordOpts): void
{
    c.save();
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.lineJoin = 'round';
    const w = c.measureText(text).width;
    const sx = o.len > 0 ? Math.min(1.15, o.len / w) : 1;
    c.translate(x, y);
    c.scale(sx, 1);

    if (o.glow)
    {
        c.save();
        c.shadowColor = o.glow;
        c.shadowBlur = 22;
        c.globalAlpha = 0.75;
        c.strokeStyle = o.glow;
        c.fillStyle = o.glow;
        c.lineWidth = o.sw + 14;
        c.strokeText(text, 0, 0);
        c.fillText(text, 0, 0);
        c.restore();
    }

    c.strokeStyle = INK;
    c.fillStyle = INK;
    c.lineWidth = o.sw;

    for (const dy of [ o.depth, 0 ])
    {
        c.strokeText(text, 0, dy);
        c.fillText(text, 0, dy);
    }

    c.fillStyle = grad(c, MINT, -size * 0.75, 0);
    c.fillText(text, 0, 0);

    // Блик: светлая полоса по верху букв.
    c.save();
    c.beginPath();
    c.rect(-w, -size * 0.74, w * 2, size * 0.27);
    c.clip();
    c.globalAlpha = 0.5;
    c.fillStyle = '#FFFFFF';
    c.fillText(text, 0, 0);
    c.restore();
    c.restore();
}

/** «Pawkins»: точка над «i» — крошечная лапка. Центр строки — x, базовая линия — y. */
function latinName (c: Ctx, x: number, y: number, size: number, color: string): void
{
    // «ı» без точки — точку заменяет лапка.
    const text = 'Pawkıns';
    c.save();
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const w = c.measureText(text).width;
    const left = x - w / 2;
    const before = c.measureText('Pawk').width;
    const wI = c.measureText('Pawkı').width - before;
    c.fillStyle = color;
    c.fillText(text, left, y);
    c.restore();
    drawPaw(c, left + before + wI / 2 + size * 0.03, y - size * 0.86, size / 150, { toe: 'mint', depth: 3, gloss: false });
}

/**
 * Надпись логотипа в текстуру BRAND_WORD_TEX: «Лапкинс» крупно и «Pawkins» под ним, по центру.
 * dark — для тёмного фона: мятное свечение и кремовая подпись.
 */
export function drawBrandWord (c: Ctx, name: string, dark: boolean): void
{
    const t = BRAND_WORD_TEX;
    c.save();
    c.translate(t.width / 2, t.height / 2);
    c.scale(t.scale, t.scale);
    // Блок макета: слово с базовой линией 108, подпись — 160; центр блока ≈ 106.
    c.translate(0, -106);
    const latin = name === 'Pawkins';
    jellyWord(c, name, 0, latin ? 130 : 108, 74, { len: 252, sw: 11, depth: 7, glow: dark ? '#3BDDB0' : undefined });

    // В английской игре имя уже написано латиницей — второй раз не нужно.
    if (!latin)
    {
        latinName(c, 0, 160, 25, dark ? CREAM : INK);
    }

    c.restore();
}


/** Фон загрузки: бирюзовое свечение к тёмным краям (растягивается на весь экран). */
export function drawLoadingBg (c: Ctx, size: number): void
{
    const g = c.createRadialGradient(size / 2, size * 0.4, 0, size / 2, size * 0.4, size * 0.75);
    g.addColorStop(0, '#1C7A80');
    g.addColorStop(0.6, '#0F4A50');
    g.addColorStop(1, INK);
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
}

/** Кнопка-лапка шкалы супер-приёма: px на единицу и размер текстуры (центр круга — cx, cy; толщина вниз). */
export const SUPER_BUTTON_TEX = { scale: 2, r: 40, width: 184, height: 196, cx: 92, cy: 90, depth: 5 } as const;

const GOLD: Jelly = { stops: [ [ 0, '#FFF6B8' ], [ 0.5, '#FFD23A' ], [ 1, '#F2A400' ] ], dark: '#C98A12' };
const MINT_BTN: Jelly = { stops: [ [ 0, '#A8F3DC' ], [ 0.55, '#3BDDB0' ], [ 1, '#2CC69C' ] ], dark: '#14876B' };

/**
 * Круглая кнопка-лапка шкалы супер-приёма (макет super-meter.html, C): мятная (копится) или золотая (полная).
 * Желейный круг с толщиной, блик, кремовая лапка с подушечкой-сердечком.
 */
export function drawSuperButton (c: Ctx, gold: boolean): void
{
    const t = SUPER_BUTTON_TEX;
    const J = gold ? GOLD : MINT_BTN;
    c.save();
    c.translate(t.cx, t.cy);
    c.scale(t.scale, t.scale);
    const r = t.r;

    // Толщина и лицо.
    c.fillStyle = J.dark;
    c.beginPath();
    c.arc(0, t.depth, r, 0, TAU);
    c.fill();
    c.fillStyle = grad(c, J, -r, r);
    c.beginPath();
    c.arc(0, 0, r, 0, TAU);
    c.fill();
    c.strokeStyle = J.dark;
    c.lineWidth = 1.5;
    c.stroke();

    // Блик.
    c.save();
    c.globalAlpha = 0.5;
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.ellipse(-13, -24, 15, 6, -24 * DEG, 0, TAU);
    c.fill();
    c.restore();

    drawPaw(c, 0, 5, r * 0.015, { depth: 4 });
    c.restore();
}
