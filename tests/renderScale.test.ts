import { describe, expect, it } from 'vitest';
import { computeRenderScale, FrameGovernor } from '../src/game/view/renderScaleMath';

const BASE = { width: 720, height: 1280 };
const LIMITS = { maxScale: 2, maxPixels: 3_000_000, step: 0.125 };

describe('computeRenderScale', () =>
{
    it('iPhone 390×844 ×3: рисуем в настоящих пикселях (1170 / 720 = 1.625)', () =>
    {
        expect(computeRenderScale(390, 844, 3, BASE, LIMITS)).toBe(1.625);
    });

    it('обычный монитор ×1 — как раньше, 1', () =>
    {
        expect(computeRenderScale(1280, 900, 1, BASE, LIMITS)).toBe(1);
        expect(computeRenderScale(390, 844, 1, BASE, LIMITS)).toBe(1);
    });

    it('большой экран упирается в потолок пикселей, а не рисует всё подряд', () =>
    {
        // iPhone Pro Max: 430×932 ×3 = 3.6 млн пикселей > 3 млн.
        const s = computeRenderScale(430, 932, 3, BASE, LIMITS);
        const canvasPixels = (430 * 932) * (s / Math.min(430 / 720, 932 / 1280)) ** 2;
        expect(canvasPixels).toBeLessThanOrEqual(3_000_000);
        expect(s).toBeGreaterThan(1.5);
    });

    it('не больше maxScale и кратно шагу', () =>
    {
        const s = computeRenderScale(1000, 2000, 4, BASE, { ...LIMITS, maxPixels: 1e9 });
        expect(s).toBe(2);
        const t = computeRenderScale(412, 915, 2.625, BASE, LIMITS);
        expect((t / 0.125) % 1).toBe(0);
        expect(t).toBeLessThanOrEqual(412 * 2.625 / 720);
    });

    it('мусорные размеры — 1', () =>
    {
        expect(computeRenderScale(0, 0, 3, BASE, LIMITS)).toBe(1);
        expect(computeRenderScale(390, 844, Number.NaN, BASE, LIMITS)).toBe(1);
    });
});

describe('FrameGovernor', () =>
{
    const feed = (g: FrameGovernor, start: number, ms: number[]): boolean =>
    {
        let t = start;
        let slow = false;
        ms.forEach((d) =>
        {
            t += d;
            slow = g.push(t, d) || slow;
        });

        return slow;
    };

    it('энергосбережение iPhone: ровные 30 кадров — чёткость не снижаем, рваные — снижаем', () =>
    {
        const even = Array.from({ length: 300 }, (_, i) => 1000 / 30 + (i % 3) - 1);
        expect(feed(new FrameGovernor(120, 21, 0, true), 0, even)).toBe(false);
        const ragged = Array.from({ length: 300 }, (_, i) => [ 25, 33, 50 ][i % 3]);
        expect(feed(new FrameGovernor(120, 21, 0, true), 0, ragged)).toBe(true);
        expect(feed(new FrameGovernor(120, 21, 0), 0, even)).toBe(true);
    });

    it('быстрые кадры с редкими всплесками — качество не снижаем', () =>
    {
        const g = new FrameGovernor(10, 21, 0);
        expect(feed(g, 0, [ 16, 16, 90, 16, 17, 16, 120, 16, 16, 16 ])).toBe(false);
    });

    it('стабильно медленные кадры — снижаем', () =>
    {
        const g = new FrameGovernor(10, 21, 0);
        expect(feed(g, 0, Array(10).fill(33))).toBe(true);
    });

    it('после settle какое-то время не мерим', () =>
    {
        const g = new FrameGovernor(5, 21, 1000);
        g.settle(0);
        expect(feed(g, 0, Array(20).fill(33))).toBe(false);
        expect(feed(g, 2000, Array(5).fill(33))).toBe(true);
    });

    it('кадры из фона (> 250 мс) не считаются', () =>
    {
        const g = new FrameGovernor(5, 21, 0);
        expect(feed(g, 0, Array(5).fill(400))).toBe(false);
    });
});
