import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../src/storage/KeyValueStorage';
import { ProgressStore } from '../src/storage/ProgressStore';

describe('ProgressStore', () =>
{
    const order = [ 1, 2, 3 ];

    it('первый уровень открыт, остальные открываются по порядку', async () =>
    {
        const store = new ProgressStore(new MemoryStorage());
        await store.load();

        expect(store.isUnlocked(1, order)).toBe(true);
        expect(store.isUnlocked(2, order)).toBe(false);

        await store.markCompleted(1, 2);

        expect(store.isCompleted(1)).toBe(true);
        expect(store.isUnlocked(2, order)).toBe(true);
        expect(store.isUnlocked(3, order)).toBe(false);
        expect(store.isUnlocked(99, order)).toBe(false);
    });

    it('бесконечные уровни: открытие без списка номеров, большие номера', async () =>
    {
        const store = new ProgressStore(new MemoryStorage());
        await store.load();

        expect(store.isUnlocked(1)).toBe(true);
        expect(store.isUnlocked(0)).toBe(false);
        expect(store.currentLevel()).toBe(1);
        expect(store.highestUnlocked()).toBe(1);

        for (let id = 1; id <= 250; id++)
        {
            await store.markCompleted(id, 2);
        }

        expect(store.isUnlocked(251)).toBe(true);
        expect(store.isUnlocked(252)).toBe(false);
        expect(store.isUnlocked(100000)).toBe(false);
        expect(store.currentLevel()).toBe(251);
        expect(store.highestUnlocked()).toBe(251);
        expect(store.maxCompleted()).toBe(250);
        expect(store.completedCount()).toBe(250);
    });

    it('текущий уровень — первая «дырка», если проходили вразнобой', async () =>
    {
        const store = new ProgressStore(new MemoryStorage());
        await store.load();
        await store.markCompleted(1, 2);
        await store.markCompleted(2, 2);
        await store.markCompleted(40, 2);

        expect(store.currentLevel()).toBe(3);
        expect(store.highestUnlocked()).toBe(41);
        expect(store.isUnlocked(40)).toBe(true);
        expect(store.isUnlocked(41)).toBe(true);
        expect(store.isUnlocked(39)).toBe(false);

        await store.reset();
        expect(store.currentLevel()).toBe(1);
        expect(store.completedCount()).toBe(0);
    });

    it('читает старые сохранения (формат version 1)', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', JSON.stringify({
            version: 1,
            completed: { 1: { bestTimeLeftSec: 50 }, 2: { bestTimeLeftSec: 20 }, 3: { bestTimeLeftSec: 3 } }
        }));

        const store = new ProgressStore(storage);
        await store.load();

        expect(store.currentLevel()).toBe(4);
        expect(store.isUnlocked(4)).toBe(true);
        expect(store.starsOf(1, 100)).toBe(3);
        expect(store.starsOf(2, 100)).toBe(2);
        expect(store.starsOf(3, 100)).toBe(1);
        expect(store.starsOf(4, 100)).toBe(0);
    });

    it('сохраняет прогресс в хранилище и хранит лучший результат', async () =>
    {
        const storage = new MemoryStorage();
        const a = new ProgressStore(storage);
        await a.load();
        await a.markCompleted(2, 3);
        await a.markCompleted(2, 1);

        const b = new ProgressStore(storage);
        await b.load();

        expect(b.isCompleted(2)).toBe(true);
        expect(b.starsOf(2, 100)).toBe(3);
    });

    it('новый забег не отнимает звёзды, заработанные при таймере', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', JSON.stringify({ version: 1, completed: { 1: { bestTimeLeftSec: 50 }, 2: { bestTimeLeftSec: 3 } } }));
        const store = new ProgressStore(storage);
        await store.load();
        await store.markCompleted(1, 1);
        await store.markCompleted(2, 2);

        const again = new ProgressStore(storage);
        await again.load();
        expect(again.starsOf(1, 100)).toBe(3);
        expect(again.starsOf(2, 100)).toBe(2);
    });

    it('переживает повреждённые данные и сбрасывается', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', '{not json');

        const store = new ProgressStore(storage);
        await store.load();
        expect(store.isCompleted(1)).toBe(false);

        await store.markCompleted(1, 2);
        await store.reset();
        expect(store.isCompleted(1)).toBe(false);
        expect(await storage.get('minty.progress')).toBeNull();
    });
});

describe('испорченные звёзды', () =>
{
    it('уровень остаётся пройденным, в кошелёк не попадает NaN', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', JSON.stringify({ version: 1, completed: { 1: { stars: 'x' }, 2: null, 3: { stars: 2 } } }));
        const p = new ProgressStore(storage);
        await p.load();
        expect(p.currentLevel()).toBe(4);
        expect(Number.isFinite(p.totalStars(() => 60))).toBe(true);
        expect(p.starsOf(3, 60)).toBe(2);
    });
});
