// Комфорт эффектов (по скилу game-feel): вспышки не чаще 3 в секунду и затухающие стоп-кадры в каскаде.
// Чистая логика без Phaser — тесты в tests/core/comfort.test.ts.

export interface FlashLimits
{
    /** Окно (мс) и сколько ярких вспышек в нём можно (WCAG 2.3.1: не больше 3 в секунду). */
    readonly windowMs: number;
    readonly maxBright: number;
    /** Вспышка ярче этого — «яркая» и считается в лимит. */
    readonly brightAlpha: number;
    /** Во что превращается лишняя яркая вспышка — в мягкий оттенок такой непрозрачности. */
    readonly softAlpha: number;
}

/**
 * Следит за яркими вспышками. Если за последнюю секунду уже было maxBright ярких,
 * следующая становится мягким оттенком (softAlpha) — событие всё равно видно, но без мигания.
 */
export class FlashLimiter
{
    private readonly bright: number[] = [];

    constructor (private readonly limits: FlashLimits)
    {
    }

    /** Какую непрозрачность реально дать вспышке, запрошенной в момент now (мс). */
    allow (now: number, alpha: number): number
    {
        const { windowMs, maxBright, brightAlpha, softAlpha } = this.limits;

        while (this.bright.length > 0 && now - this.bright[0] >= windowMs)
        {
            this.bright.shift();
        }

        if (alpha <= brightAlpha)
        {
            return alpha;
        }

        if (this.bright.length >= maxBright)
        {
            return Math.min(alpha, softAlpha);
        }

        this.bright.push(now);

        return alpha;
    }

    reset (): void
    {
        this.bright.length = 0;
    }
}

export interface HitStopLimits
{
    /** Если прошлый стоп-кадр закончился меньше chainMs назад — это та же серия ударов. */
    readonly chainMs: number;
    /** Во сколько раз короче каждый следующий стоп-кадр серии. */
    readonly decay: number;
    /** Короче этого (мс) — не замирать вовсе. */
    readonly minMs: number;
}

/**
 * Стоп-кадры в серии: первый удар замирает полностью, каждый следующий подряд — короче,
 * а потом не замирает вовсе. Иначе длинный каскад со спецфишками «подвисает» на каждом шаге.
 */
export class HitStopChain
{
    private lastEnd = -Infinity;
    private streak = 0;

    constructor (private readonly limits: HitStopLimits)
    {
    }

    /** Длительность стоп-кадра, запрошенного в момент now (мс); 0 — пропустить. Запоминает конец. */
    next (now: number, baseMs: number): number
    {
        this.streak = now - this.lastEnd < this.limits.chainMs ? this.streak + 1 : 0;
        const ms = baseMs * Math.pow(this.limits.decay, this.streak);
        const result = ms < this.limits.minMs ? 0 : Math.round(ms);
        this.lastEnd = now + result;

        return result;
    }

    reset (): void
    {
        this.lastEnd = -Infinity;
        this.streak = 0;
    }
}

/**
 * Смещение плавной тряски («травма», скил game-feel): вместо случайного скачка каждый кадр
 * (выглядит как помехи) — сумма синусов разной частоты, сила = trauma² (быстро гаснет к концу).
 * t — время в секундах, amp — наибольшее смещение по осям. Результат по модулю не больше amp.
 */
export function traumaOffset (t: number, trauma: number, ampX: number, ampY: number): { x: number; y: number }
{
    const k = Math.max(0, Math.min(1, trauma));
    const s = k * k;

    if (s === 0)
    {
        return { x: 0, y: 0 };
    }

    // Две синусоиды на ось с «нечётными» частотами — движение не повторяется и не дребезжит.
    const nx = (Math.sin(t * 41) * 0.6 + Math.sin(t * 67 + 1.3) * 0.4);
    const ny = (Math.sin(t * 53 + 0.7) * 0.6 + Math.sin(t * 79 + 2.1) * 0.4);

    return { x: ampX * s * nx, y: ampY * s * ny };
}
