import Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { PileThreatRenderer, seeded } from './PileThreatRenderer';
import type { ThreatArea } from './ThreatRenderer';

/** Цвета снега (макет «Яркий день»). */
const C = {
    body: 0xffffff,
    deep: 0xd6ecff,
    back: 0xbfddf7,
    shade: 0x7fb2e0
};

/** Комьев лавины, летящих сверху справа. */
const BALLS = 7;
const FLAKES = 28;

/**
 * Мороз: лавина. Сверху справа по диагонали катятся снежные комья, падают снежинки,
 * снизу растёт сугроб из бугров-полукругов: белый, голубые тени под буграми, блики, блёстки.
 */
export class SnowThreatRenderer extends PileThreatRenderer
{
    readonly type = 'snow' as const;

    private readonly shadeImg: Phaser.GameObjects.Image;
    private readonly bx: number[] = [];
    private readonly by: number[] = [];
    private readonly br: number[] = [];
    private readonly flakeX = new Float32Array(FLAKES);
    private readonly flakeSpeed = new Float32Array(FLAKES);
    private readonly flakeOffset = new Float32Array(FLAKES);
    private readonly flakeR = new Float32Array(FLAKES);

    constructor (scene: Phaser.Scene, area: ThreatArea, initialLevel = 0)
    {
        super(scene, area, initialLevel);

        // Бугры сугроба: центр по x, глубина центра под линией угрозы, радиус.
        const r = seeded(3);

        for (let x = area.left - 20; x < area.right + 40; x += 40 + r() * 20)
        {
            this.bx.push(x);
            this.by.push(11 + r() * 10);
            this.br.push(28 + r() * 17);
        }

        for (let i = 0; i < FLAKES; i++)
        {
            this.flakeX[i] = area.left + r() * this.width;
            this.flakeSpeed[i] = 40 + r() * 50;
            this.flakeOffset[i] = r() * 1000;
            this.flakeR[i] = 2 + r() * 2.6;
        }

        this.shadeImg = scene.add.image(area.left, area.bottomY, TEX.threatShade)
            .setOrigin(0, 1)
            .setTint(C.deep)
            .setDepth(area.depthFront + 0.05)
            .setVisible(false);
    }

    protected surface (x: number): number
    {
        const base = this.line;
        // Ровный низ сугроба и бугры поверх него.
        let y = base + 19;

        for (let i = 0; i < this.bx.length; i++)
        {
            const d = x - this.bx[i];
            const rad = this.br[i];

            if (d > -rad && d < rad)
            {
                y = Math.min(y, base + this.by[i] - Math.sqrt(rad * rad - d * d));
            }
        }

        return y + Math.sin(x * 0.09 + this.seconds * 20) * this.kick * 2.5;
    }

    protected render (t: number): void
    {
        const { bottomY, left, right } = this.area;

        this.drawSnowfall(t);

        if (!this.visible)
        {
            this.shadeImg.setVisible(false);

            return;
        }

        this.fillPile(this.back, C.back, 1, 18, 23);
        this.fillPile(this.front, C.body, 1);

        const shadeTop = this.line + 34;
        this.shadeImg.setVisible(bottomY - shadeTop > 8);

        if (bottomY - shadeTop > 8)
        {
            this.shadeImg.setDisplaySize(right - left, bottomY - shadeTop).setAlpha(0.9);
        }

        // Голубые тени под буграми и блики сверху.
        const g = this.top;

        for (let i = 0; i < this.bx.length; i++)
        {
            const x = this.bx[i];
            const y = this.line + this.by[i];
            const rad = this.br[i];

            if (y - rad * 0.6 > bottomY)
            {
                continue;
            }

            if (y + rad < bottomY)
            {
                g.lineStyle(5, C.shade, 0.4);
                g.beginPath();
                g.arc(x, y + 4, rad - 6, Math.PI * 0.18, Math.PI * 0.82);
                g.strokePath();
            }

            g.fillStyle(0xffffff, 0.9);
            g.fillEllipse(x - rad * 0.3, y - rad * 0.55, rad * 0.7, rad * 0.3);
        }

        for (let j = 0; j < 6; j++)
        {
            const x = left + this.width * (0.08 + j * 0.16);
            const a = 0.5 + 0.5 * Math.sin(t * 2.6 + j * 2.1);
            this.sparkle(g, x, Math.min(bottomY - 4, this.surface(x) + 10 + (j % 2) * 10), 7, 0x9fd4ff, a);
        }

        this.drawAvalanche(t);
    }

    /** Комья лавины: катятся сверху справа к сугробу, растут и оставляют штрихи скорости. */
    private drawAvalanche (t: number): void
    {
        const g = this.top;
        const { right } = this.area;
        const ax = right - 70;
        const ay = this.ceilingY + 50;
        const shown = 3 + Math.round(this.level * (BALLS - 3));

        for (let j = 0; j < shown; j++)
        {
            const u = (t * 0.32 + j / BALLS) % 1;
            const x = ax - u * 150;
            const endY = this.surface(x) - 10;

            if (endY <= ay + 40)
            {
                continue;
            }

            const y = ay + u * (endY - ay);
            const rad = 9 + u * 15;
            const a = u < 0.08 ? u / 0.08 : 1;

            g.lineStyle(3, C.shade, 0.5 * a);
            g.lineBetween(x + rad * 0.8, y - rad - 6, x + rad * 1.7, y - rad - 24);
            g.lineBetween(x + rad * 1.3, y - rad * 0.4, x + rad * 2.3, y - rad * 0.4 - 16);
            g.fillStyle(C.body, a);
            g.fillCircle(x, y, rad);
            g.lineStyle(2.5, C.shade, 0.55 * a);
            g.strokeCircle(x, y, rad);
            g.fillStyle(C.deep, a);
            g.fillCircle(x + rad * 0.25, y + rad * 0.3, rad * 0.45);
            g.fillStyle(0xffffff, a);
            g.fillCircle(x - rad * 0.35, y - rad * 0.35, rad * 0.3);
        }
    }

    /** Лёгкий снегопад по всей комнате (над сугробом). */
    private drawSnowfall (t: number): void
    {
        const g = this.top;
        const y0 = this.ceilingY;
        const span = Math.max(40, this.line - y0);

        for (let i = 0; i < FLAKES; i++)
        {
            const y = y0 + ((t * this.flakeSpeed[i] + this.flakeOffset[i]) % span);
            const x = this.flakeX[i] + Math.sin(t * 1.3 + i) * 10;
            g.fillStyle(0xffffff, 0.85);
            g.fillCircle(x, y, this.flakeR[i]);
        }
    }

    protected override destroyExtras (): void
    {
        this.shadeImg.destroy();
    }
}
