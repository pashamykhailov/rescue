import { describe, expect, it } from 'vitest';
import { getLevel, getNextLevel, LEVELS } from '../src/game/levelRegistry';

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

    it('у каждого уровня свой образ Лапкинса', () =>
    {
        expect(LEVELS.map((l) => l.hero)).toEqual([
            'diver', 'pirate', 'astronaut', 'agent', 'superhero',
            'firefighter', 'wizard', 'detective', 'rockstar', 'ninja'
        ]);
    });

    it('поле 7×8, а следующий уровень ищется по id', () =>
    {
        expect(LEVELS.every((l) => l.cols === 7 && l.rows === 8)).toBe(true);
        expect(getNextLevel(5).id).toBe(6);
    });
});

describe('бесконечные уровни', () =>
{
    it('уровни 1–10 берутся из JSON, дальше — генерируются', () =>
    {
        expect(getLevel(7)).toBe(LEVELS[6]);
        expect(getLevel(11).id).toBe(11);
        expect(getLevel(12345).id).toBe(12345);
    });

    it('после 10-го уровня следующий есть всегда', () =>
    {
        expect(getNextLevel(10).id).toBe(11);
        expect(getNextLevel(999).id).toBe(1000);
    });

    it('странные номера приводятся к уровню ≥ 1', () =>
    {
        expect(getLevel(undefined).id).toBe(1);
        expect(getLevel(0).id).toBe(1);
        expect(getLevel(-5).id).toBe(1);
        expect(getLevel(3.7).id).toBe(3);
    });

    it('целевой цвет соседних уровней не повторяется (и на стыке ручных и сгенерированных)', () =>
    {
        for (let id = 1; id < 400; id++)
        {
            expect(getLevel(id + 1).targetColor, `levels ${id}/${id + 1}`).not.toBe(getLevel(id).targetColor);
        }
    });
});
