import { describe, expect, it } from 'vitest';
import { CHAPTER_SIZE, chapterIndexOf, chapterInfo, chapterOf, starsFor } from '../src/core/chapters';

describe('главы', () =>
{
    it('по 5 уровней в главе', () =>
    {
        expect(CHAPTER_SIZE).toBe(5);
        expect(chapterIndexOf(1)).toBe(1);
        expect(chapterIndexOf(5)).toBe(1);
        expect(chapterIndexOf(6)).toBe(2);
        expect(chapterIndexOf(11)).toBe(3);
        expect(chapterIndexOf(1000)).toBe(200);
        expect(chapterIndexOf(0)).toBe(1);
    });

    it('нечётная глава — вода, чётная — лава', () =>
    {
        expect(chapterInfo(1).threatType).toBe('water');
        expect(chapterInfo(2).threatType).toBe('lava');
        expect(chapterInfo(3).threatType).toBe('water');
        expect(chapterOf(12).threatType).toBe('water');
        expect(chapterOf(17).threatType).toBe('lava');
    });

    it('границы главы', () =>
    {
        expect(chapterInfo(3)).toEqual({ index: 3, threatType: 'water', firstLevel: 11, lastLevel: 15 });
        expect(chapterOf(20)).toEqual({ index: 4, threatType: 'lava', firstLevel: 16, lastLevel: 20 });
    });

    it('звёзды по доле оставшегося времени', () =>
    {
        expect(starsFor(null, 100)).toBe(0);
        expect(starsFor(0, 100)).toBe(1);
        expect(starsFor(19, 100)).toBe(1);
        expect(starsFor(20, 100)).toBe(2);
        expect(starsFor(39, 100)).toBe(2);
        expect(starsFor(40, 100)).toBe(3);
        expect(starsFor(10, 0)).toBe(1);
    });
});
