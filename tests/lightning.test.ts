import { describe, expect, it } from 'vitest';
import { createSeededRng } from '../src/core/rng';
import { boltPoints, roundedRectPerimeter } from '../src/game/view/lightning';

describe('boltPoints (ломаная молнии)', () =>
{
    it('начинается и заканчивается в опорных точках, изломы — в пределах jitter', () =>
    {
        const pts = boltPoints([ [ 0, 0 ], [ 0, 100 ] ], 10, 5, createSeededRng(3));

        expect(pts.slice(0, 2)).toEqual([ 0, 0 ]);
        expect(pts.slice(-2)).toEqual([ 0, 100 ]);
        expect(pts.length / 2).toBe(11);

        for (let i = 0; i < pts.length; i += 2)
        {
            expect(Math.abs(pts[i])).toBeLessThanOrEqual(5);
        }
    });

    it('проходит через все промежуточные опоры', () =>
    {
        const pts = boltPoints([ [ 0, 0 ], [ 50, 0 ], [ 50, 50 ] ], 25, 4, createSeededRng(7));
        const pairs: [ number, number ][] = [];

        for (let i = 0; i < pts.length; i += 2)
        {
            pairs.push([ pts[i], pts[i + 1] ]);
        }

        expect(pairs).toContainEqual([ 50, 0 ]);
    });
});

describe('roundedRectPerimeter', () =>
{
    it('все точки лежат в пределах прямоугольника', () =>
    {
        const pts = roundedRectPerimeter(10, 20, 200, 60, 20, 6);

        expect(pts.length).toBeGreaterThan(40);

        for (const [ x, y ] of pts)
        {
            expect(x).toBeGreaterThanOrEqual(10 - 1e-9);
            expect(x).toBeLessThanOrEqual(210 + 1e-9);
            expect(y).toBeGreaterThanOrEqual(20 - 1e-9);
            expect(y).toBeLessThanOrEqual(80 + 1e-9);
        }
    });
});
