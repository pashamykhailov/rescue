import type { HazardCover, Pos } from '../../../../core';
import type { BoardView } from '../../BoardView';
import Phaser from 'phaser';
import type { HazardPainter, PaintContext } from '../painter';
import { backOut, boardFrame, FadeSet } from '../painter';

/** Осколок разбитого льда. */
interface Shard
{
    x: number;
    y: number;
    vx: number;
    vy: number;
    spin: number;
    angle: number;
    age: number;
    readonly life: number;
    readonly size: number;
    readonly color: number;
}

/** Мороз: голубая корка поверх фишки с бликом и трещинками; растёт пружинкой, тает, разбивается на осколки. */
export class IcePainter implements HazardPainter
{
    private readonly cells = new FadeSet();
    private shards: Shard[] = [];
    /** Иней-волна из каждого угла: показанный радиус (в клетках) плавно догоняет, сколько льда у угла. */
    private readonly reach = [ 0, 0, 0, 0 ];
    private readonly want = [ 0, 0, 0, 0 ];

    sync (cover: HazardCover): void
    {
        this.cells.sync(cover.cells);
        this.want.fill(0);

        for (const p of cover.cells)
        {
            // Угол, к которому ближе клетка: 0 — левый верх, 1 — правый верх, 2 — левый низ, 3 — правый низ.
            const corner = (p.row < 4 ? 0 : 2) + (p.col < 3.5 ? 0 : 1);
            this.want[corner] = Math.max(this.want[corner], Math.hypot(p.row < 4 ? p.row : 7 - p.row, p.col < 3.5 ? p.col : 6 - p.col) + 1.15);
        }
    }

    beaten (cells: readonly Pos[], view: BoardView): void
    {
        for (const p of cells)
        {
            // Разбитый лёд не тает — его сразу заменяют осколки.
            this.cells.drop(p);

            for (let i = 0; i < 9; i++)
            {
                const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
                const speed = 180 + Math.random() * 220;
                this.shards.push({
                    x: view.cellX(p.col), y: view.cellY(p.row),
                    vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 120,
                    spin: (Math.random() - 0.5) * 14, angle: Math.random() * 6,
                    age: 0, life: 0.55 + Math.random() * 0.25, size: 7 + Math.random() * 9,
                    color: i % 3 === 0 ? 0xffffff : 0xbfeaff
                });
            }
        }
    }

    draw (p: PaintContext): void
    {
        const { g, view, dt, fade } = p;
        this.cells.step(dt);
        this.drawFrost(p, dt);
        const ts = view.tileSize;

        for (const f of this.cells.values())
        {
            const x = view.cellX(f.pos.col);
            const y = view.cellY(f.pos.row);
            const a = fade * (f.alive ? Math.min(1, f.amt * 2) : f.amt);
            const half = (ts / 2 - 3) * (f.alive ? backOut(f.amt) : 1);

            g.fillStyle(0xbfeaff, 0.82 * a);
            g.fillRoundedRect(x - half, y - half, half * 2, half * 2, 14);
            g.lineStyle(4, 0xffffff, 0.95 * a);
            g.strokeRoundedRect(x - half, y - half, half * 2, half * 2, 14);
            g.lineStyle(3, 0x7cc8ef, 0.8 * a);
            g.strokeRoundedRect(x - half + 5, y - half + 5, half * 2 - 10, half * 2 - 10, 10);
            // Блик.
            g.lineStyle(6, 0xffffff, 0.8 * a);
            g.lineBetween(x - half * 0.6, y - half * 0.15, x - half * 0.15, y - half * 0.6);
            g.lineStyle(3, 0xffffff, 0.7 * a);
            g.lineBetween(x - half * 0.3, y + half * 0.15, x + half * 0.15, y - half * 0.3);
            // Трещинки.
            g.lineStyle(2, 0x5aa9d6, 0.7 * a);
            g.lineBetween(x + half * 0.2, y + half * 0.75, x + half * 0.35, y + half * 0.3);
            g.lineBetween(x + half * 0.35, y + half * 0.3, x + half * 0.7, y + half * 0.2);
            // Иней по краю.
            g.fillStyle(0xffffff, 0.9 * a);

            for (let i = 0; i < 4; i++)
            {
                const ang = i * 1.7 + f.pos.row;
                g.fillCircle(x + Math.cos(ang) * half * 0.85, y + Math.sin(ang) * half * 0.85, 3);
            }
        }

        for (const b of this.shards)
        {
            b.age += dt;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.vy += 900 * dt;
            b.angle += b.spin * dt;
            const k = fade * (1 - b.age / b.life);
            const c = Math.cos(b.angle) * b.size;
            const s = Math.sin(b.angle) * b.size;
            g.fillStyle(b.color, Math.max(0, k));
            g.fillTriangle(b.x + c, b.y + s, b.x - s * 0.6, b.y + c * 0.6, b.x - c * 0.7, b.y - s * 0.7);
        }

        this.shards = this.shards.filter((b) => b.age < b.life);
    }

