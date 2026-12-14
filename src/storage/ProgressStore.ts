import type { KeyValueStorage } from './KeyValueStorage';

interface LevelRecord
{
    /** Лучший результат: сколько секунд оставалось на таймере при победе. */
    bestTimeLeftSec: number;
}

interface ProgressData
{
    version: 1;
    completed: Record<string, LevelRecord>;
}

const emptyData = (): ProgressData => ({ version: 1, completed: {} });

/**
 * Прогресс игрока: какие уровни пройдены и с каким лучшим результатом.
 * Данные держатся в памяти и сохраняются в хранилище после каждого изменения.
 */
export class ProgressStore
{
    private readonly storage: KeyValueStorage;
    private readonly key: string;
    private data: ProgressData = emptyData();

    constructor (storage: KeyValueStorage, key = 'minty.progress')
    {
        this.storage = storage;
        this.key = key;
    }

    async load (): Promise<void>
    {
        const raw = await this.storage.get(this.key);
        this.data = parseProgress(raw);
    }

    isCompleted (levelId: number): boolean
    {
        return this.data.completed[String(levelId)] !== undefined;
    }

    bestTimeLeft (levelId: number): number | null
    {
        return this.data.completed[String(levelId)]?.bestTimeLeftSec ?? null;
    }

    /** Уровень открыт, если он первый в списке или предыдущий пройден. */
    isUnlocked (levelId: number, orderedIds: readonly number[]): boolean
    {
        const index = orderedIds.indexOf(levelId);

        if (index <= 0)
        {
            return index === 0;
        }

        return this.isCompleted(orderedIds[index - 1]);
    }

    async markCompleted (levelId: number, timeLeftSec: number): Promise<void>
    {
        const key = String(levelId);
        const prev = this.data.completed[key];
        const best = Math.max(prev?.bestTimeLeftSec ?? 0, Math.max(0, Math.floor(timeLeftSec)));

        this.data.completed[key] = { bestTimeLeftSec: best };
        await this.storage.set(this.key, JSON.stringify(this.data));
    }

    async reset (): Promise<void>
    {
        this.data = emptyData();
        await this.storage.remove(this.key);
    }
}

function parseProgress (raw: string | null): ProgressData
{
    if (!raw)
    {
        return emptyData();
    }

    try
    {
        const parsed = JSON.parse(raw) as Partial<ProgressData>;

        if (parsed && parsed.version === 1 && typeof parsed.completed === 'object' && parsed.completed !== null)
        {
            return { version: 1, completed: parsed.completed };
        }
    }
    catch
    {
        // Повреждённые данные — начинаем с нуля.
    }

    return emptyData();
}
