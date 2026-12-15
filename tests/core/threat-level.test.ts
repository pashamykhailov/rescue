import { describe, expect, it } from 'vitest';
import { DEFAULT_HERO_OUTFIT, HERO_OUTFITS, parseLevel } from '../../src/core/level';
import { ThreatMeter } from '../../src/core/threat';

describe('ThreatMeter', () =>
{
    it('растёт по времени и падает от собранных фишек', () =>
    {
        const t = new ThreatMeter({ startThreat: 0.5, risePerSec: 0.1, reliefPerTile: 0.05 });

        t.tick(2);
        expect(t.level).toBeCloseTo(0.7);

        t.relieve(4);
        expect(t.level).toBeCloseTo(0.5);
    });

    it('зажат в диапазоне 0..1 и сообщает о победе/поражении', () =>
    {
        const t = new ThreatMeter({ startThreat: 0.9, risePerSec: 1, reliefPerTile: 1 });

        t.tick(5);
        expect(t.level).toBe(1);
        expect(t.reachedTop).toBe(true);

        t.relieve(3);
        expect(t.level).toBe(0);
        expect(t.cleared).toBe(true);
    });
});

describe('parseLevel', () =>
{
    const valid = {
        id: 1, cols: 7, rows: 8, colors: 5, threatType: 'water', targetColor: 'blue',
        timeLimitSec: 90, startThreat: 0.4, risePerSec: 0.01, reliefPerTile: 0.03
    };

    it('принимает корректный уровень', () =>
    {
        expect(parseLevel({ ...valid, hero: 'pirate' })).toEqual({ ...valid, hero: 'pirate' });
    });

    it('без поля hero берёт образ по умолчанию', () =>
    {
        expect(parseLevel(valid).hero).toBe(DEFAULT_HERO_OUTFIT);
        expect(HERO_OUTFITS).toContain(DEFAULT_HERO_OUTFIT);
    });

    it('отклоняет неизвестный образ героя с понятной ошибкой', () =>
    {
        expect(() => parseLevel({ ...valid, hero: 'king' }, 'level-99.json')).toThrow(/level-99\.json: "hero" must be one of diver/);
        expect(() => parseLevel({ ...valid, hero: 3 })).toThrow(/hero/);
    });

    it('отклоняет неизвестный тип угрозы и цвет', () =>
    {
        expect(() => parseLevel({ ...valid, threatType: 'quicksand' })).toThrow(/threatType/);
        expect(() => parseLevel({ ...valid, targetColor: 'pink' })).toThrow(/targetColor/);
    });

    it('отклоняет целевой цвет, которого нет на поле', () =>
    {
        expect(() => parseLevel({ ...valid, colors: 4, targetColor: 'purple' })).toThrow(/not used/);
    });

    it('отклоняет числа вне диапазона', () =>
    {
        expect(() => parseLevel({ ...valid, startThreat: 1.5 })).toThrow(/startThreat/);
        expect(() => parseLevel({ ...valid, cols: 2.5 })).toThrow(/cols/);
    });
});
