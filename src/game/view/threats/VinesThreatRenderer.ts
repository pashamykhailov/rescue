import Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { THREAT_FLOWER_COLORS } from '../../assets/worldArt';
import { PileThreatRenderer, seeded } from './PileThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Цвета лиан (макет «Яркий день»). */
const C = {
    stem: 0x4db04a,
    dark: 0x1f6b2a,
    light: 0xa6e68a,
    back: 0x3c9a32,
    mass: 0x2e7d32
};

/** Шаг точек стебля. */
const VINE_STEP = 14;
/** Свисающие с потолка лианы: где (доля ширины) и насколько длиннее средней. */
const HANGING = [ { at: 0.12, len: 0.85 }, { at: 0.33, len: 1.15 }, { at: 0.86, len: 1 } ];
/** Листьев на одной свисающей лиане. */
const HANG_LEAVES = 5;
/** Усики-спирали над чащей: где (доля ширины) и высота. */
const TENDRILS = [ { at: 0.11, h: 58 }, { at: 0.42, h: 44 }, { at: 0.8, h: 66 }, { at: 0.7, h: 36 } ];
const TENDRIL_PTS = 34;
/** Цветы по кромке: доля ширины, глубина под линией, размер. */
const FLOWERS = [ { at: 0.2, dy: 8, s: 1 }, { at: 0.48, dy: 22, s: 0.85 }, { at: 0.74, dy: 4, s: 1.1 }, { at: 0.9, dy: 26, s: 0.85 }, { at: 0.34, dy: 46, s: 0.7 } ];

/** Лист-картинка: место и наклон задаются при создании, по кадру — только сдвиг. */
interface Leaf
{
    readonly img: Phaser.GameObjects.Image;
    readonly x: number;
    readonly dy: number;
    readonly rot: number;
    readonly phase: number;
}

/**
 * Джунгли: снизу поднимается чаща лиан. За мишкой — густая тёмная масса с листьями,
 * перед ним — переплетённые стебли (мишку видно в просветах), петля лианы обвивает его,
 * над кромкой — листья, цветы и усики-спирали; с потолка свисают лианы, они растут вместе с угрозой.
 */
export class VinesThreatRenderer extends PileThreatRenderer
{
    readonly type = 'vines' as const;

