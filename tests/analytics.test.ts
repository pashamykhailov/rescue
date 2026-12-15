import { describe, expect, it, vi } from 'vitest';
import { runSummary } from '../src/game/analytics/Analytics';
import { QueuedAnalytics } from '../src/game/analytics/QueuedAnalytics';

const LIMITS = { maxQueue: 3, maxErrors: 2 };
const changed = (a: QueuedAnalytics): void => a.track('difficulty_changed', { difficulty: 'calm' });

describe('QueuedAnalytics', () =>
{
    it('копит события до загрузки сервиса и отправляет их по порядку, дальше — сразу', async () =>
    {
        const a = new QueuedAnalytics(LIMITS);
        const send = vi.fn();
        changed(a);
        a.track('challenge_accepted', { level: 5, friend_stars: 2 });
        expect(send).not.toHaveBeenCalled();
        await a.connect(() => Promise.resolve(send));
        changed(a);
        expect(send.mock.calls.map((c) => c[0])).toEqual([ 'difficulty_changed', 'challenge_accepted', 'difficulty_changed' ]);
        expect(send.mock.calls[1][1]).toEqual({ level: 5, friend_stars: 2 });
        expect(send.mock.calls[0][2]).toBeInstanceOf(Date);
    });

    it('очередь не растёт бесконечно', async () =>
    {
        const a = new QueuedAnalytics(LIMITS);
        const send = vi.fn();
        for (let i = 0; i < 10; i++) { changed(a); }
        await a.connect(() => Promise.resolve(send));
        expect(send).toHaveBeenCalledTimes(3);
    });

    it('сервис не загрузился или упал — игра продолжает работать', async () =>
    {
        const a = new QueuedAnalytics(LIMITS);
        await a.connect(() => Promise.reject(new Error('нет сети')));
        expect(() => changed(a)).not.toThrow();

        const b = new QueuedAnalytics(LIMITS);
        const send = vi.fn(() => { throw new Error('сломан'); });
        await b.connect(() => Promise.resolve(send));
        expect(() => { changed(b); changed(b); }).not.toThrow();
        expect(send).toHaveBeenCalledTimes(1);
    });

    it('одинаковая ошибка уходит один раз, разных — не больше предела', async () =>
    {
        const a = new QueuedAnalytics(LIMITS);
        const send = vi.fn();
        await a.connect(() => Promise.resolve(send));
        [ 'a', 'a', 'b', 'c' ].forEach((m) => a.error(new Error(m)));
        expect(send).toHaveBeenCalledTimes(2);
        expect(send.mock.calls[0][0]).toBe('$exception');
    });
});

describe('runSummary', () =>
{
    it('округляет и не делит на ноль ходов', () =>
    {
        expect(runSummary(61.234, 10, 0.456)).toEqual({ seconds: 61.2, moves: 10, seconds_per_move: 6.1, threat: 46 });
        expect(runSummary(3, 0, 0.5).seconds_per_move).toBeNull();
    });
});
