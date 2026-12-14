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

        await store.markCompleted(1, 30);

        expect(store.isCompleted(1)).toBe(true);
        expect(store.isUnlocked(2, order)).toBe(true);
        expect(store.isUnlocked(3, order)).toBe(false);
        expect(store.isUnlocked(99, order)).toBe(false);
    });

    it('сохраняет прогресс в хранилище и хранит лучший результат', async () =>
    {
        const storage = new MemoryStorage();
        const a = new ProgressStore(storage);
        await a.load();
        await a.markCompleted(2, 40.7);
        await a.markCompleted(2, 12);

        const b = new ProgressStore(storage);
        await b.load();

        expect(b.isCompleted(2)).toBe(true);
        expect(b.bestTimeLeft(2)).toBe(40);
    });

    it('переживает повреждённые данные и сбрасывается', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.progress', '{not json');

        const store = new ProgressStore(storage);
        await store.load();
        expect(store.isCompleted(1)).toBe(false);

        await store.markCompleted(1, 5);
        await store.reset();
        expect(store.isCompleted(1)).toBe(false);
        expect(await storage.get('minty.progress')).toBeNull();
    });
});
