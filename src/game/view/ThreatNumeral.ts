import Phaser from 'phaser';
import type { NumeralTheme, NumeralUnderMode } from '../../config/gameConfig';
import { TEX } from '../assets/textureKeys';
import { createHiResCanvasTexture } from './renderScale';
import { FONT_NUMERIC } from './ui';

export type { NumeralUnderMode } from '../../config/gameConfig';

export interface ThreatNumeralOptions
{
    /** Левый край цифры и её базовая линия (координаты сцены). */
    readonly x: number;
    readonly baseline: number;
    /** Кегль цифр (знак % — меньше). */
    readonly fontSize: number;
    /** Правый край, за который цифра не заходит: длинные значения («100%») уменьшаются. */
    readonly maxRight: number;
    readonly theme: NumeralTheme;
    readonly underMode: NumeralUnderMode;
    /** Слой надводной цифры (за жидкостью) и подводной копии (над передней волной). */
    readonly depthFace: number;
    readonly depthUnder: number;
    /** Прозрачность подводной копии. */
    readonly underAlpha?: number;
}

const NUM_FONT = FONT_NUMERIC;
/** Высота полоски (ripple) и ширина столбика (melt) в пикселях текстуры. */
const STRIP = 4;
const COLUMN = 6;
const POP_MS = 700;
/** Знак «%»: доля его высоты, которая погружается, когда он плывёт по поверхности, и покачивание (градусы). */
const PCT_SINK = 0.25;
const PCT_TILT = 5;

/** «Раскалённые» полосы цифры над лавой: высота (в пикселях текстуры) и сила — ступеньками, как в макете. */
const HOT_BANDS = [ { rows: 44, alpha: 0.3 }, { rows: 18, alpha: 0.42 } ] as const;

/** Размеры холста в долях кегля (пропорции макета dir-mix: кегль 124 → холст 124, базовая линия 106). */
function metrics (font: number)
{
    const k = font / 124;

    return {
        k,
        width: Math.ceil(font * 2.45),
        height: Math.ceil(font),
        base: Math.round(106 * k),
        pct: Math.round(46 * k)
    };
}

/** Холст CanvasTexture: берём готовый или создаём (текстуры глобальные и переживают перезапуск сцены). */
function canvasTexture (scene: Phaser.Scene, key: string, width: number, height: number): Phaser.Textures.CanvasTexture
{
    if (scene.textures.exists(key))
    {
        const existing = scene.textures.get(key) as Phaser.Textures.CanvasTexture;

        if (existing.width === width && existing.height === height)
        {
            return existing;
        }

        scene.textures.remove(key);
    }

    // Холст в разрешении экрана телефона; width/height и координаты рисования — обычные (renderScale.ts).
    const created = createHiResCanvasTexture(scene, key, width, height);

    if (!created)
    {
        throw new Error(`Cannot create canvas texture ${key}`);
    }

    return created;
}

function setNumeralFont (ctx: CanvasRenderingContext2D, size: number, condensed: boolean): void
{
    ctx.font = `700 ${size}px ${NUM_FONT}`;
    // fontStretch есть не во всех браузерах — если нет, просто обычная ширина.
    (ctx as unknown as { fontStretch?: string }).fontStretch = condensed ? 'condensed' : 'normal';
}

/**
 * Огромная цифра угрозы на стене комнаты («48%»): игрушечные буквы с толщиной, градиентом и бликом.
 * Часть ниже поверхности жидкости дублируется светлой копией с тёмным контуром поверх передней волны:
 * в воде (ripple) — полосками, которые колышутся; в лаве (melt) — бледно-золотыми столбиками, которые
 * неровно «стекают» вниз, а край цифры над самой лавой раскаляется.
 * Текстура перерисовывается только при смене целого процента (или режима паники), не каждый кадр.
 * Поверхность сообщает рендерер угрозы (ThreatRenderer.surfaceAt), поэтому цифру может использовать любой мир.
 */
