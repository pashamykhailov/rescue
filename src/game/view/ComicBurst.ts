import Phaser from 'phaser';
import { STYLE_COLORS } from '../../config/gameConfig';
import { TEX } from '../assets/textureKeys';
import { visibleRect } from './safeArea';
import { FONT_FAMILY, FONT_HEAVY } from './ui';

/** Цвета вспышки: обводка всегда тёмная, под ней белый кант, край и заливка. */
export interface BurstLook
{
    readonly edge: number;
    readonly fill: number;
}

export const BURST_GOLD: BurstLook = { edge: 0xff8a1f, fill: 0xffc23a };
export const BURST_MINT: BurstLook = { edge: 0x12a584, fill: 0x7df0cf };

/** Вспышка: время посреди экрана и полёт к цели, потом (по желанию) — сколько висит маленький стикер. Всё в мс. */
export const BURST = { centerMs: 1600, flyMs: 500, stayMs: 2200 } as const;

export interface BurstPicture
{
    readonly key: string;
    /** Высота на экране; шире maxW не бывает. */
    readonly height: number;
    readonly maxW: number;
    readonly y: number;
}

export interface BurstShow
{
    readonly look: BurstLook;
    readonly picture: BurstPicture;
    readonly title: string;
    readonly titleSize: number;
    readonly titleY: number;
    /** Пояснение на тёмной плашке. */
    readonly note: string;
    readonly centerMs: number;
    readonly flyMs: number;
    /** Насколько темнеет экран (0..1). */
    readonly dim: number;
    /** Куда улетает. */
    readonly to: { readonly x: number; readonly y: number };
    /** Что остаётся на месте прилёта: маленький стикер с хвостиком-стрелкой. Нет — лучи на месте прилёта. */
    readonly stay?: { readonly title: string; readonly tailTo: { readonly x: number; readonly y: number } };
}

const SPIKES = 13;
const NOTCH = 0.78;
const BIG = { rx: 343, ry: 264 } as const;
const SMALL = { rx: 226, ry: 112 } as const;
const IN_MS = 420;
const OUT_MS = 320;
const RAYS_MS = 700;
const DIM = 0x061a20;

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const smooth = (k: number): number => k * k * (3 - 2 * k);
const back = (k: number): number =>
{
    const v = clamp01(k) - 1;

    return 1 + 2.9 * v * v * v + 1.9 * v * v;
};

/**
 * Комиксная вспышка (макет design-demos/focus.html, вариант Б): выскакивает посреди экрана, экран темнеет,
 * потом улетает туда, куда надо посмотреть. Касаниям не мешает. Двигается в update — на паузе стоит.
 */
export class ComicBurst
{
    private readonly scene: Phaser.Scene;
    private readonly dim: Phaser.GameObjects.Rectangle;
    private readonly trail: Phaser.GameObjects.Graphics;
    private readonly rays: Phaser.GameObjects.Image;
    private readonly big: Phaser.GameObjects.Container;
    private readonly bigShape: Phaser.GameObjects.Graphics;
    private readonly picture: Phaser.GameObjects.Image;
    private readonly title: Phaser.GameObjects.Text;
    private readonly plate: Phaser.GameObjects.Graphics;
    private readonly note: Phaser.GameObjects.Text;
    private readonly small: Phaser.GameObjects.Container;
    private readonly smallShape: Phaser.GameObjects.Graphics;
    private readonly smallPicture: Phaser.GameObjects.Image;
    private readonly smallTitle: Phaser.GameObjects.Text;
    private data: BurstShow | null = null;
    private age = 0;
    private x0 = 0;
    private y0 = 0;
    private pictureScale = 1;

