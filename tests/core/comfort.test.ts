import { describe, expect, it } from 'vitest';
import { FlashLimiter, HitStopChain, traumaOffset } from '../../src/core/comfort';

const FLASH = { windowMs: 1000, maxBright: 3, brightAlpha: 0.3, softAlpha: 0.15 };
const STOP = { chainMs: 500, decay: 0.5, minMs: 25 };

describe('FlashLimiter', () =>
{
    it('3 яркие вспышки в секунду можно, 4-я становится мягкой', () =>
    {
        const f = new FlashLimiter(FLASH);
        expect(f.allow(0, 0.65)).toBe(0.65);
        expect(f.allow(200, 0.65)).toBe(0.65);
        expect(f.allow(400, 0.65)).toBe(0.65);
        expect(f.allow(600, 0.65)).toBe(0.15);
    });

    it('через секунду снова можно', () =>
    {
        const f = new FlashLimiter(FLASH);
        [ 0, 100, 200 ].forEach((t) => f.allow(t, 0.65));
        expect(f.allow(1000, 0.65)).toBe(0.65);
    });

    it('слабые вспышки не ограничиваются и не считаются', () =>
    {
        const f = new FlashLimiter(FLASH);

        for (let t = 0; t < 1000; t += 50)
        {
            expect(f.allow(t, 0.18)).toBe(0.18);
        }

        expect(f.allow(999, 0.65)).toBe(0.65);
    });
});

describe('HitStopChain', () =>
{
    it('одиночные удары — полный стоп-кадр', () =>
    {
        const h = new HitStopChain(STOP);
        expect(h.next(0, 70)).toBe(70);
        expect(h.next(2000, 70)).toBe(70);
    });

    it('серия подряд — каждый короче, потом без замирания', () =>
    {
        const h = new HitStopChain(STOP);
        expect(h.next(0, 70)).toBe(70);
        expect(h.next(300, 70)).toBe(35);
        expect(h.next(600, 70)).toBe(0);
    });

    it('после паузы серия начинается заново', () =>
    {
        const h = new HitStopChain(STOP);
        h.next(0, 70);
        h.next(300, 70);
        expect(h.next(2000, 70)).toBe(70);
    });
});

describe('traumaOffset', () =>
{
    it('без травмы — на месте, с травмой — в пределах амплитуды', () =>
    {
        expect(traumaOffset(1.23, 0, 14, 8)).toEqual({ x: 0, y: 0 });

        for (let t = 0; t < 2; t += 0.013)
        {
            const o = traumaOffset(t, 1, 14, 8);
            expect(Math.abs(o.x)).toBeLessThanOrEqual(14);
            expect(Math.abs(o.y)).toBeLessThanOrEqual(8);
        }
    });

    it('плавно: соседние кадры (16 мс) близко друг к другу', () =>
    {
        const a = traumaOffset(0.5, 1, 14, 8);
        const b = traumaOffset(0.516, 1, 14, 8);
        expect(Math.abs(a.x - b.x)).toBeLessThan(14);
    });
});