export class ThreatNumeral
{
    private readonly opts: ThreatNumeralOptions;
    private readonly m: ReturnType<typeof metrics>;
    private readonly faceTex: Phaser.Textures.CanvasTexture;
    private readonly underTex: Phaser.Textures.CanvasTexture;
    private readonly hotTex: Phaser.Textures.CanvasTexture | null;
    private readonly face: Phaser.GameObjects.Image;
    /**
     * Знак «%» отдельно от цифр: если поверхность доходит до него, он всплывает и покачивается на ней,
     * а не режется пополам (раньше над водой торчал верхний кружок «%» — выглядел как лишний «0»).
     */
    private readonly pctTex: Phaser.Textures.CanvasTexture;
    private readonly pct: Phaser.GameObjects.Image;
    /** Геометрия «%» в его текстуре: ширина глифа, отступ слева, базовая линия. */
    private readonly pctW: number;
    private readonly pctPad: number;
    private readonly pctBase: number;
    /** Левый край «%» в текстуре цифр (как если бы он был там нарисован). */
    private pctX = 0;
    /** Раскалённый край над лавой (только melt): по картинке на ступеньку HOT_BANDS. */
    private readonly hotEdges: Phaser.GameObjects.Image[] = [];
    /** Куски подводной копии: полоски (ripple) или столбики (melt). */
    private readonly strips: Phaser.GameObjects.Image[] = [];
    /** Текущий верх обрезки каждого куска (в пикселях текстуры), чтобы не звать setCrop без нужды. */
    private readonly stripTop: Float32Array;
    /** melt: насколько сильно стекает каждый столбик (постоянная часть «капли»). */
    private readonly columnSag: Float32Array;
    private readonly hotTop = new Float32Array(HOT_BANDS.length).fill(-1);
    private value = -1;
    private hot = false;
    private contentWidth = 0;
    private fit = 1;
    private popStart = -1e9;
    private now = 0;

    constructor (scene: Phaser.Scene, opts: ThreatNumeralOptions)
    {
        this.opts = opts;
        this.m = metrics(opts.fontSize);

        const { width, height } = this.m;
        this.faceTex = canvasTexture(scene, TEX.threatNumeral, width, height);
        this.underTex = canvasTexture(scene, TEX.threatNumeralUnder, width, height);

        this.face = scene.add.image(opts.x, opts.baseline, TEX.threatNumeral).setDepth(opts.depthFace).setAlpha(0.96);

        // Холст «%»: ширина глифа плюс контур и толщина.
        const k = this.m.k;
        const mctx = this.faceTex.context;
        setNumeralFont(mctx, this.m.pct, false);
        this.pctW = Math.ceil(mctx.measureText('%').width);
        this.pctPad = Math.ceil(8 * k);
        this.pctBase = Math.ceil(this.m.pct * 0.82 + 6 * k);
        this.pctTex = canvasTexture(scene, TEX.threatNumeralPct, this.pctW + this.pctPad * 2, this.pctBase + Math.ceil(16 * k));
        // Опорная точка — центр глифа (вокруг неё он покачивается на волне).
        this.pct = scene.add.image(opts.x, opts.baseline, TEX.threatNumeralPct)
            .setOrigin((this.pctPad + this.pctW / 2) / this.pctTex.width, (this.pctBase - this.m.pct * 0.36) / this.pctTex.height)
            .setDepth(opts.depthFace)
            .setAlpha(0.96);

        const melt = opts.underMode === 'melt';
        const count = melt ? Math.ceil(width / COLUMN) : Math.ceil(height / STRIP);
        this.stripTop = new Float32Array(count).fill(-1);
        this.columnSag = new Float32Array(melt ? count : 0);

        for (let i = 0; i < count; i++)
        {
            const piece = scene.add.image(opts.x, opts.baseline, TEX.threatNumeralUnder)
                .setDepth(opts.depthUnder)
                .setAlpha(opts.underAlpha ?? (melt ? 0.9 : opts.underMode === 'still' ? 0.5 : 0.72))
                .setVisible(false);

            if (melt)
            {
                // Столбик всегда своей ширины: обрезка по x задаётся один раз, по y — по поверхности.
                piece.setCrop(i * COLUMN, 0, COLUMN, height);
                // Неровные «капли»: большинство столбиков стекает чуть-чуть, редкие — сильно (как в макете).
                const sx = (i * COLUMN) / this.m.k;
                this.columnSag[i] = 0.03 + 0.17 * Math.pow(Math.abs(Math.sin(sx * 0.045 + 1.3)), 8);
            }

            this.strips.push(piece);
        }

        if (melt)
        {
            this.hotTex = canvasTexture(scene, TEX.threatNumeralHot, width, height);
            HOT_BANDS.forEach((band, i) => this.hotEdges.push(scene.add.image(opts.x, opts.baseline, TEX.threatNumeralHot)
                .setDepth(opts.depthFace + 0.01 * (i + 1))
                .setAlpha(band.alpha)
                .setVisible(false)));
        }
        else
        {
            this.hotTex = null;
        }
    }

