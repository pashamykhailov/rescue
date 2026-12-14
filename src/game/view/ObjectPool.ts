/**
 * Простой пул объектов: объекты создаются заранее и переиспользуются,
 * чтобы не создавать и не уничтожать спрайты на каждом ходу.
 */
export class ObjectPool<T>
{
    private readonly free: T[] = [];
    private readonly factory: () => T;
    private readonly onRelease: (item: T) => void;
    private created = 0;

    constructor (factory: () => T, onRelease: (item: T) => void, prewarm = 0)
    {
        this.factory = factory;
        this.onRelease = onRelease;

        for (let i = 0; i < prewarm; i++)
        {
            const item = this.factory();
            this.created++;
            this.onRelease(item);
            this.free.push(item);
        }
    }

    acquire (): T
    {
        const item = this.free.pop();

        if (item !== undefined)
        {
            return item;
        }

        // Пул исчерпан: создаём новый объект, он тоже вернётся в пул.
        this.created++;

        return this.factory();
    }

    release (item: T): void
    {
        this.onRelease(item);
        this.free.push(item);
    }

    get totalCreated (): number
    {
        return this.created;
    }

    get freeCount (): number
    {
        return this.free.length;
    }
}
