import { Preferences } from '@capacitor/preferences';
import type { KeyValueStorage } from './KeyValueStorage';

/** Хранилище приложения: настройки самого телефона. Браузерное хранилище система может почистить, это — нет. */
export class PreferencesStorage implements KeyValueStorage
{
    async get (key: string): Promise<string | null>
    {
        return (await Preferences.get({ key })).value;
    }

    async set (key: string, value: string): Promise<void>
    {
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
