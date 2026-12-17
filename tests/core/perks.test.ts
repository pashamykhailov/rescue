import { describe, expect, it } from 'vitest';
import type { LevelData } from '../../src/core';
import { applyDifficulty, applyPerks, cosyBonus, lateRise, NO_TALENTS, NOTHING_WORN, RescueRun, RUN_RULES, SUPER_METER_RULE, SURPRISE_RULES, TALENT_IDS, TALENT_VALUES, TALENT_COST, TALENT_MAX, WEAR, WEAR_SLOTS } from '../../src/core';
import { challengeUrl, parseChallenge } from '../../src/core/challenge';

const level = { id: 12, startThreat: 0.4, risePerSec: 0.01, reliefPerTile: 0.03, timeLimitSec: 90 } as LevelData;
const max = { long: 4, often: 4, paw: 4, warm: 4, slow: 4, rain: 4 };

describe('applyPerks', () =>
{
    it('без покупок правила ровно те же, что в игре', () =>
    {
        const p = applyPerks(level, NO_TALENTS, NOTHING_WORN);
        expect(p.level).toEqual(level);
        expect(p.surprises).toEqual(SURPRISE_RULES);
        expect(p.meter).toEqual(SUPER_METER_RULE);
        expect([ p.startCharge, p.rainbowCharge ]).toEqual([ 0, 0 ]);
        expect(p.run).toEqual({ ...RUN_RULES, secondChanceTo: null });
    });

    it('таланты на максимуме дают обещанные числа', () =>
    {
        const p = applyPerks(level, max);
        expect(p.surprises.helperSec).toBe(6);
        expect(p.surprises.bonusGap).toEqual([ 14, 24 ]);
        expect(p.meter.capacity).toBe(36);
        expect(p.startCharge).toBe(7);
        expect(p.rainbowCharge).toBe(7);
        expect(p.level.risePerSec).toBeCloseTo(0.009, 6);
    });

    it('одежда: старт, сила фишек, протечка, раздумья', () =>
    {
        const p = applyPerks(level, NO_TALENTS, { hat: 'wizard', suit: 'hero', back: 'jetpack', hand: 'stick' });
        expect(p.level.startThreat).toBeCloseTo(0.35);
        expect(p.level.reliefPerTile).toBeCloseTo(0.033);
        expect(p.surprises.leakThreat).toBeCloseTo(0.025);
        expect(p.run.waitSec).toBeCloseTo(2.5);
    });

    it('у таланта столько ступеней, сколько цен, а вещи дорожают вместе с пользой', () =>
    {
        expect(TALENT_COST).toHaveLength(TALENT_MAX);
        TALENT_IDS.forEach((id) => expect(TALENT_VALUES[id]).toHaveLength(TALENT_MAX + 1));
        WEAR_SLOTS.forEach((s) =>
        {
            expect(WEAR[s][0].price).toBe(0);
            WEAR[s].slice(1).forEach((w, i) =>
            {
                expect(w.value).toBeGreaterThan(WEAR[s][i].value);
                expect(w.price).toBeGreaterThan(WEAR[s][i].price);
            });
        });
        const ids = WEAR_SLOTS.flatMap((s) => WEAR[s].map((w) => w.id));
        expect(new Set(ids).size).toBe(ids.length);
    });
});

describe('поздние уровни и второй шанс', () =>
{
    it('первые уровни прежние, дальше угроза ускоряется плавно и до потолка', () =>
    {
        const { from, to, rise } = RUN_RULES.late;
        expect(lateRise(1)).toBe(1);
        expect(lateRise(from)).toBe(1);
        expect(lateRise((from + to) / 2)).toBeCloseTo((1 + rise) / 2);
        expect(lateRise(to)).toBeCloseTo(rise);
        expect(lateRise(500)).toBeCloseTo(rise);
        expect(applyDifficulty({ ...level, id: 500 }, 'calm').risePerSec).toBeCloseTo(0.01 * RUN_RULES.rise.calm * rise, 6);
    });

    it('второй шанс срабатывает один раз и только с 30 уровня', () =>
    {
        const late = { ...level, id: 30, startThreat: 0.95, risePerSec: 0.1 };
        const run = new RescueRun(late, applyPerks(late).run);
        expect(run.tick(1)).toBe(true);
        expect(run.threat.level).toBeCloseTo(0.8);
        expect(run.tick(3)).toBe(false);
        expect(run.threat.reachedTop).toBe(true);

        const early = { ...late, id: 29 };
        const strict = new RescueRun(early, applyPerks(early).run);
        expect(strict.tick(1)).toBe(false);
        expect(strict.threat.reachedTop).toBe(true);
    });
});

describe('домик и вызов', () =>
{
    it('уют даёт звёзды с трёх и с шести вещей', () =>
    {
        expect([ 0, 2, 3, 5, 6 ].map(cosyBonus)).toEqual([ 0, 0, 1, 1, 2 ]);
    });

    it('вызов переживает дорогу через ссылку, испорченная ссылка не мешает', () =>
    {
        const url = challengeUrl('https://example.com/play/?old=1#x', { level: 23, stars: 3 });
        expect(url).toBe('https://example.com/play/?c=23-3');
        expect(parseChallenge(new URL(url).search)).toEqual({ level: 23, stars: 3 });
        [ '', '?c=', '?c=0-3', '?c=23-9', '?c=-1-2', '?c=abc' ].forEach((s) => expect(parseChallenge(s)).toBeNull());
    });
});