    /** Новое значение угрозы 0..1. Перерисовка — только если сменился целый процент или режим паники. */
    setValue (level: number, hot: boolean): void
    {
        const value = Math.round(Phaser.Math.Clamp(level, 0, 1) * 100);

        if (value === this.value && hot === this.hot)
        {
            return;
        }

        if (this.value >= 0 && value < this.value)
        {
            this.popStart = this.now;
        }

        this.value = value;
        this.hot = hot;
        this.redraw();
    }

    /** Каждый кадр: «пружинка» после уменьшения и подводная часть по поверхности жидкости. */
    update (time: number, surfaceAt: ((x: number) => number) | null): void
    {
        this.now = time;

        const a = (time - this.popStart) / 1000;
        const pop = a >= 0 && a < POP_MS / 1000 ? 1 + Math.exp(-a * 6) * Math.sin(a * 18) * 0.09 : 1;
        const scale = this.fit * pop;
        this.face.setScale(scale);

        const { x, baseline } = this.opts;
        const centerX = x + (this.contentWidth / 2) * this.fit;
        this.updatePct(time, centerX, scale, surfaceAt);

        if (!surfaceAt)
        {
            this.strips.forEach((s) => s.setVisible(false));

            return;
        }

        // Строка текстуры, на которой проходит поверхность (у центра цифры).
        const surfaceRow = (surfaceAt(centerX) - baseline) / scale + this.m.base;
        const t = time / 1000;

        if (this.opts.underMode === 'melt')
        {
            this.updateMelt(t, centerX, scale, surfaceRow, surfaceAt);

            return;
        }

        for (let i = 0; i < this.strips.length; i++)
        {
            const strip = this.strips[i];
            const top = i * STRIP;
            const bottom = Math.min(this.m.height, top + STRIP);
            const from = Math.max(top, Math.ceil(surfaceRow));

            if (from >= bottom)
            {
                strip.setVisible(false);
                continue;
            }

            if (this.stripTop[i] !== from)
            {
                this.stripTop[i] = from;
                strip.setCrop(0, from, this.m.width, bottom - from);
            }

            // Колыхание: сдвиг полоски по горизонтали зависит от её высоты на экране.
            const worldY = baseline + (top - this.m.base) * scale;
            // still (песок, снег, лианы): засыпанная часть не колышется.
            const off = this.opts.underMode === 'still' ? 0 : Math.sin(worldY * 0.049 + t * 3.1) * 4.4;
            strip.setPosition(centerX + off, baseline).setScale(scale).setVisible(true);
        }
    }

    /** «%»: на своём месте, а если поверхность выше его низа — плывёт по ней, чуть погрузившись. */
    private updatePct (time: number, centerX: number, scale: number, surfaceAt: ((x: number) => number) | null): void
    {
        const { pct: size, k } = this.m;
        const px = centerX + (this.pctX + this.pctW / 2 - this.contentWidth / 2) * scale;
        // Центр глифа на месте: базовая линия «%» в текстуре цифр — base − pct.
        const py = this.opts.baseline - size * scale - size * 0.36 * scale;
        const below = (size * 0.36 + 11 * k) * scale;
        const height = (size * 0.75 + 15 * k) * scale;
        let y = py;
        let lift = 0;

        if (surfaceAt)
        {
            // Низ плывущего «%» — чуть ниже поверхности.
            const floatY = surfaceAt(px) + height * PCT_SINK - below;
            lift = Math.max(0, py - floatY);
            y = py - lift;
        }

        const tilt = Math.min(1, lift / 10) * Math.sin(time * 0.0019) * PCT_TILT;
        this.pct.setPosition(px, y).setScale(scale).setAngle(tilt);
    }

