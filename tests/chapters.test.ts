import { describe, expect, it } from 'vitest';
import { CHAPTER_SIZE, chapterIndexOf, chapterInfo, chapterOf, legacyStarsFor, WORLD_CYCLE, worldOfThreat } from '../src/core/chapters';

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

    it('шесть миров по кругу: вода, лава, пустыня, мороз, джунгли, космос', () =>
    {
        expect(WORLD_CYCLE).toEqual([ 'water', 'lava', 'sand', 'snow', 'vines', 'air' ]);
        expect([ 1, 2, 3, 4, 5, 6, 7, 8 ].map((i) => chapterInfo(i).threatType))
            .toEqual([ 'water', 'lava', 'sand', 'snow', 'vines', 'air', 'water', 'lava' ]);
        expect(chapterOf(12).threatType).toBe('sand');
        expect(chapterOf(17).threatType).toBe('snow');
        expect(chapterOf(30).threatType).toBe('air');
        expect(chapterOf(31).threatType).toBe('water');
    });

    it('старые типы-заготовки показываются в похожем мире', () =>
    {
        expect(worldOfThreat('fire')).toBe('lava');
        expect(worldOfThreat('freeze')).toBe('snow');
        expect(worldOfThreat('crush')).toBe('water');
        expect(worldOfThreat('vines')).toBe('vines');
    });

    it('границы главы', () =>
    {
        expect(chapterInfo(3)).toEqual({ index: 3, threatType: 'sand', firstLevel: 11, lastLevel: 15 });
        expect(chapterOf(20)).toEqual({ index: 4, threatType: 'snow', firstLevel: 16, lastLevel: 20 });
    });

    it('звёзды по доле оставшегося времени', () =>
    {
        expect(legacyStarsFor(null, 100)).toBe(0);
        expect(legacyStarsFor(0, 100)).toBe(1);
        expect(legacyStarsFor(19, 100)).toBe(1);
        expect(legacyStarsFor(20, 100)).toBe(2);
        expect(legacyStarsFor(39, 100)).toBe(2);
        expect(legacyStarsFor(40, 100)).toBe(3);
        expect(legacyStarsFor(10, 0)).toBe(1);
    });
});
