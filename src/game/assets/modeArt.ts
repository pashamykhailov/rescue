import type { Difficulty } from '../../core/rescueRun';

/** Значки сложности (макет design-demos/difficulty.html): листик — «Спокойно», лапка — «Обычно», огонёк — «Смело». */

const INK = '#0B2E33';
/** Сторона текстуры; рисунки сделаны в квадрате 34×34. */
export const MODE_ICON_SIZE = 68;
const UNIT = 34;

function shape (c: CanvasRenderingContext2D, d: string, fill: string | null, line = 2.6): void
{
    const path = new Path2D(d);

    if (fill)
    {
        c.fillStyle = fill;
        c.fill(path);
    }

    if (line > 0)
    {
        c.lineWidth = line;
        c.stroke(path);
    }
}

export function drawModeIcon (c: CanvasRenderingContext2D, mode: Difficulty): void
{
    c.save();
    c.scale(MODE_ICON_SIZE / UNIT, MODE_ICON_SIZE / UNIT);
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.lineCap = 'round';

    if (mode === 'calm')
    {
        shape(c, 'M5 27C3 12 13 4 29 4c1 16-7 26-21 23', '#8DF0A8');
        shape(c, 'M5 30C9 20 15 14 22 11', null);
    }
    else if (mode === 'normal')
    {
        for (const [ x, y, rx, ry ] of [ [ 6.5, 15, 3.6, 4.6 ], [ 13, 8, 3.7, 5 ], [ 21, 8, 3.7, 5 ], [ 27.5, 15, 3.6, 4.6 ] ])
        {
            c.beginPath();
            c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
            c.fillStyle = '#FFF3DA';
            c.fill();
            c.lineWidth = 2.2;
            c.stroke();
        }

        shape(c, 'M17 31C9 26 8 22 10 18.5c2-3 5.500-2.500 7 0 1.500-2.500 5-3 7 0 2 3.500 1 7.500-7 12.500z', '#5A2140', 2.2);
    }
    else
    {
        shape(c, 'M17 2c2 7 11 10 11 19a11 11 0 0 1-22 1c0-5 3-7 4-11 2 1 3 3 3 5 3-3 5-8 4-14z', '#FF8A2A');
        shape(c, 'M17 16c1 4 5 5 5 9a5 5 0 0 1-10 0c0-3 4-5 5-9z', '#FFE07A', 0);
    }

    c.restore();
}
