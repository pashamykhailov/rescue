import { describe, expect, it } from 'vitest';
import { applyDifficulty, RescueRun, RUN_RULES } from '../../src/core/rescueRun';
import type { LevelData } from '../../src/core/level';

const level = { id: 1, startThreat: 0.4, risePerSec: 0.01, reliefPerTile: 0.03, timeLimitSec: 90 } as LevelData;

describe('applyDifficulty', () =>
{
    it('сложность меняет только скорость угрозы, старт у всех один', () =>
    {
        const calm = applyDifficulty(level, 'calm');
        const brave = applyDifficulty(level, 'brave');
        expect(calm.startThreat).toBe(RUN_RULES.start);
        expect(brave.startThreat).toBe(RUN_RULES.start);
        expect(calm.risePerSec).toBeCloseTo(0.01 * RUN_RULES.rise.calm);
        expect(brave.risePerSec).toBeCloseTo(0.01 * RUN_RULES.rise.brave);
        expect(level.startThreat).toBe(0.4);
    });

    it('старт не зависит от числа в уровне и ниже линии паники', () =>
    {
        expect(applyDifficulty({ ...level, startThreat: 0.7 }, 'normal').startThreat).toBe(RUN_RULES.start);
        expect(RUN_RULES.start).toBeLessThan(RUN_RULES.hotLine);
    });
});

describe('RescueRun', () =>
{
    it('угроза ждёт раздумий и снова растёт после хода', () =>
    {
        const run = new RescueRun(level);
        run.tick(3.5);
        expect(run.threat.level).toBeCloseTo(0.435);
        run.tick(10);
        expect(run.threat.level).toBeCloseTo(0.455);
        run.moved();
        run.tick(1);
        expect(run.threat.level).toBeCloseTo(0.465);
    });

    it('итог не зависит от частоты кадров', () =>
    {
        const a = new RescueRun({ ...level, startThreat: 0.58 });
        const b = new RescueRun({ ...level, startThreat: 0.58 });
        a.tick(30);

        for (let i = 0; i < 1800; i++)
        {
            b.tick(1 / 60);
        }

        expect(b.threat.level).toBeCloseTo(a.threat.level, 6);
        expect(b.stars).toBe(a.stars);
    });

    it('фишки цели сильнее только после двух минут', () =>
    {
        const run = new RescueRun({ ...level, risePerSec: 0 });
        run.tick(120);
        expect(run.tileStrength).toBe(1);
        run.tick(60);
        expect(run.tileStrength).toBeCloseTo(1.5);
        run.relieve(2);
        expect(run.threat.level).toBeCloseTo(0.4 - 0.09);
    });

    it('звёзды: важно, сколько угроза держалась высоко, а не сам всплеск', () =>
    {
        const still = { ...level, risePerSec: 0 };
        const at = (startThreat: number, sec: number) =>
        {
            const run = new RescueRun({ ...still, startThreat });
            run.tick(sec);

            return run.stars;
        };

        expect(at(0.5, 100)).toBe(3);
        expect(at(0.7, 10)).toBe(3);
        expect(at(0.7, 11)).toBe(2);
        expect(at(0.9, 5)).toBe(3);
        expect(at(0.9, 6)).toBe(1);
    });
});
