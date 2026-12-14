// Ломаные молнии супер-приёма: чистая геометрия (без Phaser), рисует её вызывающий код.

/** Точка [x, y]. */
export type Pt = readonly [ number, number ];

/**
 * Ломаная «молния» через опорные точки: каждый отрезок между опорами режется на куски ~segment
 * и каждый внутренний излом сдвигается поперёк на случайную величину до ±jitter (концы — на месте).
 * Возвращает плоский массив [x0, y0, x1, y1, ...].
 */
export function boltPoints (anchors: readonly Pt[], segment: number, jitter: number, rng: () => number): number[]
{
    const out: number[] = [];

    if (anchors.length === 0)
    {
        return out;
    }

    out.push(anchors[0][0], anchors[0][1]);

    for (let a = 1; a < anchors.length; a++)
    {
        const [ x0, y0 ] = anchors[a - 1];
        const [ x1, y1 ] = anchors[a];
        const dx = x1 - x0;
        const dy = y1 - y0;
        const len = Math.hypot(dx, dy);
        const n = Math.max(1, Math.round(len / Math.max(1, segment)));
        // Нормаль к отрезку: сдвиг изломов поперёк направления.
        const nx = len > 0 ? -dy / len : 0;
        const ny = len > 0 ? dx / len : 0;

        for (let i = 1; i <= n; i++)
        {
            const k = i / n;
            const off = i === n ? 0 : (rng() * 2 - 1) * jitter;
            out.push(x0 + dx * k + nx * off, y0 + dy * k + ny * off);
        }
    }

    return out;
}

/**
 * Точки по контуру скруглённого прямоугольника (по часовой стрелке от левого верхнего угла после скругления),
 * шаг ~step. Для молнии, бегущей вокруг капсулы шкалы.
 */
export function roundedRectPerimeter (x: number, y: number, w: number, h: number, r: number, step: number): Pt[]
{
    const pts: Pt[] = [];
    const rr = Math.min(r, w / 2, h / 2);
    const line = (ax: number, ay: number, bx: number, by: number): void =>
    {
        const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));

        for (let i = 0; i < n; i++)
        {
            pts.push([ ax + (bx - ax) * (i / n), ay + (by - ay) * (i / n) ]);
        }
    };
    const arc = (cx: number, cy: number, from: number): void =>
    {
        const n = Math.max(2, Math.round((Math.PI / 2) * rr / step));

        for (let i = 0; i < n; i++)
        {
            const a = from + (Math.PI / 2) * (i / n);
            pts.push([ cx + Math.cos(a) * rr, cy + Math.sin(a) * rr ]);
        }
    };

    line(x + rr, y, x + w - rr, y);
    arc(x + w - rr, y + rr, -Math.PI / 2);
    line(x + w, y + rr, x + w, y + h - rr);
    arc(x + w - rr, y + h - rr, 0);
    line(x + w - rr, y + h, x + rr, y + h);
    arc(x + rr, y + h - rr, Math.PI / 2);
    line(x, y + h - rr, x, y + rr);
    arc(x + rr, y + rr, Math.PI);

    return pts;
}

/** То, что умеет рисовать ломаную (Phaser.GameObjects.Graphics). */
export interface PathDrawer
{
    beginPath (): unknown;
    moveTo (x: number, y: number): unknown;
    lineTo (x: number, y: number): unknown;
    strokePath (): unknown;
}

/** Обводит ломаную из плоского массива [x0, y0, x1, y1, ...] текущим стилем линии. */
export function strokeFlat (g: PathDrawer, flat: readonly number[]): void
{
    if (flat.length < 4)
    {
        return;
    }

    g.beginPath();
    g.moveTo(flat[0], flat[1]);

    for (let i = 2; i < flat.length; i += 2)
    {
        g.lineTo(flat[i], flat[i + 1]);
    }

    g.strokePath();
}
