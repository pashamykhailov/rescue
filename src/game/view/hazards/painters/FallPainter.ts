import type { HazardCover } from '../../../../core';
import type { HazardPainter, PaintContext } from '../painter';
import { boardFrame, colPos, FadeSet } from '../painter';

/** Джунгли: водопад — по столбцу бегут светлые струи, внизу пена, сверху брызги. */
export class FallPainter implements HazardPainter
{
    private readonly cols = new FadeSet();

    sync (cover: HazardCover): void
    {
        this.cols.sync(cover.cols.map(colPos));
    }

    draw ({ g, top: over, view, clock: t, dt, fade }: PaintContext): void
    {
        this.cols.step(dt);
        const { top, bottom, ts } = boardFrame(view);

        for (const f of this.cols.values())
        {
            const x = view.cellX(f.pos.col);
            const half = ts / 2;
            const a = fade * f.amt;

            g.fillStyle(0x4fc3f7, 0.32 * a);
            g.fillRect(x - half + 3, top - 6, ts - 6, bottom - top + 6);
            g.lineStyle(3, 0xbdf0ff, 0.75 * a);
            g.lineBetween(x - half + 3, top - 6, x - half + 3, bottom);
            g.lineBetween(x + half - 3, top - 6, x + half - 3, bottom);

            // Струи бегут вниз.
            for (let i = 0; i < 7; i++)
            {
                const lane = x - half + 12 + (i * (ts - 24)) / 6;
                const speed = 210 + (i % 3) * 40;
                const len = 34 + (i % 2) * 18;
                const span = bottom - top + len;

                for (let k = 0; k < 2; k++)
                {
                    const y0 = top - len + ((t * speed + i * 53 + k * span / 2) % span);
                    g.lineStyle(i % 2 ? 4 : 3, 0xffffff, 0.75 * a);
                    g.lineBetween(lane, Math.max(top - 6, y0), lane, Math.min(bottom, y0 + len));
                }
            }

            // Пена внизу.
            for (let i = 0; i < 6; i++)
            {
                g.fillStyle(0xffffff, 0.85 * a);
                g.fillCircle(x - half + 10 + i * (ts - 20) / 5, bottom - 4 + Math.sin(t * 6 + i * 1.3) * 4, 7 + (i % 2) * 3);
            }

            // Брызги над лотком.
            for (let i = 0; i < 4; i++)
            {
                const u = (t * 1.6 + i / 4) % 1;
                over.fillStyle(0xdff7ff, a * (1 - u));
                over.fillCircle(x + (i - 1.5) * 14 * (1 + u), top - 10 - u * 22 + u * u * 30, 5);
            }
        }
    }
}
