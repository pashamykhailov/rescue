// Чистая математика чёткости (без Phaser) — покрыта тестами tests/renderScale.test.ts.

export interface RenderScaleLimits
{
    readonly maxScale: number;
    readonly maxPixels: number;
    readonly step: number;
}

/**
 * Во сколько раз крупнее рисовать игру, чтобы на экране не было растяжения.
 * cssW/cssH — размер окна в CSS-пикселях, dpr — плотность экрана (window.devicePixelRatio),
 * base — логический размер игры (720×1280; режим EXPAND вписывает его целиком).
 * Результат ≥ 1 (меньше не нужно: тогда браузер сжимает картинку, это не мылит) и ≤ maxScale;
 * если холст во весь экран получился бы больше maxPixels — множитель уменьшается.
 */
export function computeRenderScale (cssW: number, cssH: number, dpr: number, base: { width: number; height: number }, limits: RenderScaleLimits): number
{
    if (!(cssW > 0) || !(cssH > 0) || !(dpr > 0))
    {
        return 1;
    }

    // Сколько настоящих пикселей экрана приходится на 1 единицу игры.
    const native = Math.min(cssW / base.width, cssH / base.height) * dpr;
    // Холст во весь экран при множителе native — это все пиксели экрана.
    const screenPixels = cssW * cssH * dpr * dpr;
    let scale = native;

    if (screenPixels > limits.maxPixels)
    {
        scale *= Math.sqrt(limits.maxPixels / screenPixels);
    }

    scale = Math.min(limits.maxScale, scale);
    scale = Math.floor(scale / limits.step + 1e-6) * limits.step;

    return Math.max(1, scale);
}

/**
 * Режим энергосбережения iPhone: система сама держит ровно 30 кадров в секунду. Телефон при этом не перегружен —
 * снижать чёткость незачем. Перегруженный телефон даёт рваные кадры. На вход — отсортированные времена кадров.
 */
export function isSteady30 (sorted: readonly number[]): boolean
{
    const even = sorted.filter((ms) => Math.abs(ms - 1000 / 30) <= 3).length;

    return even >= sorted.length * 0.9;
}

/**
 * Следит за временем кадров и говорит, когда телефон не тянет текущее качество.
 * Смотрит медиану окна (а не среднее), чтобы единичные всплески — запекание главы карты,
 * сборка мусора — не снижали качество зря.
 */
export class FrameGovernor
{
    private readonly samples: number[] = [];
    private quietUntil = 0;

    constructor (private readonly windowSize: number, private readonly slowMs: number, private readonly settleMs: number,
        /** Ровные 30 кадров — не слабый телефон, а энергосбережение (так бывает на iPhone; на Android это перегрузка). */
        private readonly steady30IsFine = false)
    {
    }

    /** Сбросить замер и не мерить settleMs (после смены сцены или снижения качества). */
    settle (now: number): void
    {
        this.samples.length = 0;
        this.quietUntil = now + this.settleMs;
    }

    /** Добавить кадр. true — окно набралось и медиана медленная: пора снизить качество. */
    push (now: number, frameMs: number): boolean
    {
        if (now < this.quietUntil || !(frameMs > 0) || frameMs > 250)
        {
            // Сильно длинный кадр — это вкладка была в фоне или отладчик, а не медленный телефон.
            return false;
        }

        this.samples.push(frameMs);

        if (this.samples.length < this.windowSize)
        {
            return false;
        }

        const sorted = [ ...this.samples ].sort((a, b) => a - b);
        const median = sorted[Math.floor(sorted.length / 2)];
        this.samples.length = 0;

        return median > this.slowMs && !(this.steady30IsFine && isSteady30(sorted));
    }
}
