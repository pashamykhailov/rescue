import type { Analytics, AnalyticsEvents } from './Analytics';

/** Отправка одного события в сервис; at — когда оно случилось на самом деле. */
export type Send = (event: string, props: Readonly<Record<string, unknown>>, at: Date) => void;

export interface StatsService
{
    /** Загрузить библиотеку сервиса и завести номер игрока. */
    load (): Promise<Send>;
    /** Остановить отправку и стереть номер игрока с устройства (библиотека могла и не загружаться). */
    forget (): void;
    playerId (): string | null;
}

export interface QueueLimits
{
    readonly maxQueue: number;
    readonly maxErrors: number;
    /** Пауза перед загрузкой библиотеки, мс. */
    readonly loadDelayMs: number;
}

/**
 * Статистика только с согласия игрока. До «да» события не копятся вовсе: задним числом ничего не уйдёт.
 * После «да» копит события, пока грузится библиотека сервиса, потом отправляет сразу.
 * Статистика не должна ломать игру: не загрузилась (нет сети, блокировщик) или упала — молча выключается.
 */
export class QueuedAnalytics implements Analytics
{
    private allowed = false;
    private queue: Parameters<Send>[] = [];
    private send: Send | null = null;
    private off = false;
    private readonly errors = new Set<string>();
    private timer: ReturnType<typeof setTimeout> | undefined;
    /** Номер последнего решения: загрузка, начатая до «передумал», не должна ничего включить. */
    private decision = 0;

    constructor (private readonly limits: QueueLimits, private readonly service: StatsService) {}

    setAllowed (allowed: boolean): void
    {
        if (allowed && this.allowed)
        {
            return;
        }

        this.decision++;
        clearTimeout(this.timer);
        this.allowed = allowed;
        this.queue = [];
        this.send = null;
        this.off = false;
        this.errors.clear();

        if (allowed)
        {
            this.timer = setTimeout(() => void this.connect(), this.limits.loadDelayMs);
        }
        else
        {
            this.safely(() => this.service.forget());
        }
    }

    playerId (): string | null
    {
        return this.allowed && this.send ? this.service.playerId() : null;
    }

    track<K extends keyof AnalyticsEvents> (event: K, props: AnalyticsEvents[K]): void
    {
        this.push(event, { ...props });
    }

    error (error: unknown): void
    {
        if (!this.allowed)
        {
            return;
        }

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

    private async connect (): Promise<void>
    {
        const decision = this.decision;
        let send: Send | null = null;

        try
        {
            send = await this.service.load();
        }
        catch
        {
            // Нет сети или блокировщик: до перезапуска без статистики.
        }

        if (decision !== this.decision)
        {
            // Передумал, пока грузилось: номер уже мог появиться — стираем.
            if (!this.allowed)
            {
                this.safely(() => this.service.forget());
            }

            return;
        }

        this.send = send;
        this.off = send === null;
        this.queue.forEach((e) => this.safely(() => this.send?.(...e)));
        this.queue = [];
    }

    private push (...[ event, props ]: [string, Readonly<Record<string, unknown>>]): void
    {
        if (!this.allowed || this.off)
        {
            return;
        }

        const at = new Date();

        if (this.send)
        {
            this.safely(() => this.send?.(event, props, at));
        }
        else if (this.queue.length < this.limits.maxQueue)
        {
            this.queue.push([ event, props, at ]);
        }
    }

    private safely (action: () => void): void
    {
        if (this.off)
        {
            return;
        }

        try
        {
            action();
        }
        catch
        {
            this.off = true;
        }
    }
}
