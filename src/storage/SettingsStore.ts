import type { Difficulty } from '../core/rescueRun';
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from '../core/rescueRun';
import type { Lang } from '../config/strings';
import { LANGUAGES } from '../config/strings';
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
    difficulty: Difficulty;
    /** Подсказки, которые игрок уже видел (плитки-сюрпризы, обучение). */
    tips: readonly string[];
    /** Согласие на статистику: null — ещё не спрашивали. */
    stats: boolean | null;
    /** Язык, выбранный игроком; null — как в телефоне. */
    lang: Lang | null;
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
    private mode: Difficulty = DEFAULT_DIFFICULTY;
    private tips = new Set<string>();
    private stats: boolean | null = null;
    private lang: Lang | null = null;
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

    /** Выбранная сложность (действует с начала следующего забега). */
    get difficulty (): Difficulty
    {
        return this.mode;
    }

    async setDifficulty (mode: Difficulty): Promise<void>
    {
        this.mode = mode;
        await this.save();
    }

    /** Разрешил ли игрок статистику; null — ещё не отвечал (это не согласие). */
    get statsConsent (): boolean | null
    {
        return this.stats;
    }

    async setStatsConsent (allowed: boolean): Promise<void>
    {
        this.stats = allowed;
        await this.save();
    }

    get language (): Lang | null
    {
        return this.lang;
    }

    async setLanguage (lang: Lang): Promise<void>
    {
        this.lang = lang;
        await this.save();
    }

    /** Первая встреча? Возвращает true один раз на устройстве для каждой подсказки id. */
    takeTip (id: string): boolean
    {
        if (this.tips.has(id))
        {
            return false;
        }

        this.tips.add(id);
        void this.save();

        return true;
    }

    hasTip (id: string): boolean
    {
        return this.tips.has(id);
    }

    async load (): Promise<void>
    {
        const raw = await this.storage.get(this.key);
        this.data = parseSettings(raw);
        this.mode = parseDifficulty(raw);
        this.tips = new Set(parseTips(raw));
        const saved = parseObject(raw);
        this.stats = typeof saved.stats === 'boolean' ? saved.stats : null;
        this.lang = (Object.keys(LANGUAGES) as Lang[]).find((l) => l === saved.lang) ?? null;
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
        await this.save();
    }

    private async save (): Promise<void>
    {
        const out: SettingsData = { version: 1, ...this.data, difficulty: this.mode, tips: [ ...this.tips ], stats: this.stats, lang: this.lang };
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

function parseObject (raw: string | null): Partial<SettingsData>
{
    try
    {
        return (JSON.parse(raw ?? '{}') as Partial<SettingsData> | null) ?? {};
    }
    catch
    {
        return {};
    }
}

/** В старых сохранениях сложности нет — берётся обычная. */
function parseDifficulty (raw: string | null): Difficulty
{
    try
    {
        const mode = (JSON.parse(raw ?? '{}') as Partial<SettingsData> | null)?.difficulty;

        return DIFFICULTIES.find((d) => d === mode) ?? DEFAULT_DIFFICULTY;
    }
    catch
    {
        return DEFAULT_DIFFICULTY;
    }
}

function parseTips (raw: string | null): string[]
{
    try
    {
        const tips = (JSON.parse(raw ?? '{}') as Partial<SettingsData> | null)?.tips;

        return Array.isArray(tips) ? tips.filter((t): t is string => typeof t === 'string') : [];
    }
    catch
    {
        return [];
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