    private readonly hang: Phaser.GameObjects.Graphics;
    private readonly edgeLeaves: Leaf[] = [];
    private readonly backLeaves: Leaf[] = [];
    private readonly hangLeaves: Phaser.GameObjects.Image[] = [];
    private readonly flowers: Phaser.GameObjects.Image[] = [];
    private readonly loopLeaves: Phaser.GameObjects.Image[] = [];
    private readonly vinePts: Phaser.Math.Vector2[];
    private readonly heroX: number;
    private readonly heroHalf: number;

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, initialLevel);

        this.heroX = area.heroX ?? area.left + this.width * 0.55;
        this.heroHalf = (area.headR ?? 80) * 1.5;

        const count = Math.max(TENDRIL_PTS, Math.ceil((this.width + 24) / VINE_STEP) + 2);
        this.vinePts = Array.from({ length: count }, () => new Phaser.Math.Vector2());

        this.hang = scene.add.graphics().setDepth(area.depthBack - 0.1);

        const r = seeded(21);
        const leaf = (depth: number, tint: number) => scene.add.image(0, 0, TEX.threatLeaf)
            .setOrigin(0.04, 0.5).setDepth(depth).setTint(tint).setVisible(false);

        for (let x = area.left + 6; x < area.right; x += 30)
        {
            this.backLeaves.push({ img: leaf(area.depthBack + 0.01, C.back), x, dy: -4 + r() * 10, rot: -Math.PI / 2 + (r() - 0.5) * 1.6, phase: r() * 6 });
        }

        for (let x = area.left + 8; x < area.right; x += 34)
        {
            this.edgeLeaves.push({ img: leaf(area.depthFront + 0.1, 0xffffff), x, dy: 6 + r() * 14, rot: -Math.PI / 2 + (r() - 0.5) * 2, phase: r() * 6 });
        }

        for (let i = 0; i < HANGING.length * HANG_LEAVES; i++)
        {
            this.hangLeaves.push(leaf(area.depthBack - 0.09, 0xffffff).setScale(0.75));
        }

        for (let i = 0; i < 2; i++)
        {
            this.loopLeaves.push(leaf(area.depthFront + 0.12, 0xffffff));
        }

        FLOWERS.forEach((f, i) => this.flowers.push(scene.add.image(0, 0, `${TEX.threatFlower}-${i % THREAT_FLOWER_COLORS.length}`)
            .setScale(f.s).setDepth(area.depthFront + 0.15).setVisible(false)));
    }

    protected surface (x: number): number
    {
        return this.line - 6 + Math.sin(x * 0.1 + this.seconds * 0.8) * 4 + Math.sin(x * 0.033 + 1) * 3
            + Math.sin(x * 0.12 + this.seconds * 18) * this.kick * 2;
    }

    protected render (t: number): void
    {
        const { bottomY, left, right } = this.area;
        const on = this.level > 0.004;

        this.drawHanging(t, on);

        if (!this.visible)
        {
            this.setVisible(false);

            return;
        }

        this.setVisible(true);

        // Густая чаща за мишкой и листья по её краю.
        this.fillPile(this.back, C.mass, 1, 10, 0);

        for (const l of this.backLeaves)
        {
            const y = Math.min(bottomY + 30, this.line - 4 + l.dy);
            l.img.setPosition(l.x, y).setRotation(l.rot + Math.sin(t * 1.1 + l.phase) * 0.06).setScale(1.15);
        }

        // Переплетение стеблей от кромки до пола: мишку видно в просветах.
        const depth = bottomY - this.line;

        for (let v = 0; v < 4; v++)
        {
            const y0 = this.line + 14 + v * (depth / 4);

            if (y0 > bottomY - 4)
            {
                break;
            }

            const n = this.fillVine((i) =>
            {
                const x = left - 12 + i * VINE_STEP;

                return x > right + 12 ? null : [ x, y0 + Math.sin(x * 0.032 + v * 1.7 + t * 0.5) * 12 ];
            });
            this.tube(this.front, n, 13 - v * 1.2);
        }

        // Петля лианы на животике мишки.
        const lx0 = this.heroX - this.heroHalf;
        const n = this.fillVine((i) =>
        {
            if (i > 30)
            {
                return null;
            }

            const u = i / 30;

            return [ lx0 + u * this.heroHalf * 2, this.line - 2 - Math.sin(u * Math.PI) * 24 + (u - 0.5) * 18 ];
        });
        this.tube(this.front, n, 13);
        this.loopLeaves[0].setPosition(this.heroX - this.heroHalf * 0.5, this.line - 20).setRotation(-2.2).setVisible(true);
        this.loopLeaves[1].setPosition(this.heroX + this.heroHalf * 0.55, this.line - 22).setRotation(-0.9).setVisible(true);

        // Листья по кромке.
        for (const l of this.edgeLeaves)
        {
            const y = Math.min(bottomY + 30, this.line + l.dy);
            l.img.setPosition(l.x, y).setRotation(l.rot + Math.sin(t * 1.4 + l.phase) * 0.08);
        }

        // Цветы.
        FLOWERS.forEach((f, i) =>
        {
            const y = this.line + f.dy;
            this.flowers[i].setPosition(left + this.width * f.at, y).setVisible(y < bottomY - 6);
        });

        this.drawTendrils(t);
    }

    /** Усики-спирали тянутся вверх над чащей и покачиваются. */
    private drawTendrils (t: number): void
    {
        const grow = 0.6 + 0.4 * this.level;

        TENDRILS.forEach((td, k) =>
        {
            const x0 = this.area.left + this.width * td.at;
            const h = td.h * grow;
            const top = this.line + 8;
            const dir = k % 2 ? 1 : -1;
            const sway = Math.sin(t * 1.2 + k) * 4;
            let ex = 0;
            let ey = 0;

            const n = this.fillVine((i) =>
            {
                if (i >= TENDRIL_PTS)
                {
                    return null;
                }

                if (i <= 20)
                {
                    const u = i / 20;
                    ex = x0 + Math.sin(u * 4 + k) * 9 + sway * u;
                    ey = top - u * h;

                    return [ ex, ey ];
                }

                const j = i - 20;
                const a = (j / 13) * Math.PI * 2.2;
                const rad = 13 * (1 - j / 18);

                return [ ex + Math.sin(a) * rad * dir, ey - 6 - (1 - Math.cos(a)) * rad * 0.6 ];
            });
            this.tube(this.front, n, 5);
        });
    }

    /** Свисающие с потолка лианы: длина растёт с угрозой, листья вдоль них. */
    private drawHanging (t: number, on: boolean): void
    {
        this.hang.clear();
        const y0 = this.ceilingY;
        const avg = 70 + 230 * this.level;

        HANGING.forEach((hg, k) =>
        {
            const x0 = this.area.left + this.width * hg.at;
            const len = on ? avg * hg.len : 40 * hg.len;
            const sway = Math.sin(t * 0.9 + k * 2) * 6;
            const n = this.fillVine((i) =>
            {
                if (i > 14)
                {
                    return null;
                }

                const u = i / 14;

                return [ x0 + Math.sin(u * 5 + k) * 9 + sway * u, y0 + u * len ];
            });
            this.tube(this.hang, n, 7);

            for (let j = 0; j < HANG_LEAVES; j++)
            {
                const p = this.vinePts[3 + j * 2];
                this.hangLeaves[k * HANG_LEAVES + j]
                    .setPosition(p.x, p.y)
                    .setRotation((j % 2 ? 0.6 : 2.5) + Math.sin(t * 1.5 + j + k) * 0.1)
                    .setVisible(true);
            }
        });
    }

    /** Заполняет vinePts точками из f(i), пока она не вернёт null; возвращает число точек. */
    private fillVine (f: (i: number) => [ number, number ] | null): number
    {
        let n = 0;

        while (n < this.vinePts.length)
        {
            const p = f(n);

            if (!p)
            {
                break;
            }

            this.vinePts[n].set(p[0], p[1]);
            n++;
        }

        return n;
    }

    /** Стебель-трубка: тёмный контур, зелёная середина, светлый блик сверху-слева. */
    private tube (g: Phaser.GameObjects.Graphics, n: number, w: number): void
    {
        if (n < 2)
        {
            return;
        }

        const pts = this.vinePts;
        const stroke = (width: number, color: number, dx: number, dy: number) =>
        {
            g.lineStyle(width, color, 1);
            g.beginPath();
            g.moveTo(pts[0].x + dx, pts[0].y + dy);

            for (let i = 1; i < n; i++)
            {
                g.lineTo(pts[i].x + dx, pts[i].y + dy);
            }

            g.strokePath();
        };

        stroke(w + 5, C.dark, 0, 0);
        // Скруглённые концы и стыки: кружки по точкам (у толстых линий иначе видны зазоры).
        g.fillStyle(C.dark, 1);
        g.fillCircle(pts[0].x, pts[0].y, (w + 5) / 2);
        g.fillCircle(pts[n - 1].x, pts[n - 1].y, (w + 5) / 2);
        stroke(w, C.stem, 0, 0);
        g.fillStyle(C.stem, 1);

        for (let i = 0; i < n; i++)
        {
            g.fillCircle(pts[i].x, pts[i].y, w / 2);
        }

        stroke(Math.max(2, w * 0.3), C.light, -w * 0.18, -w * 0.22);
    }

    private setVisible (v: boolean): void
    {
        this.backLeaves.forEach((l) => l.img.setVisible(v));
        this.edgeLeaves.forEach((l) => l.img.setVisible(v));
        this.loopLeaves.forEach((l) => l.setVisible(v && l.visible));

        if (!v)
        {
            this.flowers.forEach((f) => f.setVisible(false));
        }
    }

    protected override destroyExtras (): void
    {
        this.hang.destroy();
        [ ...this.backLeaves, ...this.edgeLeaves ].forEach((l) => l.img.destroy());
        [ ...this.hangLeaves, ...this.loopLeaves, ...this.flowers ].forEach((i) => i.destroy());
    }
}

