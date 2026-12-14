import type { ThreatType } from './level';

/**
 * Главы бесконечной карты: уровни идут главами по CHAPTER_SIZE, миры чередуются
 * (глава 1 — вода, 2 — лава, 3 — вода, …). Уровни 1–10 из JSON попадают ровно в главы 1 и 2.
 */
export const CHAPTER_SIZE = 5;

export interface ChapterInfo
{
    /** Номер главы, с 1. */
    readonly index: number;
    readonly threatType: ThreatType;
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
        threatType: i % 2 === 1 ? 'water' : 'lava',
        firstLevel,
        lastLevel: firstLevel + CHAPTER_SIZE - 1
    };
}

export function chapterOf (levelId: number): ChapterInfo
{
    return chapterInfo(chapterIndexOf(levelId));
}

/** Звёзды за победу (1..3) по доле оставшегося времени; 0 — уровень не пройден. */
export function starsFor (bestTimeLeftSec: number | null, timeLimitSec: number): 0 | 1 | 2 | 3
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
