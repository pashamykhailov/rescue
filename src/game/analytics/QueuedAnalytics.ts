import type { Analytics, AnalyticsEvents } from './Analytics';

/** Отправка одного события в сервис; at — когда оно случилось на самом деле. */
export type Send = (event: string, props: Readonly<Record<string, unknown>>, at: Date) => void;

/**
 * Копит события, пока грузится библиотека сервиса, потом отправляет сразу.
 * Статистика не должна ломать игру: не загрузилась (нет сети, блокировщик) или упала — молча выключается.
 */
export class QueuedAnalytics implements Analytics
{
    private queue: Parameters<Send>[] = [];
    private send: Send | null = null;
    private off = false;
    private readonly errors = new Set<string>();

    constructor (private readonly limits: { readonly maxQueue: number; readonly maxErrors: number }) {}

    async connect (load: () => Promise<Send>): Promise<void>
    {
        try
        {
            this.send = await load();
            this.queue.forEach((e) => this.send?.(...e));
        }
        catch
        {
            this.off = true;
        }

        this.queue = [];
    }

    track<K extends keyof AnalyticsEvents> (event: K, props: AnalyticsEvents[K]): void
    {
        this.push(event, { ...props });
    }

    error (error: unknown): void
    {
        const e = error instanceof Error ? error : new Error(String(error));
        const id = `${e.name}: ${e.message}`;

        // Ошибка в кадре повторяется 60 раз в секунду — каждую отправляем один раз.
        if (this.errors.has(id) || this.errors.size >= this.limits.maxErrors)
        {
            return;
        }

        this.errors.add(id);
        this.push('$exception', {
            $exception_level: 'error',
            $exception_list: [ { type: e.name, value: e.message, mechanism: { type: 'generic', handled: false } } ],
            stack: e.stack
        });
    }

    private push (...[ event, props ]: [string, Readonly<Record<string, unknown>>]): void
    {
        if (this.off)
        {
            return;
        }

        const at = new Date();

        if (!this.send)
        {
            if (this.queue.length < this.limits.maxQueue)
            {
                this.queue.push([ event, props, at ]);
            }

            return;
        }

        try
        {
            this.send(event, props, at);
        }
        catch
        {
            this.off = true;
        }
    }
}
