import { Preferences } from '@capacitor/preferences';
import type { KeyValueStorage } from './KeyValueStorage';

/** Сколько ждём ответа телефона: дольше — играем без сохранений, а не висим на загрузке. */
const READ_TIMEOUT_MS = 3000;

/** Хранилище приложения: настройки самого телефона. Браузерное хранилище система может почистить, это — нет. */
export class PreferencesStorage implements KeyValueStorage
{
    /** Ключи, которые не удалось прочитать: записывать нельзя — затрём прогресс, который там, возможно, есть. */
    private readonly unread = new Set<string>();

    async get (key: string): Promise<string | null>
    {
        let timer: ReturnType<typeof setTimeout> | undefined;

        try
        {
            const late = new Promise<never>((_, reject) =>
            {
                timer = setTimeout(() => reject(new Error('storage timeout')), READ_TIMEOUT_MS);
            });
            const { value } = await Promise.race([ Preferences.get({ key }), late ]);
            this.unread.delete(key);

            return value;
        }
        catch (err)
        {
            console.warn('Progress was not read:', err);
            this.unread.add(key);

            return null;
        }
        finally
        {
            clearTimeout(timer);
        }
    }

    async set (key: string, value: string): Promise<void>
    {
        if (this.unread.has(key))
        {
            return;
        }

        try
        {
            await Preferences.set({ key, value });
        }
        catch (err)
        {
            console.warn('Progress was not saved:', err);
        }
    }

    async remove (key: string): Promise<void>
    {
        await Preferences.remove({ key });
    }
}
