import { starsFor } from '../core/chapters';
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
 * Уровни бесконечные: уровень n открыт, если n = 1 или пройден уровень n − 1 (список всех уровней не нужен).
 * Формат сохранения прежний (version 1) — старые сохранения читаются без изменений.
 */
export class ProgressStore
{
    private readonly storage: KeyValueStorage;
    private readonly key: string;
    private data: ProgressData = emptyData();
    /** Номера пройденных уровней по возрастанию (кэш для currentLevel/highestUnlocked). */
    private sortedIds: number[] = [];

    constructor (storage: KeyValueStorage, key = 'minty.progress')
    {
        this.storage = storage;
        this.key = key;
    }

    async load (): Promise<void>
    {
        const raw = await this.storage.get(this.key);
        this.data = parseProgress(raw);
        this.rebuildIndex();
    }

    isCompleted (levelId: number): boolean
    {
        return this.data.completed[String(levelId)] !== undefined;
    }

    bestTimeLeft (levelId: number): number | null
    {
        return this.data.completed[String(levelId)]?.bestTimeLeftSec ?? null;
    }

    /**
     * Уровень открыт, если это уровень 1, он уже пройден или пройден предыдущий.
     * Второй аргумент (старый список номеров) больше не нужен и игнорируется — оставлен для совместимости вызовов.
     */
    isUnlocked (levelId: number, _orderedIds?: readonly number[]): boolean
    {
        if (!Number.isInteger(levelId) || levelId < 1)
        {
            return false;
        }

        return levelId === 1 || this.isCompleted(levelId) || this.isCompleted(levelId - 1);
    }

    /** Сколько уровней пройдено. */
    completedCount (): number
    {
        return this.sortedIds.length;
    }

    /** Самый большой номер пройденного уровня (0 — ничего не пройдено). */
    maxCompleted (): number
    {
        return this.sortedIds.length > 0 ? this.sortedIds[this.sortedIds.length - 1] : 0;
    }

    /** Самый дальний открытый уровень: следующий за самым дальним пройденным. */
    highestUnlocked (): number
    {
        return this.maxCompleted() + 1;
    }

    /**
     * «Текущий» уровень — самый маленький открытый, но ещё не пройденный.
     * Обычно это highestUnlocked(); если уровни проходились вразнобой (например, с UNLOCK_ALL_LEVELS), — первая «дырка».
     * Перебираются только пройденные уровни, без бесконечного поиска.
     */
    currentLevel (): number
    {
        if (!this.isCompleted(1))
        {
            return 1;
        }

        for (const id of this.sortedIds)
        {
            if (!this.isCompleted(id + 1))
            {
                return id + 1;
            }
        }

        return this.highestUnlocked();
    }

    /** Звёзды уровня 0..3 (0 — не пройден) по лучшему результату. */
    starsOf (levelId: number, timeLimitSec: number): 0 | 1 | 2 | 3
    {
        return starsFor(this.bestTimeLeft(levelId), timeLimitSec);
    }

    async markCompleted (levelId: number, timeLeftSec: number): Promise<void>
    {
        const key = String(levelId);
        const prev = this.data.completed[key];
        const best = Math.max(prev?.bestTimeLeftSec ?? 0, Math.max(0, Math.floor(timeLeftSec)));

        this.data.completed[key] = { bestTimeLeftSec: best };

        if (!prev)
        {
            this.rebuildIndex();
        }

        await this.storage.set(this.key, JSON.stringify(this.data));
    }

    async reset (): Promise<void>
    {
        this.data = emptyData();
        this.sortedIds = [];
        await this.storage.remove(this.key);
    }

    private rebuildIndex (): void
    {
        this.sortedIds = Object.keys(this.data.completed)
            .map(Number)
            .filter((id) => Number.isInteger(id) && id >= 1)
            .sort((a, b) => a - b);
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
