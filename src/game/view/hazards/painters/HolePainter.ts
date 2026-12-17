import Phaser from 'phaser';
import type { HazardCover, Pos } from '../../../../core';
import type { HazardPainter, PaintContext } from '../painter';
import { backOut, FadeSet } from '../painter';

/** Заплатка: две полоски скотча крест-накрест, держатся и тают. */
interface Patch
{
    readonly pos: Pos;
    age: number;
}

const PATCH_MS = 1400;

/** Космос: дыра — рваный пролом в пустоту с дышащим свечением; заклеили — скотч крест-накрест. */
export class HolePainter implements HazardPainter
{
    private readonly cells = new FadeSet();
    private patches: Patch[] = [];

    sync (cover: HazardCover): void
    {
        this.cells.sync(cover.cells);
    }

    beaten (cells: readonly Pos[]): void
    {
        this.patches.push(...cells.map((pos) => ({ pos, age: 0 })));
    }

    draw ({ g, view, clock: t, dt, fade }: PaintContext): void
    {
        this.cells.step(dt);
        const ts = view.tileSize;

        for (const f of this.cells.values())
        {
            const x = view.cellX(f.pos.col);
            const y = view.cellY(f.pos.row);
            const a = fade * Math.min(1, f.amt * 1.4);
            const k = backOut(f.amt);
            const r = ts * 0.58 * k;

            // Фиолетовое свечение дышит вокруг дыры.
            const pulse = 0.82 + 0.18 * Math.sin(t * 4.5);
            g.fillStyle(0x9b7bff, 0.22 * a);
            g.fillCircle(x, y, r * 1.45 * pulse);
            g.fillStyle(0x9b7bff, 0.32 * a);
            g.fillCircle(x, y, r * 1.18 * pulse);

            // Пустота: к краю — тёмно-фиолетовая, в середине — чёрная. Фишки под ней не видно.
            g.fillStyle(0x1a0b3a, a);
            g.fillCircle(x, y, r * 0.98);
            g.fillStyle(0x0b0420, a);
            g.fillCircle(x, y, r * 0.8);

            // Рваный край пролома.
            const jag = [ [ -26, -18 ], [ -14, -28 ], [ -4, -22 ], [ 10, -30 ], [ 22, -20 ], [ 28, -6 ], [ 22, 8 ], [ 26, 18 ], [ 12, 30 ], [ -4, 26 ], [ -16, 34 ], [ -30, 24 ], [ -36, 8 ], [ -30, -6 ] ];
            const s = (r / 42) * 1.05;
            const pts = jag.map(([ dx, dy ]) => new Phaser.Math.Vector2(x + dx * s, y + dy * s));
            g.fillStyle(0x05010f, a);
            g.fillPoints(pts, true);
            g.lineStyle(4, 0x9b7bff, a);
            g.strokePoints(pts, true);

            // Редкие далёкие звёзды в пустоте — мерцают.
            for (let i = 0; i < 6; i++)
            {
                const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 2.1);
                g.fillStyle(0xffffff, a * tw);
                g.fillCircle(x + (-12 + (i * 9) % 24) * s, y + (-10 + (i * 13) % 20) * s, 1.8);
            }
        }

        for (const p of this.patches)
        {
            p.age += dt * 1000;
            const x = view.cellX(p.pos.col);
            const y = view.cellY(p.pos.row);
            const k = p.age / PATCH_MS;
            const a = fade * (k < 0.7 ? 1 : Math.max(0, 1 - (k - 0.7) / 0.3));
            const len = ts * 0.9 * Math.min(1, p.age / 160);

            for (const ang of [ 0.6, -0.6 ])
            {
                const dx = Math.cos(ang) * len / 2;
                const dy = Math.sin(ang) * len / 2;
                g.lineStyle(20, 0xd8cfb8, a);
                g.lineBetween(x - dx, y - dy, x + dx, y + dy);
                g.lineStyle(2, 0xa79c80, a);
                g.lineBetween(x - dx, y - dy + 9, x + dx, y + dy + 9);
            }
        }

        this.patches = this.patches.filter((p) => p.age < PATCH_MS);
    }
}
