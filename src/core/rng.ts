import type { Rng } from './types';

/** Детерминированный генератор mulberry32: одинаковое зерно — одинаковое поле (удобно для тестов). */
export function createSeededRng (seed: number): Rng
{
    let a = seed >>> 0;

    return () =>
    {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

/** Целое число в диапазоне [0, maxExclusive). */
export function randomInt (rng: Rng, maxExclusive: number): number
{
    return Math.floor(rng() * maxExclusive);
}

/** Перемешивание Фишера — Йетса на месте. */
export function shuffleInPlace<T> (items: T[], rng: Rng): T[]
{
    for (let i = items.length - 1; i > 0; i--)
    {
        const j = randomInt(rng, i + 1);
        const tmp = items[i];
        items[i] = items[j];
        items[j] = tmp;
    }

    return items;
}