    /** depth — глубина вспышки; затемнение — на dimDepth (что выше него, остаётся ярким). */
    constructor (scene: Phaser.Scene, depth: number, dimDepth: number)
    {
        this.scene = scene;
        const heavy = (size: number): Phaser.GameObjects.Text => scene.add.text(0, 0, '', {
            fontFamily: FONT_HEAVY, fontSize: `${size}px`, fontStyle: '900', color: '#ffffff', align: 'center', stroke: STYLE_COLORS.inkCss, strokeThickness: Math.round(size * 0.25)
        }).setOrigin(0.5);
        this.dim = scene.add.rectangle(0, 0, 10, 10, DIM, 1).setOrigin(0).setDepth(dimDepth).setVisible(false);
        this.trail = scene.add.graphics().setDepth(depth - 0.02);
        this.rays = scene.add.image(0, 0, TEX.gemRays).setDepth(depth - 0.03).setVisible(false);
        this.bigShape = scene.add.graphics();
        this.picture = scene.add.image(0, 0, TEX.superPawGold);
        this.title = heavy(80).setLineSpacing(-22);
        this.plate = scene.add.graphics();
        this.note = scene.add.text(0, 0, '', { fontFamily: FONT_FAMILY, fontSize: '32px', fontStyle: 'bold', color: '#ffffff' }).setOrigin(0.5);
        this.big = scene.add.container(0, 0, [ this.bigShape, this.picture, this.plate, this.title, this.note ]).setDepth(depth).setVisible(false);
        this.smallShape = scene.add.graphics();
        this.smallPicture = scene.add.image(-112, 2, TEX.superPawGold);
        this.smallTitle = heavy(38).setLineSpacing(-10).setPosition(54, 0);
        this.small = scene.add.container(0, 0, [ this.smallShape, this.smallPicture, this.smallTitle ]).setDepth(depth).setVisible(false);
    }

    /** Большая вспышка ещё посреди экрана или летит. */
    get flying (): boolean
    {
        return this.data !== null && this.age < this.data.centerMs + this.data.flyMs;
    }

    show (data: BurstShow): void
    {
        this.hide();
        this.data = data;
        this.age = 0;
        const vis = visibleRect(this.scene);
        this.x0 = vis.centerX;
        this.y0 = vis.y + vis.height * 0.53;
        this.dim.setPosition(vis.x, vis.y).setSize(vis.width, vis.height);

        const { picture: p, look } = data;
        this.picture.setTexture(p.key);
        this.pictureScale = Math.min(p.height / this.picture.height, p.maxW / this.picture.width);
        this.picture.setPosition(0, p.y).setScale(this.pictureScale);
        fit(this.title.setFontSize(data.titleSize).setStroke(STYLE_COLORS.inkCss, Math.round(data.titleSize * 0.25)).setText(data.title).setY(data.titleY), 530);
        fit(this.note.setText(data.note), 520);
        this.bigShape.clear();
        this.drawStar(this.bigShape, BIG.rx, BIG.ry, 13, look);
        this.drawDots(look);
        const w = this.note.displayWidth + 56;
        this.plate.clear().fillStyle(STYLE_COLORS.ink, 1).fillRoundedRect(-w / 2, -38, w, 76, 24);
        this.plate.setY(180).setAngle(-2);
        this.note.setY(180).setAngle(-2);

        if (data.stay)
        {
            const { tailTo } = data.stay;
            this.smallPicture.setTexture(p.key);
            this.smallPicture.setScale(130 / this.smallPicture.height);
            fit(this.smallTitle.setText(data.stay.title), 220);
            this.smallShape.clear();
            this.drawTail(tailTo.x - data.to.x, tailTo.y - data.to.y, look.fill);
            this.drawStar(this.smallShape, SMALL.rx, SMALL.ry, 8, look);
        }

        this.update(0);
    }

    /** Не ждать посреди экрана: сразу лететь к цели (важнее стало другое). */
    hurry (): void
    {
        if (this.data && this.age < this.data.centerMs)
        {
            this.age = this.data.centerMs;
        }
    }

    hide (): void
    {
        this.data = null;
        this.trail.clear();
        [ this.dim, this.rays, this.big, this.small ].forEach((o) => o.setVisible(false));
    }

