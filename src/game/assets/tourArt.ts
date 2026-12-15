import type { Ctx } from './heroKit';

/** Лапка-указатель обучения: подушечки сверху, рукав вниз. Точка касания — середина подушечек. */
export const TOUR_PAW_TEX = { width: 170, height: 222, tipX: 85, tipY: 66 } as const;

const INK = '#0B2E33';

export function drawTourPaw (c: Ctx): void
{
    c.save();
    c.scale(170 / 92, 170 / 92);
    c.lineWidth = 4;
    c.strokeStyle = INK;
    c.lineJoin = 'round';
    c.fillStyle = '#3CDCB0';
    c.beginPath();
    c.moveTo(24, 62);
    c.lineTo(32, 116);
    c.lineTo(68, 116);
    c.lineTo(70, 60);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(46, 42, 34, 36, 0, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    // Блик слева сверху.
    c.strokeStyle = '#B9FFE9';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(46, 43, 27, Math.PI * 1.1, Math.PI * 1.45);
    c.stroke();
    c.fillStyle = '#FFF3DA';

    for (const [ x, y, r ] of [ [ 25, 44, 6.5 ], [ 37, 28, 7 ], [ 55, 28, 7 ], [ 67, 44, 6.5 ] ])
    {
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
    }

    c.fillStyle = '#3A1A3C';
    c.beginPath();
    c.moveTo(46, 66);
    c.bezierCurveTo(26, 54, 32, 39, 46, 46);
    c.bezierCurveTo(60, 39, 66, 54, 46, 66);
    c.fill();
    c.restore();
}