    /**
     * Лава: каждый столбик подводной копии обрезан по поверхности над ним и растянут вниз на свою долю
     * (верх столбика остаётся на поверхности) — цифра «стекает» неровными каплями, но остаётся читаемой.
     */
    private updateMelt (t: number, centerX: number, scale: number, surfaceRow: number, surfaceAt: (x: number) => number): void
    {
        const { baseline } = this.opts;
        const { width, height, base, k } = this.m;
        const half = this.contentWidth / 2;

        for (let i = 0; i < this.strips.length; i++)
        {
            const col = this.strips[i];
            const x0 = i * COLUMN;

            if (x0 >= this.contentWidth)
            {
                col.setVisible(false);
                continue;
            }

            const worldX = centerX + (x0 + COLUMN / 2 - half) * scale;
            const from = Math.max(0, Math.floor((surfaceAt(worldX) - baseline) / scale + base) - 1);

            if (from >= height - 1)
            {
                col.setVisible(false);
                continue;
            }

            if (this.stripTop[i] !== from)
            {
                this.stripTop[i] = from;
                col.setCrop(x0, from, Math.min(COLUMN, width - x0), height - from);
            }

            const sag = this.columnSag[i] + 0.02 * Math.sin(t * 1.7 + (x0 / k) * 0.05);
            // Точка «from» остаётся на месте, всё ниже растягивается на (1 + sag).
            col.setPosition(centerX, baseline - (from - base) * scale * sag)
                .setScale(scale, scale * (1 + sag))
                .setVisible(true);
        }

        // Раскалённый край цифры сразу над лавой (полосы с общим низом у поверхности).
        const bottom = Math.min(height, Math.ceil(surfaceRow) + 4);

        for (let i = 0; i < this.hotEdges.length; i++)
        {
            const hot = this.hotEdges[i];
            const top = Math.max(0, bottom - HOT_BANDS[i].rows);

            if (bottom - top < 2)
            {
                hot.setVisible(false);
                continue;
            }

            if (this.hotTop[i] !== top)
            {
                this.hotTop[i] = top;
                hot.setCrop(0, top, width, bottom - top);
            }

            hot.setPosition(centerX, baseline).setScale(scale).setVisible(true);
        }
    }

    destroy (): void
    {
        this.face.destroy();
        this.pct.destroy();
        this.hotEdges.forEach((h) => h.destroy());
        this.hotEdges.length = 0;
        this.strips.forEach((s) => s.destroy());
        this.strips.length = 0;
    }

