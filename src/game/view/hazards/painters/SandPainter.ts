import type { HazardCover } from '../../../../core';
import type { HazardPainter, PaintContext } from '../painter';
import { boardFrame, colPos, FadeSet } from '../painter';

/** Пустыня: столбец засыпан сверху вниз, по нему сыплется струйка; над лотком змея-страж сыплет песок из пасти. */
export class SandPainter implements HazardPainter
{
    private readonly cols = new FadeSet();

    sync (cover: HazardCover): void
    {
        this.cols.sync(cover.cols.map(colPos));
    }

    draw (p: PaintContext): void
    {
        const { g, view, clock: t, fade } = p;
        const { top, bottom, ts } = boardFrame(view);
        this.cols.step(p.dt);

        for (const f of this.cols.values())
        {
            const x = view.cellX(f.pos.col);
            const half = ts / 2;
            const fill = Math.min(1, f.amt * 1.25);
            const h = (bottom - top + 6) * fill;
            const a = fade * Math.min(1, f.amt * 1.5);

            g.fillStyle(0xe8bd6a, 0.5 * a);
            g.fillRect(x - half + 2, top - 4, ts - 4, h);

            // Кучки внизу.
            g.fillStyle(0xd79c45, 0.55 * a);

            for (let row = 0; row < 3 && fill > 0.9; row++)
            {
                g.fillEllipse(x, bottom - 6 - row * ts * 0.9, ts - 6, 14);
            }

            // Рябь-барханы.
            g.lineStyle(3, 0xfff0c8, 0.55 * a);

            for (let y = top + 14; y < top + h - 6; y += 26)
            {
                const wob = Math.sin(y * 0.2 + t) * 4;
                g.lineBetween(x - half + 10, y + wob, x + half - 10, y - wob);
            }

            // Струйка песка по столбцу.
            for (let i = 0; i < 14; i++)
            {
                const u = (t * 0.9 + i / 14) % 1;
                g.fillStyle(i % 2 ? 0xa86f26 : 0xffe1a0, 0.9 * a);
                g.fillCircle(x + Math.sin(i * 7.3 + t * 3) * (half - 10), top - 6 + u * h, 3.2);
            }

            g.lineStyle(4, 0xb07a30, 0.7 * a);
            g.strokeRect(x - half + 2, top - 4, ts - 4, h);
            this.drawSnake(p, x, top, a, f.pos.col);
        }
    }

    /** Змея-страж свисает над лотком: кольцо тела, голова, глаза, язычок и песок из пасти. */
    private drawSnake ({ top: g, clock }: PaintContext, x: number, boardTop: number, a: number, seed: number): void
    {
        const t = clock + seed;
        const S = 1.5;
        const hx = x + Math.sin(t * 1.6) * 6;
        const hy = boardTop - 30;

        g.lineStyle(16 * S, 0x2f8a3c, a);
        g.beginPath();
        g.arc(hx - 26 * S, hy - 14 * S, 22 * S, Math.PI * 0.1, Math.PI * 1.1, false);
        g.strokePath();
        g.lineStyle(6 * S, 0xf2c94c, a);
        g.beginPath();
        g.arc(hx - 26 * S, hy - 14 * S, 22 * S, Math.PI * 0.25, Math.PI * 0.95, false);
        g.strokePath();

        g.fillStyle(0x1f5e29, a);
        g.fillEllipse(hx, hy + 3, 50 * S, 38 * S);
        g.fillStyle(0x3fa34d, a);
        g.fillEllipse(hx, hy, 46 * S, 34 * S);
        g.fillStyle(0x2f8a3c, a);
        g.fillEllipse(hx, hy + 6 * S, 40 * S, 18 * S);
        g.fillStyle(0xffe14a, a);
        g.fillCircle(hx - 10 * S, hy - 6 * S, 6 * S);
        g.fillCircle(hx + 10 * S, hy - 6 * S, 6 * S);
        g.fillStyle(0x1b1b1b, a);
        g.fillEllipse(hx - 10 * S, hy - 6 * S, 3 * S, 9 * S);
        g.fillEllipse(hx + 10 * S, hy - 6 * S, 3 * S, 9 * S);

        if (Math.sin(t * 5) > 0.4)
        {
            g.lineStyle(3 * S, 0xe0245e, a);
            g.lineBetween(hx, hy + 14 * S, hx, hy + 24 * S);
            g.lineBetween(hx, hy + 24 * S, hx - 4 * S, hy + 29 * S);
            g.lineBetween(hx, hy + 24 * S, hx + 4 * S, hy + 29 * S);
        }

        for (let i = 0; i < 6; i++)
        {
            const u = (t * 1.8 + i / 6) % 1;
            g.fillStyle(0xf3cf86, a * (1 - u));
            g.fillCircle(hx + Math.sin(i * 5) * 5 * u, hy + 14 * S + u * 26, 4);
        }
    }
}
