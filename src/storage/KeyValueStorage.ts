/**
 * Минимальное асинхронное хранилище «ключ — строка».
 * Интерфейс повторяет форму Capacitor Preferences (get/set/remove — асинхронные),
 * поэтому позже достаточно написать адаптер CapacitorPreferencesStorage и подменить его в src/game/services.ts.
 */
export interface KeyValueStorage
{
    get (key: string): Promise<string | null>;
    set (key: string, value: string): Promise<void>;
    remove (key: string): Promise<void>;
}

/** Хранилище в памяти: для тестов и как запасной вариант, если localStorage недоступен. */
export class MemoryStorage implements KeyValueStorage
{
    private readonly data = new Map<string, string>();

    async get (key: string): Promise<string | null>
    {
        return this.data.get(key) ?? null;
    }

    async set (key: string, value: string): Promise<void>
    {
        this.data.set(key, value);
    }

    async remove (key: string): Promise<void>
    {
        this.data.delete(key);
    }
}

/** Адаптер к window.localStorage. Ошибки (приватный режим, переполнение) не роняют игру. */
export class LocalStorageAdapter implements KeyValueStorage
{
    private readonly ls: Storage;

    constructor (ls: Storage)
    {
        this.ls = ls;
    }

    async get (key: string): Promise<string | null>
    {
        try
        {
            return this.ls.getItem(key);
        }
        catch
        {
            return null;
        }
    }

    async set (key: string, value: string): Promise<void>
    {
        try
        {
            this.ls.setItem(key, value);
        }
        catch (err)
        {
            console.warn('Progress was not saved:', err);
        }
    }

    async remove (key: string): Promise<void>
    {
        try
        {
            this.ls.removeItem(key);
        }
        catch
        {
            // Нечего удалять — не страшно.
        }
    }
}

/** Выбирает лучшее доступное хранилище в текущем окружении. */
export function createDefaultStorage (): KeyValueStorage
{
    try
    {
        if (typeof window !== 'undefined' && window.localStorage)
        {
            const probe = '__minty_probe__';
            window.localStorage.setItem(probe, '1');
            window.localStorage.removeItem(probe);

            return new LocalStorageAdapter(window.localStorage);
        }
    }
    catch
    {
        // localStorage запрещён — работаем в памяти.
    }

    return new MemoryStorage();
}
