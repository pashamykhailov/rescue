import type { HeroOutfit } from './level';

/**
 * Гардероб Лапкинса (вкладка «Персонаж»): какой образ на каком уровне встречается впервые
 * и какие образы уже открыты. Чистая логика без Phaser — уровни приходят функцией heroOf.
 */

/** Сколько уровней вперёд искать первое появление образа. */
export const WARDROBE_SCAN_LIMIT = 400;

/** Первый уровень (1..limit), на котором встречается каждый образ; образа нет в этих уровнях — его нет в ответе. */
export function firstLevelsOf (heroOf: (levelId: number) => HeroOutfit, limit = WARDROBE_SCAN_LIMIT): ReadonlyMap<HeroOutfit, number>
{
    const first = new Map<HeroOutfit, number>();

    for (let n = 1; n <= limit; n++)
    {
        const hero = heroOf(n);

        if (!first.has(hero))
        {
            first.set(hero, n);
        }
    }

    return first;
}

/** Образ открыт, если игрок уже дошёл до уровня, где он встречается (reached — текущий уровень игрока). */
export function isOutfitUnlocked (first: ReadonlyMap<HeroOutfit, number>, outfit: HeroOutfit, reached: number): boolean
{
    const n = first.get(outfit);

    return n !== undefined && n <= reached;
}

/** Сколько образов мира открыто. */
export function unlockedCount (first: ReadonlyMap<HeroOutfit, number>, outfits: readonly HeroOutfit[], reached: number): number
{
    return outfits.filter((o) => isOutfitUnlocked(first, o, reached)).length;
}
