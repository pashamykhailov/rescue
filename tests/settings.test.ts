import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../src/storage/KeyValueStorage';
import { DEFAULT_SETTINGS, SettingsStore } from '../src/storage/SettingsStore';

describe('SettingsStore', () =>
{
    it('по умолчанию всё включено', async () =>
    {
        const store = new SettingsStore(new MemoryStorage());
        await store.load();
        expect(store.values).toEqual(DEFAULT_SETTINGS);
        expect(store.values).toEqual({ sfx: true, music: true, vibration: true, effects: true });
    });

    it('сохраняет изменения с версией и читает их заново', async () =>
    {
        const storage = new MemoryStorage();
        const a = new SettingsStore(storage);
        await a.load();
        await a.set('music', false);
        expect(await a.toggle('vibration')).toBe(false);

        const raw = JSON.parse((await storage.get('minty.settings')) ?? '{}');
        expect(raw.version).toBe(1);

        const b = new SettingsStore(storage);
        await b.load();
        expect(b.values).toEqual({ sfx: true, music: false, vibration: false, effects: true });
    });

    it('сложность: обычная по умолчанию и в старых сохранениях, выбор запоминается вместе с остальным', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.settings', JSON.stringify({ version: 1, sfx: false }));
        const a = new SettingsStore(storage);
        await a.load();
        expect(a.difficulty).toBe('normal');
        await a.setDifficulty('brave');
        await a.set('music', false);

        const b = new SettingsStore(storage);
        await b.load();
        expect(b.difficulty).toBe('brave');
        expect(b.values.sfx).toBe(false);

        await storage.set('minty.settings', JSON.stringify({ version: 1, difficulty: 'nightmare' }));
        await b.load();
        expect(b.difficulty).toBe('normal');
    });

    it('подсказка показывается один раз на устройстве', async () =>
    {
        const storage = new MemoryStorage();
        const a = new SettingsStore(storage);
        await a.load();
        expect(a.takeTip('leak')).toBe(true);
        expect(a.takeTip('leak')).toBe(false);

        const b = new SettingsStore(storage);
        await b.load();
        expect(b.takeTip('leak')).toBe(false);
        expect(b.takeTip('bully')).toBe(true);
    });

    it('согласие на статистику: в старых сохранениях его нет, ответ и язык запоминаются', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.settings', JSON.stringify({ version: 1, sfx: false, stats: 'yes', lang: 'xx' }));
        const a = new SettingsStore(storage);
        await a.load();
        expect(a.statsConsent).toBeNull();
        expect(a.language).toBeNull();
        await a.setStatsConsent(false);
        await a.setLanguage('uk');

        const b = new SettingsStore(storage);
        await b.load();
        expect(b.statsConsent).toBe(false);
        expect(b.language).toBe('uk');
        expect(b.values.sfx).toBe(false);
    });

    it('сообщает подписчикам сразу; отписка работает', async () =>
    {
        const store = new SettingsStore(new MemoryStorage());
        const seen: boolean[] = [];
        const off = store.onChange((s) => seen.push(s.sfx));
        await store.set('sfx', false);
        await store.set('sfx', false); // без изменений — без события
        off();
        await store.set('sfx', true);
        expect(seen).toEqual([ false ]);
    });

    it('повреждённые или чужие данные — настройки по умолчанию', async () =>
    {
        const storage = new MemoryStorage();
        await storage.set('minty.settings', '{oops');
        const a = new SettingsStore(storage);
        await a.load();
        expect(a.values).toEqual(DEFAULT_SETTINGS);

        await storage.set('minty.settings', JSON.stringify({ version: 1, sfx: 'yes', music: false }));
        await a.load();
        expect(a.values).toEqual({ sfx: true, music: false, vibration: true, effects: true });

        await storage.set('minty.settings', JSON.stringify({ version: 7, sfx: false }));
        await a.load();
        expect(a.values).toEqual(DEFAULT_SETTINGS);
    });
});
