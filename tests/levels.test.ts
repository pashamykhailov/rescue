import { describe, expect, it } from 'vitest';
import { getNextLevel, LEVELS } from '../src/game/levelRegistry';

describe('файлы уровней', () =>
{
    it('все уровни из src/levels загружаются и проходят проверку', () =>
    {
        expect(LEVELS).toHaveLength(10);
        expect(LEVELS.map((l) => l.id)).toEqual([ 1, 2, 3, 4, 5, 6, 7, 8, 9, 10 ]);
    });

    it('первые 5 уровней — вода, следующие 5 — лава', () =>
    {
        expect(LEVELS.slice(0, 5).every((l) => l.threatType === 'water')).toBe(true);
        expect(LEVELS.slice(5).every((l) => l.threatType === 'lava')).toBe(true);
    });

    it('у каждого уровня свой образ Лапикса', () =>
    {
        expect(LEVELS.map((l) => l.hero)).toEqual([
            'diver', 'pirate', 'astronaut', 'agent', 'superhero',
            'firefighter', 'wizard', 'detective', 'rockstar', 'ninja'
        ]);
    });

    it('поле 7×8, а следующий уровень ищется по id', () =>
    {
        expect(LEVELS.every((l) => l.cols === 7 && l.rows === 8)).toBe(true);
        expect(getNextLevel(5)?.id).toBe(6);
        expect(getNextLevel(10)).toBeUndefined();
    });
});