    update (delta: number): void
    {
        const d = this.data;

        if (!d)
        {
            return;
        }

        this.age += delta;
        const t = this.age;
        const landed = d.centerMs + d.flyMs;

        if (t >= landed + (d.stay ? BURST.stayMs + OUT_MS : RAYS_MS))
        {
            this.hide();

            return;
        }

        const fly = smooth(clamp01((t - d.centerMs) / d.flyMs));
        const dark = d.dim * clamp01(t / 200) * (1 - fly);
        this.dim.setVisible(dark > 0.01).setAlpha(dark);
        const x = this.x0 + (d.to.x - this.x0) * fly;
        const y = this.y0 + (d.to.y - this.y0) * fly;
        const wobble = Math.sin(t * 0.005) * 1.5;
        this.big.setVisible(t < landed).setPosition(x, y).setAngle(-2 + wobble + fly * 12)
            .setScale(Math.max(0.01, back(t / IN_MS)) * (1 - 0.68 * fly)).setAlpha(1 - clamp01((fly - 0.82) / 0.18));
        this.picture.setAngle(Math.sin(t * 0.009) * 5);
        this.drawTrail(fly, d);

        const after = t - landed;
        this.rays.setVisible(!d.stay && after > 0);

        if (!d.stay && after > 0)
        {
            const k = after / RAYS_MS;
            this.rays.setPosition(d.to.x, d.to.y).setAngle(t * 0.05).setDisplaySize(360 + 260 * k, 360 + 260 * k).setAlpha((1 - k) * 0.9);
        }

        if (d.stay)
        {
            // Маленький стикер встаёт чуть раньше, чем растает большой.
            const s = after + 120;
            const out = clamp01((after - BURST.stayMs) / OUT_MS);
            this.small.setVisible(s > 0).setPosition(d.to.x, d.to.y).setAlpha(1 - out).setAngle(out * 6)
                .setScale(Math.max(0.01, back(s / 330)) * (1 - 0.4 * out) * (1 + 0.025 * Math.sin(t * 0.007)));
        }
    }

    /** Звезда вокруг (0, 0): тень, тёмная обводка, белый кант, край, заливка. */
    private drawStar (g: Phaser.GameObjects.Graphics, rx: number, ry: number, line: number, look: BurstLook): void
    {
        const star = (inset: number, dy = 0): Phaser.Math.Vector2[] => Array.from({ length: SPIKES * 2 }, (_, i) =>
        {
            const a = (i / (SPIKES * 2)) * Math.PI * 2 - Math.PI / 2;
            const k = i % 2 === 0 ? 1 : NOTCH;

            return new Phaser.Math.Vector2(Math.cos(a) * (rx - inset) * k, Math.sin(a) * (ry - inset) * k + dy);
        });
        g.fillStyle(DIM, 0.4).fillPoints(star(0, line * 1.4), true);
        g.fillStyle(STYLE_COLORS.ink, 1).fillPoints(star(0), true);
        g.fillStyle(0xffffff, 1).fillPoints(star(line), true);
        g.fillStyle(look.edge, 1).fillPoints(star(line * 2), true);
        g.fillStyle(look.fill, 1).fillPoints(star(line * 3.4), true);
    }

    /** Комиксные точки по краю заливки. */
    private drawDots (look: BurstLook): void
    {
        const g = this.bigShape.fillStyle(look.edge, 0.35);

        for (let row = -5; row <= 5; row++)
        {
            for (let x = -220; x <= 220; x += 30)
            {
                const px = x + (row % 2 === 0 ? 0 : 15);
                const py = row * 28;
                const q = Math.hypot(px / 232, py / 172);

                if (q > 0.6 && q < 1)
                {
                    g.fillCircle(px, py, (q - 0.45) * 12);
                }
            }
        }
    }

    /** Хвостик-стрелка маленького стикера: остриё в точке (tx, ty) от его середины. */
    private drawTail (tx: number, ty: number, fill: number): void
    {
        const len = Math.hypot(tx, ty) || 1;
        const ux = tx / len;
        const uy = ty / len;
        const g = this.smallShape;

        for (const [ w, cut, color ] of [ [ 36, 0, STYLE_COLORS.ink ], [ 23, 16, fill ] ])
        {
            g.fillStyle(color, 1);
            g.fillTriangle(ux * 40 - uy * w, uy * 40 + ux * w, ux * 40 + uy * w, uy * 40 - ux * w, tx - ux * cut, ty - uy * cut);
        }
    }

    /** Искры за летящей вспышкой. */
    private drawTrail (fly: number, d: BurstShow): void
    {
        this.trail.clear();

        if (fly <= 0 || fly >= 1)
        {
            return;
        }

        for (let i = 1; i < 10; i++)
        {
            const q = clamp01(fly - i * 0.05);
            this.trail.fillStyle(i % 2 ? 0xfff3b0 : d.look.fill, (1 - i / 10) * 0.9);
            this.trail.fillCircle(this.x0 + (d.to.x - this.x0) * q + Math.sin(i * 8) * 24, this.y0 + (d.to.y - this.y0) * q + Math.cos(i * 5) * 24, 17 - i * 1.3);
        }
    }
}

/** Ужать надпись, если она шире maxW (другие языки и шрифты). */
function fit (text: Phaser.GameObjects.Text, maxW: number): void
{
    text.setScale(1);
    text.setScale(Math.min(1, maxW / text.width));
}
