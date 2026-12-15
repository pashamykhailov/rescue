import { describe, expect, it } from 'vitest';
import type { HeroOutfit } from '../src/core/level';
import { HERO_OUTFITS } from '../src/core/level';
import { generateLevel } from '../src/core/levelGen';
import { firstLevelsOf, isOutfitUnlocked, unlockedCount } from '../src/core/wardrobe';

describe('гардероб Лапкинса', () =>
{
    const heroes: HeroOutfit[] = [ 'diver', 'pirate', 'diver', 'wizard' ];
    const first = firstLevelsOf((n) => heroes[(n - 1) % heroes.length], 8);

    it('запоминает первый уровень каждого образа', () =>
    {
        expect(first.get('diver')).toBe(1);
        expect(first.get('pirate')).toBe(2);
        expect(first.get('wizard')).toBe(4);
        expect(first.has('ninja')).toBe(false);
    });

    it('образ открыт, когда игрок дошёл до его уровня', () =>
    {
        expect(isOutfitUnlocked(first, 'wizard', 3)).toBe(false);
        expect(isOutfitUnlocked(first, 'wizard', 4)).toBe(true);
        expect(isOutfitUnlocked(first, 'ninja', 100)).toBe(false);
        expect(unlockedCount(first, [ 'diver', 'pirate', 'wizard' ], 2)).toBe(2);
    });

    it('в бесконечных уровнях встречаются все образы', () =>
    {
        // Уровни 1–10 — ручные (JSON), но их образы — первые пять каждого из двух миров; генератор тоже их выдаёт.
        const all = firstLevelsOf((n) => generateLevel(Math.max(11, n)).hero);

        for (const outfit of HERO_OUTFITS)
        {
            expect(all.has(outfit), outfit).toBe(true);
        }
    });
});
