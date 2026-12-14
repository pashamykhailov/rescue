import { describe, expect, it } from 'vitest';
import type { HapticPattern } from '../src/game/haptics/Haptics';
import { HAPTIC_MATCH_CAP, hapticPattern, HapticRateLimiter, NoopHaptics, PatternHaptics } from '../src/game/haptics/Haptics';

const total = (p: HapticPattern): number => (typeof p === 'number' ? p : p.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0));

describe('hapticPattern', () =>
{
    it('лёгкий выбор, средний матч, тяжёлая спецфишка', () =>
    {
        expect(hapticPattern('select')).toBeGreaterThanOrEqual(8);
        expect(hapticPattern('select')).toBeLessThanOrEqual(10);
        expect(hapticPattern('match', 0)).toBeGreaterThanOrEqual(15);
        expect(hapticPattern('match', 0)).toBeLessThanOrEqual(20);
        expect(hapticPattern('special')).toBeGreaterThanOrEqual(35);
        expect(hapticPattern('special')).toBeLessThanOrEqual(45);
    });

    it('супер-приём: «готово» — лёгкий двойной толчок, удар молний сильнее спецфишки', () =>
    {
        expect(Array.isArray(hapticPattern('superReady'))).toBe(true);
        expect(total(hapticPattern('superReady'))).toBeLessThan(total(hapticPattern('special')));
        expect(total(hapticPattern('superStrike'))).toBeGreaterThan(total(hapticPattern('special')));
    });

    it('каскад усиливает вибрацию матча до потолка', () =>
    {
        const steps = [ 0, 1, 2, 3, 4 ].map((s) => hapticPattern('match', s) as number);

        for (let i = 1; i < steps.length; i++)
        {
            expect(steps[i]).toBeGreaterThan(steps[i - 1]);
        }

        expect(hapticPattern('match', 50)).toBe(hapticPattern('match', HAPTIC_MATCH_CAP));
        expect(hapticPattern('match', 50)).toBeLessThan(hapticPattern('special') as number);
    });

    it('отказ — двойной толчок, победа — свой рисунок', () =>
    {
        const invalid = hapticPattern('invalid');
        expect(Array.isArray(invalid)).toBe(true);
        expect((invalid as number[]).length).toBe(3);
        const win = hapticPattern('win');
        expect(Array.isArray(win)).toBe(true);
        expect((win as number[]).length).toBeGreaterThan(3);
        expect(total(hapticPattern('lose'))).toBeGreaterThan(total(hapticPattern('special')));
    });
});

describe('HapticRateLimiter', () =>
{
    it('не даёт вибрировать чаще минимального промежутка', () =>
    {
        let now = 1000;
        const limiter = new HapticRateLimiter(() => now);

        expect(limiter.allow('match')).toBe(true);
        now += 30;
        expect(limiter.allow('match')).toBe(false);
        now += 70;
        expect(limiter.allow('match')).toBe(true);
    });

    it('победа и поражение проходят всегда', () =>
    {
        const now = 0;
        const limiter = new HapticRateLimiter(() => now);
        expect(limiter.allow('select')).toBe(true);
        expect(limiter.allow('select')).toBe(false);
        expect(limiter.allow('win')).toBe(true);
        expect(limiter.allow('lose')).toBe(true);
    });
});

describe('PatternHaptics', () =>
{
    it('передаёт рисунки драйверу, уважает выключатель и частоту', () =>
    {
        let now = 0;
        let enabled = true;
        const calls: HapticPattern[] = [];
        const h = new PatternHaptics((p) => calls.push(p), () => enabled, () => now);

        h.select();
        h.select(); // слишком часто
        now += 200;
        h.match(2);
        now += 200;
        h.invalid();
        now += 200;
        enabled = false;
        h.special();
        enabled = true;
        h.win();

        expect(calls).toEqual([ 9, 24, [ 12, 70, 12 ], [ 30, 60, 30, 60, 90 ] ]);
    });

    it('ошибка драйвера не роняет игру; Noop ничего не делает', () =>
    {
        const h = new PatternHaptics(() =>
        {
            throw new Error('no motor');
        }, () => true, () => 0);
        expect(() => h.special()).not.toThrow();

        const noop = new NoopHaptics();
        expect(() =>
        {
            noop.tick(); noop.select(); noop.match(3); noop.special(); noop.invalid(); noop.win(); noop.lose();
        }).not.toThrow();
    });
});
