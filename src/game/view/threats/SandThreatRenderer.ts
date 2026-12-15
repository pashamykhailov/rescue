import Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { PileThreatRenderer, seeded } from './PileThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Цвета песка (макет «Яркий день»). */
const C = {
    top: 0xffe19a,
    body: 0xf2b95c,
    deep: 0xc9852e,
    rim: 0xfff3c8,
    ripple: 0xfff0c0,
    grain: 0xb5741f,
    hole: 0x5e3410,
    holeRim: 0x9a5a24
};

const GRAINS = 110;
/** Падающих песчинок в одной струйке. */
const FALLING = 22;
/** Струйки из потолка: где (доля ширины стены), высота и ширина горки под ней. */
const STREAMS = [
    { at: 0.745, mound: 30, spread: 88 },
    { at: 0.216, mound: 19, spread: 65 }
];

/**
 * Пустыня: из дыр в потолке сыплются струйки песка, внизу растут барханы с горками под струйками.
 * Песок непрозрачный: светлый верх, темнее ко дну, рябь барханов, песчинки, светлая кромка, блёстки.
 */
export class SandThreatRenderer extends PileThreatRenderer
{
    readonly type = 'sand' as const;

    private readonly holes: Phaser.GameObjects.Graphics;
    private readonly shade: Phaser.GameObjects.Image;
    private readonly streamX: number[];
    /** Переиспользуемый четырёхугольник струйки. */
    private readonly quad = [ new Phaser.Math.Vector2(), new Phaser.Math.Vector2(), new Phaser.Math.Vector2(), new Phaser.Math.Vector2() ];
    private readonly gx = new Float32Array(GRAINS);
    private readonly gd = new Float32Array(GRAINS);
    private readonly gr = new Float32Array(GRAINS);
    private readonly fallX = new Float32Array(FALLING * STREAMS.length);
    private readonly fallSpeed = new Float32Array(FALLING * STREAMS.length);
    private readonly fallOffset = new Float32Array(FALLING * STREAMS.length);

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, initialLevel);

        this.streamX = STREAMS.map((s) => area.left + this.width * s.at);
        const r = seeded(7);

        for (let i = 0; i < GRAINS; i++)
        {
            this.gx[i] = area.left + r() * this.width;
            this.gd[i] = 8 + r() * 90;
            this.gr[i] = 1.4 + r() * 1.8;
        }

        for (let i = 0; i < this.fallX.length; i++)
        {
            this.fallX[i] = r() - 0.5;
            this.fallSpeed[i] = 260 + r() * 160;
            this.fallOffset[i] = r() * 2000;
        }

        this.shade = scene.add.image(area.left, area.bottomY, TEX.threatShade)
            .setOrigin(0, 1)
            .setTint(C.deep)
            .setDepth(area.depthFront + 0.05)
            .setVisible(false);

        // Дыры в потолке, откуда сыплется (рисуются один раз, на стене).
        this.holes = scene.add.graphics().setDepth(area.depthWall);

        for (const x of this.streamX)
        {
            this.holes.fillStyle(C.holeRim, 1);
            this.holes.fillEllipse(x, this.ceilingY + 4, 64, 26);
            this.holes.fillStyle(C.hole, 1);
            this.holes.fillEllipse(x, this.ceilingY + 2, 50, 18);
        }
    }

    protected surface (x: number): number
    {
        const t = this.seconds;
        // Горки под струйками растут вместе с кучей (у самого пола — маленькие).
        const grow = Math.min(1, (this.area.bottomY - this.line) / 70 + 0.25);
        let y = this.line + Math.sin(x * 0.024 + 1.3) * 6.5 + Math.sin(x * 0.058) * 2.8;

        for (let i = 0; i < STREAMS.length; i++)
        {
            const d = (x - this.streamX[i]) / STREAMS[i].spread;
            y -= STREAMS[i].mound * grow * Math.exp(-d * d);
        }

        // После сбора фишек песок чуть «вздрагивает».
        return y + Math.sin(x * 0.11 + t * 22) * this.kick * 2.5;
    }

    protected render (t: number): void
    {
        const { bottomY, right, left } = this.area;

        if (!this.visible)
        {
            this.shade.setVisible(false);

            return;
        }

        this.fillPile(this.back, C.deep, 1, 14, 30);
        this.fillPile(this.front, C.body, 1);
        this.fillBand(this.front, 24, C.top, 1);

        const shadeTop = this.line + 30;
        this.shade.setVisible(bottomY - shadeTop > 8);

        if (bottomY - shadeTop > 8)
        {
            this.shade.setDisplaySize(right - left, bottomY - shadeTop).setAlpha(0.85);
        }

        const g = this.top;
        const depth = bottomY - this.line;

        // Рябь барханов.
        for (let i = 0; i < 3; i++)
        {
            const dy = 18 + i * 19;

            if (dy < depth - 6)
            {
                this.strokePile(g, 3.5, C.ripple, 0.55 - i * 0.12, dy, (x) => Math.sin(x * 0.042 + i) * 3.5);
            }
        }

        // Песчинки.
        g.fillStyle(C.grain, 0.7);

        for (let i = 0; i < GRAINS; i++)
        {
            const y = this.surface(this.gx[i]) + this.gd[i];

            if (y < bottomY - 3)
            {
                g.fillCircle(this.gx[i], y, this.gr[i]);
            }
        }

        // Светлая кромка и блёстки.
        this.strokePile(g, 5, C.rim, 1, 1.5);

        for (let j = 0; j < 5; j++)
        {
            const x = left + this.width * (0.1 + j * 0.2);
            const a = 0.55 + 0.45 * Math.sin(t * 3 + j * 1.7);
            this.sparkle(g, x, Math.min(bottomY, this.surface(x)) + 3, 7, 0xffffff, a);
        }

        this.drawStreams(t);
    }

    /** Струйки песка из потолка: полупрозрачный жгут, падающие песчинки и брызги у горки. */
    private drawStreams (t: number): void
    {
        const g = this.top;
        const y0 = this.ceilingY;
        const flow = Math.min(1, this.level * 6 + 0.3);

        for (let i = 0; i < this.streamX.length; i++)
        {
            const sx = this.streamX[i];
            const y1 = Math.min(this.area.bottomY, this.surface(sx));
            const mid = (y0 + y1) / 2;
            const span = y1 - y0;

            if (span < 10)
            {
                continue;
            }

            // Жгут песка: темнее обоев, светлая середина; сверху прозрачнее.
            const w0 = 6 * flow;
            const w1 = 14 * flow;
            const wm = (w0 + w1) / 2;
            g.fillStyle(C.deep, 0.45);
            this.fillQuad(g, sx - w0, y0, sx + w0, y0, sx + wm, mid, sx - wm, mid);
            g.fillStyle(C.body, 0.95);
            this.fillQuad(g, sx - wm, mid, sx + wm, mid, sx + w1, y1, sx - w1, y1);
            g.fillStyle(C.body, 0.6);
            this.fillQuad(g, sx - w0 * 0.8, y0, sx + w0 * 0.8, y0, sx + wm * 0.8, mid, sx - wm * 0.8, mid);
            g.fillStyle(C.rim, 0.7);
            this.fillQuad(g, sx - 1.5, mid, sx + 1.5, mid, sx + 3, y1, sx - 3, y1);

            for (let j = 0; j < FALLING; j++)
            {
                const k = i * FALLING + j;
                const y = y0 + ((t * this.fallSpeed[k] + this.fallOffset[k]) % span);
                const x = sx + this.fallX[k] * (12 + (y - y0) * 0.08);
                g.fillStyle(j % 2 === 0 ? C.grain : C.top, 0.95);
                g.fillCircle(x, y, 2 + (j % 3) * 0.7);
            }

            // Брызги у горки.
            g.fillStyle(C.top, 1);

            for (let j = 0; j < 6; j++)
            {
                const ph = t * 5 + j * 1.9 + i;
                g.fillCircle(sx + Math.sin(j * 2.3) * 30, y1 - 4 - Math.abs(Math.sin(ph)) * 16 * flow, 2.6);
            }
        }
    }

    private fillQuad (g: Phaser.GameObjects.Graphics, x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number): void
    {
        const q = this.quad;
        q[0].set(x0, y0);
        q[1].set(x1, y1);
        q[2].set(x2, y2);
        q[3].set(x3, y3);
        g.fillPoints(q, true);
    }

    protected override destroyExtras (): void
    {
        this.holes.destroy();
        this.shade.destroy();
    }
}