    /**
     * Иней накатывает волной из углов: полупрозрачная белая наледь с волнистым краем растёт вместе со льдом
     * у этого угла, край чуть дышит; по полю падают снежинки.
     */
    private drawFrost ({ g, view, clock: t, fade }: PaintContext, dt: number): void
    {
        const { left, right, top, bottom, ts } = boardFrame(view);
        const corners = [ [ left, top, 1, 1 ], [ right, top, -1, 1 ], [ left, bottom, 1, -1 ], [ right, bottom, -1, -1 ] ] as const;

        corners.forEach(([ cx, cy, sx, sy ], i) =>
        {
            this.reach[i] += (this.want[i] - this.reach[i]) * Math.min(1, dt * 2.5);
            const r = this.reach[i] * ts;

            if (r < 4)
            {
                return;
            }

            // Два слоя: дальний — пошире и прозрачнее, ближний — плотнее.
            for (const [ grow, alpha ] of [ [ 1.22, 0.3 ], [ 1, 0.55 ] ] as const)
            {
                const pts: Phaser.Math.Vector2[] = [ new Phaser.Math.Vector2(cx, cy) ];

                for (let k = 0; k <= 18; k++)
                {
                    const ang = (k / 18) * Math.PI / 2;
                    const wob = 1 + Math.sin(ang * 7 + t * 1.6 + i) * 0.07 + Math.sin(ang * 13 - t * 2.1) * 0.04;
                    const rr = r * grow * wob;
                    pts.push(new Phaser.Math.Vector2(cx + sx * Math.cos(ang) * rr, cy + sy * Math.sin(ang) * rr));
                }

                g.fillStyle(0xffffff, alpha * fade);
                g.fillPoints(pts, true);

                if (grow === 1)
                {
                    // Голубая кромка — граница наледи читается на светлых фишках.
                    g.lineStyle(3, 0x7cc8ec, 0.75 * fade);
                    g.strokePoints(pts.slice(1), false);
                }
            }

            // Морозные иголки по краю волны.
            g.lineStyle(3, 0xffffff, 0.8 * fade);

            for (let k = 1; k < 9; k++)
            {
                const ang = (k / 9) * Math.PI / 2;
                const rr = r * (1 + Math.sin(ang * 7 + t * 1.6 + i) * 0.07);
                const x = cx + sx * Math.cos(ang) * rr;
                const y = cy + sy * Math.sin(ang) * rr;
                const len = 9 + (k % 3) * 4;
                g.lineBetween(x, y, x + sx * Math.cos(ang) * len, y + sy * Math.sin(ang) * len);
            }
        });

        // Снежинки, когда есть лёд.
        const any = this.reach.some((r) => r > 0.3);

        for (let i = 0; any && i < 12; i++)
        {
            const u = (t / (3 + (i % 3)) + i * 0.29) % 1;
            const x = left + ((i * 61) % (right - left)) + Math.sin(t * 1.3 + i) * 10;
            const y = top - 10 + u * (bottom - top + 10);
            g.fillStyle(0xffffff, 0.85 * fade * Math.sin(u * Math.PI));
            g.fillCircle(x, y, 3 + (i % 2));
        }
    }
}
