// Вибрация (тактильный отклик). Игра обращается только к интерфейсу Haptics,
// конкретная реализация выбирается в src/game/services.ts.

/** Виды отклика. */
export type HapticKind = 'tick' | 'select' | 'match' | 'special' | 'invalid' | 'win' | 'lose' | 'superReady' | 'superStrike';

/** Рисунок вибрации в формате navigator.vibrate: одна длительность или чередование «вибрация, пауза, …», мс. */
export type HapticPattern = number | readonly number[];

export interface Haptics
{
    /** Еле заметный тик (кнопки, тиканье таймера). */
    tick (): void;
    /** Выбор фишки или обмен. */
    select (): void;
    /** Матч; step — шаг каскада (0 — первый), сила растёт с шагом до потолка. */
    match (step: number): void;
    /** Срабатывание спецфишки. */
    special (): void;
    /** Недопустимый обмен — мягкий двойной толчок. */
    invalid (): void;
    win (): void;
    lose (): void;
    /** Шкала супер-приёма заполнилась — лёгкий двойной толчок. */
    superReady (): void;
    /** Удар молний супер-приёма — сильный раскат. */
    superStrike (): void;
}

/** Шагов каскада, после которых вибрация матча больше не усиливается. */
export const HAPTIC_MATCH_CAP = 4;

/** Рисунок вибрации для вида отклика (чистая функция, покрыта тестами). */
export function hapticPattern (kind: HapticKind, step = 0): HapticPattern
{
    switch (kind)
    {
        case 'tick':
            return 6;
        case 'select':
            return 9;
        case 'match':
            // 16 мс на первый матч, +4 мс за шаг каскада, не больше 32 мс.
            return 16 + 4 * Math.min(Math.max(0, step), HAPTIC_MATCH_CAP);
        case 'special':
            return 40;
        case 'invalid':
            return [ 12, 70, 12 ];
        case 'win':
            return [ 30, 60, 30, 60, 90 ];
        case 'lose':
            return [ 70, 120, 140 ];
        case 'superReady':
            return [ 14, 60, 22 ];
        case 'superStrike':
            return [ 30, 30, 50, 40, 90 ];
    }
}

/**
 * Минимальный промежуток (мс) от прошлой вибрации, чтобы отклик этого вида сработал.
 * Победа и поражение — всегда; спецфишки почти всегда; мелочь — реже, чтобы телефон не жужжал без конца.
 */
export const HAPTIC_MIN_GAP: Readonly<Record<HapticKind, number>> = {
    tick: 150,
    select: 60,
    match: 90,
    special: 40,
    invalid: 60,
    win: 0,
    lose: 0,
    superReady: 0,
    superStrike: 0
};

/** Ограничитель частоты вибраций (часы передаются снаружи — удобно для тестов). */
export class HapticRateLimiter
{
    private last = -Infinity;
    private readonly now: () => number;
    private readonly gaps: Readonly<Record<HapticKind, number>>;

    constructor (now: () => number, gaps: Readonly<Record<HapticKind, number>> = HAPTIC_MIN_GAP)
    {
        this.now = now;
        this.gaps = gaps;
    }

    /** Можно ли вибрировать сейчас; если да — запоминает момент. */
    allow (kind: HapticKind): boolean
    {
        const t = this.now();

        if (t - this.last < this.gaps[kind])
        {
            return false;
        }

        this.last = t;

        return true;
    }
}

/** Ничего не делает: нет вибромотора/API или вибрация не нужна. */
export class NoopHaptics implements Haptics
{
    tick (): void
    {
        // нет вибрации
    }

    select (): void
    {
        // нет вибрации
    }

    match (_step: number): void
    {
        // нет вибрации
    }

    special (): void
    {
        // нет вибрации
    }

    invalid (): void
    {
        // нет вибрации
    }

    win (): void
    {
        // нет вибрации
    }

    lose (): void
    {
        // нет вибрации
    }

    superReady (): void
    {
        // нет вибрации
    }

    superStrike (): void
    {
        // нет вибрации
    }
}

/**
 * Основа реализаций: рисунок → ограничитель частоты → выключатель из настроек → драйвер.
 * Драйвер получает готовый рисунок (веб — navigator.vibrate; позже — Capacitor Haptics).
 */
export class PatternHaptics implements Haptics
{
    private readonly limiter: HapticRateLimiter;
    private readonly driver: (pattern: HapticPattern, kind: HapticKind) => void;
    private readonly isEnabled: () => boolean;

    constructor (driver: (pattern: HapticPattern, kind: HapticKind) => void, isEnabled: () => boolean, now: () => number)
    {
        this.driver = driver;
        this.isEnabled = isEnabled;
        this.limiter = new HapticRateLimiter(now);
    }

    tick (): void
    {
        this.fire('tick');
    }

    select (): void
    {
        this.fire('select');
    }

    match (step: number): void
    {
        this.fire('match', step);
    }

    special (): void
    {
        this.fire('special');
    }

    invalid (): void
    {
        this.fire('invalid');
    }

    win (): void
    {
        this.fire('win');
    }

    lose (): void
    {
        this.fire('lose');
    }

    superReady (): void
    {
        this.fire('superReady');
    }

    superStrike (): void
    {
        this.fire('superStrike');
    }

    private fire (kind: HapticKind, step = 0): void
    {
        if (!this.isEnabled() || !this.limiter.allow(kind))
        {
            return;
        }

        try
        {
            this.driver(hapticPattern(kind, step), kind);
        }
        catch
        {
            // Вибрация — украшение: ошибка платформы не должна ронять игру.
        }
    }
}
