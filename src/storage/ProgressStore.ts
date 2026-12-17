import { legacyStarsFor } from '../core/chapters';
import type { Stars } from '../core/rescueRun';
import type { KeyValueStorage } from './KeyValueStorage';

interface LevelRecord
{
    /** Лучшие звёзды за уровень. */
    stars?: Stars;
    /** Только в старых сохранениях (когда был таймер): остаток секунд, из него считаются старые звёзды. */
    bestTimeLeftSec?: number;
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
 * Старые сохранения (с остатком времени вместо звёзд) читаются, заработанные звёзды не пропадают.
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
     * Обычно это highestUnlocked(); если уровни проходились вразнобой (старые сохранения, когда все уровни были открыты), — первая «дырка».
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

    /** Звёзды уровня 0..3 (0 — не пройден) по лучшему результату. timeLimitSec нужен только старым записям. */
    starsOf (levelId: number, timeLimitSec: number): 0 | Stars
    {
        const record = this.data.completed[String(levelId)];

        if (!record)
        {
            return 0;
        }

        const old = legacyStarsFor(record.bestTimeLeftSec ?? null, timeLimitSec);

        return Math.max(1, record.stars ?? 0, old) as Stars;
    }

    /** Сумма лучших звёзд по всем пройденным уровням. timeLimitOf нужен только старым записям (когда был таймер). */
    totalStars (timeLimitOf: (levelId: number) => number): number
    {
        return this.sortedIds.reduce((sum, id) =>
        {
            const old = this.data.completed[String(id)]?.bestTimeLeftSec !== undefined;

            return sum + this.starsOf(id, old ? timeLimitOf(id) : 1);
        }, 0);
    }

    async markCompleted (levelId: number, stars: Stars): Promise<void>
    {
        const key = String(levelId);
        const prev = this.data.completed[key];

        this.data.completed[key] = { ...prev, stars: Math.max(prev?.stars ?? 0, stars) as Stars };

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

/** Уровень пройден — это главное; испорченное число звёзд не берём, иначе в кошельке будет «NaN». */
function cleanRecord (r: LevelRecord | null): LevelRecord
{
    const stars = ([ 1, 2, 3 ] as const).find((n) => n === r?.stars);
    const left = r?.bestTimeLeftSec;

    return { ...(stars ? { stars } : {}), ...(typeof left === 'number' && Number.isFinite(left) ? { bestTimeLeftSec: left } : {}) };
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
            return { version: 1, completed: Object.fromEntries(Object.entries(parsed.completed).map(([ id, r ]) => [ id, cleanRecord(r) ])) };
        }
    }
    catch
    {
        // Повреждённые данные — начинаем с нуля.
    }

    return emptyData();
}
