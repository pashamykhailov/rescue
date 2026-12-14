import type { KeyValueStorage } from './KeyValueStorage';

/** Настройки игрока: звуки, музыка, вибрация, тряска и вспышки. */
export interface Settings
{
    readonly sfx: boolean;
    readonly music: boolean;
    readonly vibration: boolean;
    /** Тряска экрана и яркие вспышки. Выкл. — спокойный режим: без тряски, вспышки — мягким оттенком. */
    readonly effects: boolean;
}

export type SettingKey = keyof Settings;

interface SettingsData extends Settings
{
    version: 1;
}

/** По умолчанию всё включено. */
export const DEFAULT_SETTINGS: Settings = { sfx: true, music: true, vibration: true, effects: true };

/**
 * Настройки хранятся так же, как прогресс (через KeyValueStorage, асинхронно).
 * Значения держатся в памяти — читать можно синхронно (values), запись уходит в хранилище.
 */
export class SettingsStore
{
    private readonly storage: KeyValueStorage;
    private readonly key: string;
    private data: Settings = { ...DEFAULT_SETTINGS };
    private readonly listeners = new Set<(s: Settings) => void>();

    constructor (storage: KeyValueStorage, key = 'minty.settings')
    {
        this.storage = storage;
        this.key = key;
    }

    get values (): Settings
    {
        return this.data;
    }

    async load (): Promise<void>
    {
        this.data = parseSettings(await this.storage.get(this.key));
        this.emit();
    }

    /** Меняет одну настройку: слушатели узнают сразу, запись в хранилище — асинхронно. */
    async set (key: SettingKey, value: boolean): Promise<void>
    {
        if (this.data[key] === value)
        {
            return;
        }

        this.data = { ...this.data, [key]: value };
        this.emit();
        const out: SettingsData = { version: 1, ...this.data };
        await this.storage.set(this.key, JSON.stringify(out));
    }

    async toggle (key: SettingKey): Promise<boolean>
    {
        const value = !this.data[key];
        await this.set(key, value);

        return value;
    }

    /** Подписка на изменения; возвращает функцию отписки. */
    onChange (fn: (s: Settings) => void): () => void
    {
        this.listeners.add(fn);

        return () => this.listeners.delete(fn);
    }

    private emit (): void
    {
        for (const fn of this.listeners)
        {
            fn(this.data);
        }
    }
}

function parseSettings (raw: string | null): Settings
{
    if (!raw)
    {
        return { ...DEFAULT_SETTINGS };
    }

    try
    {
        const parsed = JSON.parse(raw) as Partial<SettingsData>;

        if (parsed && parsed.version === 1)
        {
            const pick = (k: SettingKey): boolean => (typeof parsed[k] === 'boolean' ? parsed[k] as boolean : DEFAULT_SETTINGS[k]);

            // Новые пункты (effects) в старых сохранениях отсутствуют — берутся по умолчанию.
            return { sfx: pick('sfx'), music: pick('music'), vibration: pick('vibration'), effects: pick('effects') };
        }
    }
    catch
    {
        // Повреждённые данные — настройки по умолчанию.
    }

    return { ...DEFAULT_SETTINGS };
}
