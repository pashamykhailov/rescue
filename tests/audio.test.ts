import { reviveAudio } from '../src/game/audio/AudioEngine';
import { describe, expect, it } from 'vitest';
import {
    cascadeEscalation, cascadeSemitones, MAJOR_PENTATONIC, midiToHz, MUSIC_TEMPO, musicIntensity, musicTempo,
    nextMelodyDegree, pickVariant, randomDetune, scaleDegreeToSemitones, semitoneRatio
} from '../src/game/audio/tuning';

/** Детерминированный «генератор» из списка значений по кругу. */
const seq = (...values: number[]) =>
{
    let i = 0;

    return () => values[i++ % values.length];
};

describe('tuning: высота тона по каскаду', () =>
{
    it('ступени пентатоники и переход через октаву', () =>
    {
        expect([ 0, 1, 2, 3, 4 ].map((d) => scaleDegreeToSemitones(d))).toEqual([ ...MAJOR_PENTATONIC ]);
        expect(scaleDegreeToSemitones(5)).toBe(12);
        expect(scaleDegreeToSemitones(7)).toBe(16);
    });

    it('каждый шаг каскада выше предыдущего, дальше потолка не растёт', () =>
    {
        const tones = [ 0, 1, 2, 3, 4, 5, 6, 7 ].map((s) => cascadeSemitones(s));
        expect(tones[0]).toBe(0);

        for (let i = 1; i < tones.length; i++)
        {
            expect(tones[i]).toBeGreaterThan(tones[i - 1]);
        }

        expect(cascadeSemitones(20)).toBe(cascadeSemitones(7));
        expect(cascadeSemitones(-3)).toBe(0);
    });

    it('частоты: A4 = 440, октава = ×2', () =>
    {
        expect(midiToHz(69)).toBeCloseTo(440);
        expect(midiToHz(81)).toBeCloseTo(880);
        expect(semitoneRatio(12)).toBeCloseTo(2);
    });

    it('эскалация 0..1 с потолком', () =>
    {
        expect(cascadeEscalation(0, 4)).toBe(0);
        expect(cascadeEscalation(2, 4)).toBe(0.5);
        expect(cascadeEscalation(9, 4)).toBe(1);
        expect(cascadeEscalation(3, 0)).toBe(0);
    });
});

describe('tuning: вариации', () =>
{
    it('вариация не повторяет предыдущую подряд', () =>
    {
        for (const r of [ 0, 0.2, 0.5, 0.7, 0.99 ])
        {
            for (let last = 0; last < 4; last++)
            {
                const v = pickVariant(4, last, () => r);
                expect(v).not.toBe(last);
                expect(v).toBeGreaterThanOrEqual(0);
                expect(v).toBeLessThan(4);
            }
        }
    });

    it('без предыдущей — любая, одна вариация — всегда 0', () =>
    {
        expect(pickVariant(4, -1, () => 0.99)).toBe(3);
        expect(pickVariant(1, 0, () => 0.5)).toBe(0);
    });

    it('расстройка в пределах ±spread', () =>
    {
        expect(randomDetune(() => 0, 0.04)).toBeCloseTo(0.96);
        expect(randomDetune(() => 0.5, 0.04)).toBeCloseTo(1);
        expect(randomDetune(() => 0.999999, 0.04)).toBeCloseTo(1.04);
    });
});

describe('tuning: музыка', () =>
{
    it('темп растёт с угрозой и ограничен', () =>
    {
        expect(musicTempo(0)).toBe(MUSIC_TEMPO.calmBpm);
        expect(musicTempo(1)).toBe(MUSIC_TEMPO.panicBpm);
        expect(musicTempo(-1)).toBe(MUSIC_TEMPO.calmBpm);
        expect(musicTempo(5)).toBe(MUSIC_TEMPO.panicBpm);
        expect(musicTempo(0.7)).toBeGreaterThan(musicTempo(0.3));
        expect(musicIntensity(0.5)).toBeCloseTo(0.5);
    });

    it('мелодия ходит не дальше чем на 2 ступени и не выходит за диапазон', () =>
    {
        const rng = seq(0, 0.99, 0.5, 0.3, 0.8);
        let d = 0;

        for (let i = 0; i < 50; i++)
        {
            const next = nextMelodyDegree(d, rng, 0, 9);
            expect(Math.abs(next - d)).toBeLessThanOrEqual(2);
            expect(next).toBeGreaterThanOrEqual(0);
            expect(next).toBeLessThanOrEqual(9);
            d = next;
        }
    });
});

describe('reviveAudio: звук после звонка или сворачивания', () =>
{
    /** Часы звука идут, только если контекст не завис. */
    const fake = (stuck: boolean, state: AudioContextState = 'running') =>
    {
        const calls: string[] = [];
        let time = 0;
        const ctx = {
            state,
            get currentTime () { return stuck || ctx.state !== 'running' ? time : ++time; },
            suspend: async () => { calls.push('suspend'); ctx.state = 'suspended'; },
            resume: async () => { calls.push('resume'); if (ctx.state === 'suspended') { stuck = false; } ctx.state = 'running'; }
        };

        return { ctx, calls };
    };

    it('звук идёт — не трогаем', async () =>
    {
        const { ctx, calls } = fake(false);
        expect(await reviveAudio(ctx, 1)).toBe(true);
        expect(calls).toEqual([]);
    });

    it('пишет «running», а часы стоят — выключаем и включаем', async () =>
    {
        const { ctx, calls } = fake(true);
        expect(await reviveAudio(ctx, 1)).toBe(true);
        expect(calls).toEqual([ 'suspend', 'resume' ]);
    });

    it('resume без касания не отвечает — не висим, пробуем позже', async () =>
    {
        const never = (): Promise<void> => new Promise(() => undefined);
        expect(await reviveAudio({ state: 'interrupted' as AudioContextState, currentTime: 0, suspend: never, resume: never }, 1)).toBe(false);
    });
});
