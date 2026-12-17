import Phaser from 'phaser';
import type { HazardCover } from '../../../../core';
import type { HazardPainter, PaintContext } from '../painter';
import { boardFrame } from '../painter';

/** Цвета волны: вода или лава. */
interface WaveLook
{
    readonly body: number;
    readonly bodyAlpha: number;
    readonly deep: number;
    readonly bubble: number;
    readonly glow: number;
    readonly rim: number;
    /** Лава: тёмные корки, медленная кромка, пар вместо брызг. */
    readonly crust: number | null;
}

const WATER: WaveLook = { body: 0x2e86e6, bodyAlpha: 0.42, deep: 0x174c9e, bubble: 0xffffff, glow: 0x9fe0ff, rim: 0xffffff, crust: null };
const LAVA: WaveLook = { body: 0xff4a12, bodyAlpha: 0.5, deep: 0x8a1c00, bubble: 0xffd23a, glow: 0xffb02e, rim: 0xfff1a8, crust: 0x6b1500 };

/** Вода и лава: волна снизу, кромка колышется, внутри пузыри; фишки сквозь неё видны. */
export class WavePainter implements HazardPainter
{
    private readonly look: WaveLook;
    /** Показанная высота в рядах — плавно догоняет настоящую. */
    private level = 0;
    private target = 0;
    /** Вспышка кромки: «плюх»/«ПШШ» или лава переплавила цвета. */
    private flash = 0;

    constructor (lava: boolean)
    {
        this.look = lava ? LAVA : WATER;
    }

    sync (cover: HazardCover): void
    {
        this.target = cover.rows;
    }

    beaten (): void
    {
        this.flash = 1;
    }

    acted (): void
    {
        this.flash = Math.max(this.flash, 0.5);
    }

    draw ({ g, view, clock: t, dt, fade: a }: PaintContext): void
    {
        this.level += Math.sign(this.target - this.level) * Math.min(Math.abs(this.target - this.level), dt * 2.4);
        this.flash = Math.max(0, this.flash - dt * 2.2);

        if (this.level <= 0.01)
        {
            return;
        }

        const L = this.look;
        const lava = L.crust !== null;
        const { left, right, bottom, ts } = boardFrame(view);
        const surface = bottom - 8 - this.level * ts;
        const amp = lava ? 4 : 6;
        const edge = (x: number): number => surface + Math.sin(x * 0.045 + t * (lava ? 1.6 : 2.6)) * amp + Math.sin(x * 0.11 - t * 1.7) * amp * 0.5;
        const pts: Phaser.Math.Vector2[] = [];

        for (let x = left; x <= right + 1; x += 12)
        {
            pts.push(new Phaser.Math.Vector2(Math.min(x, right), edge(x)));
        }

        // Толща: снизу темнее.
        g.fillStyle(L.body, L.bodyAlpha * a);
        g.fillPoints([ ...pts, new Phaser.Math.Vector2(right, bottom), new Phaser.Math.Vector2(left, bottom) ], true);
        g.fillStyle(L.deep, 0.22 * a);
        g.fillRect(left, Math.max(surface + ts * 0.6, bottom - ts * 0.9), right - left, Math.min(ts * 0.9, bottom - surface - ts * 0.6));

        if (L.crust !== null)
        {
            // Тёмные корки плывут по лаве.
            const w = right - left;

            for (let i = 0; i < 6; i++)
            {
                const x = left + ((i * 137 + t * 14 * (i % 2 ? 1 : -1)) % w + w) % w;
                const y = surface + 18 + ((i * 53) % Math.max(10, bottom - surface - 30));
                g.fillStyle(L.crust, 0.28 * a);
                g.fillEllipse(x, y, 46 + (i % 3) * 14, 16 + (i % 2) * 6);
            }
        }

        // Пузыри поднимаются и лопаются у кромки.
        for (let i = 0; i < 9; i++)
        {
            const u = (t / (lava ? 2.4 : 3.2) + i * 0.37) % 1;
            const x = left + 30 + ((i * 97) % (right - left - 60)) + Math.sin(t * 2 + i) * 6;
            const y = bottom - 10 - u * (bottom - surface - 6);
            const r = (lava ? 7 : 5) + (i % 3) * 2;
            g.lineStyle(3, L.bubble, (lava ? 0.75 : 0.6) * a * (1 - u * 0.5));
            g.strokeCircle(x, y, r * (lava && u > 0.9 ? 1 + (u - 0.9) * 8 : 1));
        }

        // Кромка: светлая линия поверх свечения.
        g.lineStyle(lava ? 10 : 8, L.glow, 0.45 * a * (0.85 + this.flash * 0.15));
        g.strokePoints(pts, false);
        g.lineStyle(4, L.rim, 0.95 * a);
        g.strokePoints(pts, false);

        // «Плюх!» / «ПШШ!»: брызги или пар над кромкой.
        for (let i = 0; this.flash > 0 && i < 10; i++)
        {
            const x = left + (i + 0.5) * (right - left) / 10;
            g.fillStyle(lava ? 0xeeeeee : 0xffffff, this.flash * 0.8 * a);
            g.fillCircle(x + Math.sin(i * 3) * 10, edge(x) - (1 - this.flash) * 60 - (i % 3) * 8, lava ? 12 * (1.4 - this.flash) : 6);
        }
    }
}
