import type { ThreatType } from './level';

/**
 * Главы бесконечной карты: уровни идут главами по CHAPTER_SIZE, миры сменяют друг друга по кругу WORLD_CYCLE
 * (глава 1 — вода, 2 — лава, 3 — пустыня, 4 — мороз, 5 — джунгли, 6 — космос, 7 — снова вода, …).
 * Уровни 1–10 из JSON попадают ровно в главы 1 и 2.
 */
export const CHAPTER_SIZE = 5;

/** Миры по порядку глав. Мир = тип угрозы его уровней. */
export const WORLD_CYCLE = [ 'water', 'lava', 'sand', 'snow', 'vines', 'air' ] as const satisfies readonly ThreatType[];
export type WorldId = typeof WORLD_CYCLE[number];

/** Мир для любого типа угрозы: старые типы-заготовки показываются в похожем мире. */
export function worldOfThreat (t: ThreatType): WorldId
{
    switch (t)
    {
        case 'fire':
            return 'lava';
        case 'freeze':
            return 'snow';
        case 'crush':
            return 'water';
        default:
            return t;
    }
}

export interface ChapterInfo
{
    /** Номер главы, с 1. */
    readonly index: number;
    readonly threatType: WorldId;
    /** Первый и последний уровень главы (включительно). */
    readonly firstLevel: number;
    readonly lastLevel: number;
}

export function chapterIndexOf (levelId: number): number
{
    return Math.floor((Math.max(1, levelId) - 1) / CHAPTER_SIZE) + 1;
}

export function chapterInfo (index: number): ChapterInfo
{
    const i = Math.max(1, Math.floor(index));
    const firstLevel = (i - 1) * CHAPTER_SIZE + 1;

    return {
        index: i,
        threatType: WORLD_CYCLE[(i - 1) % WORLD_CYCLE.length],
        firstLevel,
        lastLevel: firstLevel + CHAPTER_SIZE - 1
    };
}

export function chapterOf (levelId: number): ChapterInfo
{
    return chapterInfo(chapterIndexOf(levelId));
}

/** Звёзды за победу (1..3) по доле оставшегося времени; 0 — уровень не пройден. */
export function legacyStarsFor (bestTimeLeftSec: number | null, timeLimitSec: number): 0 | 1 | 2 | 3
{
    if (bestTimeLeftSec === null)
    {
        return 0;
    }

    const share = timeLimitSec > 0 ? bestTimeLeftSec / timeLimitSec : 0;

    if (share >= 0.4)
    {
        return 3;
    }

    return share >= 0.2 ? 2 : 1;
}
