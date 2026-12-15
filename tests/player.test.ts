import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../src/storage/KeyValueStorage';
import { PlayerStore } from '../src/storage/PlayerStore';
import { ProgressStore } from '../src/storage/ProgressStore';

const make = async (earned: number, storage = new MemoryStorage()) =>
{
    const store = new PlayerStore(storage, () => earned);
    await store.load();

    return { store, storage };
};

describe('PlayerStore', () =>
{
    it('накопленные звёзды сразу можно тратить, а звёзды уровней не уменьшаются', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', JSON.stringify({ version: 1, completed: { 1: { stars: 3 }, 2: { stars: 2 }, 3: { bestTimeLeftSec: 50 }, 7: { stars: 3 } } }));
        const progress = new ProgressStore(storage);
        await progress.load();
        const total = progress.totalStars(() => 100);
        expect(total).toBe(11);

        const store = new PlayerStore(storage, () => progress.totalStars(() => 100));
        await store.load();
        expect(store.balance).toBe(11);
        expect(store.buyTalent('long')).toBe(true);
        expect(store.balance).toBe(1);
        expect(progress.totalStars(() => 100)).toBe(11);
        await progress.markCompleted(8, 3);
        expect(store.balance).toBe(4);
    });

    it('не хватает звёзд — ничего не меняется', async () =>
    {
        const { store } = await make(9);
        expect(store.buyTalent('paw')).toBe(false);
        expect(store.buyHouse('rug')).toBe(false);
        expect(store.talents.paw).toBe(0);
        expect(store.balance).toBe(9);
    });

    it('талант растёт до четвёртой ступени и дальше не покупается', async () =>
    {
        const { store } = await make(500);
        expect([ 1, 2, 3, 4, 5 ].map(() => store.buyTalent('slow'))).toEqual([ true, true, true, true, false ]);
        expect(store.talents.slow).toBe(4);
        expect(store.balance).toBe(500 - 85);
    });

    it('покупки, наряд и прибавка домика переживают перезапуск', async () =>
    {
        const { store, storage } = await make(200);
        expect(store.buyWear('hat', 'wizard')).toBe(true);
        expect(store.buyWear('hat', 'wizard')).toBe(false);
        store.wear('hat', 'wizard');
        store.wear('suit', 'sailor');
        store.wear('back', 'jetpack');
        store.buyHouse('lamp');
        store.buyGood('plush');
        store.use('plush');
        store.buyGood('rocket');
        store.use('rocket');
        store.addBonus(2);
        const { store: again } = await make(200, storage);
        expect(again.worn).toEqual({ hat: 'wizard', suit: 'sailor', back: null, hand: null });
        expect(again.house).toEqual([ 'lamp' ]);
        expect([ again.tiles, again.seal, again.toys ]).toEqual([ 'plush', 'mint', [ 'rocket' ] ]);
        expect(again.balance).toBe(200 - 40 - 15 - 30 - 25 + 2);
        again.use('rocket');
        expect(again.toys).toEqual([]);
        again.wear('hat', null);
        expect(again.worn.hat).toBeNull();
    });

    it('испорченные записи не ломают игру', async () =>
    {
        for (const raw of [ '{', '[]', '7', '{"version":2}', '{"version":1,"spent":-5,"talents":{"long":99,"paw":"x"},"worn":{"hat":"wizard"},"toys":["rocket"],"tiles":"plush","house":["tank"]}' ])
        {
            const storage = new MemoryStorage();
            await storage.set('minty.player', raw);
            const { store } = await make(10, storage);
            expect(store.balance).toBe(10);
            expect(store.talents.long).toBeLessThanOrEqual(4);
            expect(store.talents.paw).toBe(0);
            expect(store.worn.hat).toBeNull();
            expect([ store.tiles, store.toys, store.house ]).toEqual([ 'jelly', [], [] ]);
        }
    });
});