    private redraw (): void
    {
        const { theme, fontSize, x, maxRight, baseline } = this.opts;
        const { k, width, height, base, pct } = this.m;
        const text = String(this.value);
        const faceColors = this.hot ? theme.faceHot : theme.face;
        const side = this.hot ? theme.sideHot : theme.side;

        const ctx = this.faceTex.context;
        ctx.clearRect(0, 0, width, height);
        ctx.lineJoin = 'round';
        ctx.textBaseline = 'alphabetic';
        ctx.textAlign = 'left';

        setNumeralFont(ctx, fontSize, true);
        const digitsW = ctx.measureText(text).width;
        setNumeralFont(ctx, pct, false);
        const pctW = ctx.measureText('%').width;
        const left = Math.round(10 * k);
        const pctX = left + digitsW + 3 * k;

        this.pctX = pctX;

        // Лицо: digits — цифры в текстуре цифр; иначе — «%» в своей текстуре (те же цвета, градиент и блик).
        const drawFace = (c: CanvasRenderingContext2D, digits: boolean, ox: number, oy: number, w: number) =>
        {
            const glyphs = (dy: number, fill: string | CanvasGradient) =>
            {
                c.strokeStyle = side;
                c.lineWidth = 8 * k;
                c.fillStyle = fill;

                if (digits)
                {
                    setNumeralFont(c, fontSize, true);
                    c.strokeText(text, ox, oy + dy);
                    c.fillText(text, ox, oy + dy);
                }
                else
                {
                    setNumeralFont(c, pct, false);
                    c.strokeText('%', ox, oy + dy);
                    c.fillText('%', ox, oy + dy);
                }
            };

            // Запечённая толщина (игрушечные буквы), затем лицо с градиентом и кантом.
            glyphs(7 * k, side);
            // Градиент и блик — в координатах цифр (базовая линия цифр = oyDigits), чтобы «%» совпадал по цвету.
            const digitsBase = digits ? oy : oy + pct;
            const g = c.createLinearGradient(0, digitsBase - 95 * k, 0, digitsBase);
            g.addColorStop(0, faceColors[0]);
            g.addColorStop(1, faceColors[1]);
            glyphs(0, g);

            // Желейный блик полосой по лицу.
            c.save();
            c.globalCompositeOperation = 'source-atop';
            c.fillStyle = 'rgba(255,255,255,.35)';
            c.fillRect(0, digitsBase - 92 * k, w, 16 * k);
            c.restore();
        };

        drawFace(ctx, true, left, base, width);
        this.faceTex.refresh();

        const pctx = this.pctTex.context;
        pctx.clearRect(0, 0, this.pctTex.width, this.pctTex.height);
        pctx.lineJoin = 'round';
        pctx.textBaseline = 'alphabetic';
        pctx.textAlign = 'left';
        drawFace(pctx, false, this.pctPad, this.pctBase, this.pctTex.width);
        this.pctTex.refresh();

        // Подводная копия: светлые буквы с тёмным контуром и толщиной в цвет контура.
        // Без контура сплошной светлый силуэт сливается (тонкие части «4» пропадали на светлой воде).
        const uctx = this.underTex.context;
        const edge = this.hot ? theme.underEdgeHot : theme.underEdge;
        uctx.clearRect(0, 0, width, height);
        uctx.lineJoin = 'round';
        uctx.textBaseline = 'alphabetic';
        uctx.textAlign = 'left';

        const underGlyphs = (c: CanvasRenderingContext2D, dy: number, fill: string, stroke: string, lw: number) =>
        {
            c.strokeStyle = stroke;
            c.lineWidth = lw * k;
            c.fillStyle = fill;
            setNumeralFont(c, fontSize, true);
            c.strokeText(text, left, base + dy);
            c.fillText(text, left, base + dy);
        };

        underGlyphs(uctx, 7 * k, edge, edge, 9);
        underGlyphs(uctx, 0, this.hot ? theme.underHot : theme.under, edge, 9);
        this.underTex.refresh();

        // Раскалённая копия (лава): лицо цифры одним цветом жара, без толщины.
        if (this.hotTex)
        {
            const hctx = this.hotTex.context;
            hctx.clearRect(0, 0, width, height);
            hctx.lineJoin = 'round';
            hctx.textBaseline = 'alphabetic';
            hctx.textAlign = 'left';
            underGlyphs(hctx, 0, '#FFB13B', '#FF8A2A', 8);
            this.hotTex.refresh();
        }

        // Ширина содержимого и масштаб «влезть до мишки»; опорная точка — центр по базовой линии.
        this.contentWidth = Math.min(width, pctX + pctW + 10 * k);
        this.fit = Math.min(1, (maxRight - x) / this.contentWidth);
        const ox = this.contentWidth / 2 / width;
        const oy = base / height;
        const centerX = x + (this.contentWidth / 2) * this.fit;

        this.face.setOrigin(ox, oy).setPosition(centerX, baseline);
        this.hotEdges.forEach((h) => h.setOrigin(ox, oy));
        this.strips.forEach((s) => s.setOrigin(ox, oy));
    }
}
