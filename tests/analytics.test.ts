import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runSummary } from '../src/game/analytics/Analytics';
import type { Send } from '../src/game/analytics/QueuedAnalytics';
import { QueuedAnalytics } from '../src/game/analytics/QueuedAnalytics';

const LIMITS = { maxQueue: 3, maxErrors: 2, loadDelayMs: 1000 };
const changed = (a: QueuedAnalytics): void => a.track('difficulty_changed', { difficulty: 'calm' });
const make = (load?: () => Promise<Send>) =>
{
    const send = vi.fn();
    const service = { load: vi.fn(load ?? (() => Promise.resolve(send as Send))), forget: vi.fn(), playerId: () => 'id-1' };

    return { a: new QueuedAnalytics(LIMITS, service), send, service };
};
const loaded = (): Promise<unknown> => vi.advanceTimersByTimeAsync(LIMITS.loadDelayMs);

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('QueuedAnalytics: согласие', () =>
{
    it('без согласия ничего не грузит и не копит; после «да» прошлое не досылается', async () =>
    {
        const { a, send, service } = make();
        changed(a);
        a.error(new Error('до согласия'));
        await loaded();
        expect(service.load).not.toHaveBeenCalled();

        a.setAllowed(true);
        a.track('challenge_accepted', { level: 5, friend_stars: 2 });
        await loaded();
        expect(send.mock.calls.map((c) => c[0])).toEqual([ 'challenge_accepted' ]);
    });

    it('«нет» стирает номер и останавливает отправку, «да» включает снова', async () =>
    {
        const { a, send, service } = make();
        a.setAllowed(true);
        await loaded();
        expect(a.playerId()).toBe('id-1');
        a.setAllowed(false);
        expect(service.forget).toHaveBeenCalledTimes(1);
        expect(a.playerId()).toBeNull();
        changed(a);
        expect(send).not.toHaveBeenCalled();

        a.setAllowed(true);
        await loaded();
        changed(a);
        expect(send).toHaveBeenCalledTimes(1);
    });

    it('передумал до загрузки или во время неё — ничего не уходит, номер стёрт', async () =>
    {
        const before = make();
        before.a.setAllowed(true);
        changed(before.a);
        before.a.setAllowed(false);
        await loaded();
        expect(before.service.load).not.toHaveBeenCalled();

        let finish: (s: Send) => void = () => undefined;
        const during = make(() => new Promise<Send>((resolve) => { finish = resolve; }));
        during.a.setAllowed(true);
        changed(during.a);
        await loaded();
        during.a.setAllowed(false);
        finish(during.send as Send);
        await vi.advanceTimersByTimeAsync(0);
        expect(during.send).not.toHaveBeenCalled();
        expect(during.service.forget).toHaveBeenCalledTimes(2);
    });
});

describe('QueuedAnalytics', () =>
{
    it('копит события до загрузки сервиса и отправляет их по порядку, дальше — сразу', async () =>
    {
        const { a, send } = make();
        a.setAllowed(true);
        changed(a);
        a.track('challenge_accepted', { level: 5, friend_stars: 2 });
        expect(send).not.toHaveBeenCalled();
        await loaded();
        changed(a);
        expect(send.mock.calls.map((c) => c[0])).toEqual([ 'difficulty_changed', 'challenge_accepted', 'difficulty_changed' ]);
        expect(send.mock.calls[1][1]).toEqual({ level: 5, friend_stars: 2 });
        expect(send.mock.calls[0][2]).toBeInstanceOf(Date);
    });

    it('очередь не растёт бесконечно', async () =>
    {
        const { a, send } = make();
        a.setAllowed(true);
        for (let i = 0; i < 10; i++) { changed(a); }
        await loaded();
        expect(send).toHaveBeenCalledTimes(3);
    });

    it('сервис не загрузился или упал — игра продолжает работать', async () =>
    {
        const { a } = make(() => Promise.reject(new Error('нет сети')));
        a.setAllowed(true);
        await loaded();
        expect(() => changed(a)).not.toThrow();

        const broken = vi.fn(() => { throw new Error('сломан'); });
        const b = make(() => Promise.resolve(broken)).a;
        b.setAllowed(true);
        await loaded();
        expect(() => { changed(b); changed(b); }).not.toThrow();
        expect(broken).toHaveBeenCalledTimes(1);
    });

    it('одинаковая ошибка уходит один раз, разных — не больше предела', async () =>
    {
        const { a, send } = make();
        a.setAllowed(true);
        await loaded();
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
