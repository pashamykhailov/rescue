import { describe, expect, it } from 'vitest';
import { chapterOf } from '../src/core/chapters';
import { COLOR_NAMES, parseLevel } from '../src/core/level';
import { HERO_OUTFITS } from '../src/core/level';
import { difficultyTier, FIRST_GENERATED_LEVEL, generateLevel, WORLD_OUTFITS } from '../src/core/levelGen';

const ids = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('генератор уровней', () =>
{
    it('первый сгенерированный уровень — 11', () =>
    {
        expect(FIRST_GENERATED_LEVEL).toBe(11);
    });

    it('детерминирован: один номер — один и тот же уровень', () =>
    {
        for (const id of [ 11, 37, 250, 99999 ])
        {
            expect(generateLevel(id)).toEqual(generateLevel(id));
        }
    });

    it('уровни проходят ту же проверку, что и JSON-файлы', () =>
    {
        for (const id of [ ...ids(11, 300), 5000, 100000 ])
        {
            const level = generateLevel(id);
            expect(parseLevel(JSON.parse(JSON.stringify(level)), `gen-${id}`)).toEqual(level);
            expect(level.id).toBe(id);
            expect(level.cols).toBe(7);
            expect(level.rows).toBe(8);
            expect(COLOR_NAMES.indexOf(level.targetColor)).toBeLessThan(level.colors);
        }
    });

    it('миры чередуются по главам, образы — из своего мира', () =>
    {
        for (const id of ids(11, 200))
        {
            const level = generateLevel(id);
            expect(level.threatType).toBe(chapterOf(id).threatType);
            expect(WORLD_OUTFITS[chapterOf(id).threatType]).toContain(level.hero);
        }

        expect(generateLevel(11).threatType).toBe('sand');
        expect(generateLevel(16).threatType).toBe('snow');
        expect(generateLevel(21).threatType).toBe('vines');
        expect(generateLevel(26).threatType).toBe('air');
        expect(generateLevel(31).threatType).toBe('water');
        expect(generateLevel(36).threatType).toBe('lava');
    });

    it('у каждого мира 5 своих образов, все образы распределены и не повторяются', () =>
    {
        const all = Object.values(WORLD_OUTFITS).flat();
        expect(Object.values(WORLD_OUTFITS).every((list) => list.length === 5)).toBe(true);
        expect(new Set(all).size).toBe(all.length);
        expect([ ...all ].sort()).toEqual([ ...HERO_OUTFITS ].sort());
    });

    it('в главе все пять образов мира', () =>
    {
        for (const first of [ 11, 16, 21, 26, 31, 41, 96 ])
        {
            const heroes = new Set(ids(first, first + 4).map((id) => generateLevel(id).hero));
            expect(heroes.size).toBe(5);
        }
    });

    it('целевой цвет соседних уровней не повторяется', () =>
    {
        for (const id of ids(11, 1000))
        {
            expect(generateLevel(id + 1).targetColor).not.toBe(generateLevel(id).targetColor);
        }
    });

    it('сложность «пилой»: растёт внутри главы, в начале следующей отпускает', () =>
    {
        for (const first of [ 11, 16, 51, 201 ])
        {
            const chapter = ids(first, first + 4).map(generateLevel);

            for (let i = 2; i < chapter.length; i++)
            {
                expect(chapter[i].startThreat).toBeGreaterThan(chapter[i - 1].startThreat);
                expect(chapter[i].risePerSec).toBeGreaterThanOrEqual(chapter[i - 1].risePerSec);
            }

            const next = generateLevel(first + 5);
            expect(next.startThreat).toBeLessThan(chapter[4].startThreat);
        }
    });

    it('общий рост медленный и с потолком', () =>
    {
        expect(difficultyTier(3)).toBe(0);
        expect(difficultyTier(7)).toBeGreaterThan(difficultyTier(5));
        expect(difficultyTier(50)).toBe(1);

        // После потолка уровни на тех же местах в главе одинаково сложные.
        const capped = (id: number) =>
        {
            const { startThreat, risePerSec, reliefPerTile, timeLimitSec, colors } = generateLevel(id);

            return { startThreat, risePerSec, reliefPerTile, timeLimitSec, colors };
        };
        expect(capped(1005)).toEqual(capped(505));
        expect(capped(100000)).toEqual(capped(500));

        // Потолок: самый трудный уровень не жёстче заданных границ.
        for (const id of [ 55, 500, 100000 ])
        {
            const hardest = generateLevel(id);
            expect(hardest.startThreat).toBeLessThanOrEqual(0.5);
            expect(hardest.risePerSec).toBeLessThanOrEqual(0.012);
            expect(hardest.reliefPerTile).toBeGreaterThanOrEqual(0.029);
        }
    });
});
