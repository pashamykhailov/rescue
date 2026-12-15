/** Параметры угрозы из файла уровня. */
export interface ThreatParams
{
    /** Стартовый уровень угрозы, 0..1. */
    readonly startThreat: number;
    /** Рост угрозы в секунду (доля от 0..1). */
    readonly risePerSec: number;
    /** На сколько понижает угрозу одна собранная фишка целевого цвета. */
    readonly reliefPerTile: number;
}

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * Уровень угрозы — одно число 0..1.
 * Растёт со временем, падает при сборе фишек целевого цвета.
 * 1 — угроза дошла до головы мишки Лапкинса (поражение), 0 — Лапкинс спасён (победа).
 */
export class ThreatMeter
{
    private value: number;
    private readonly params: ThreatParams;

    constructor (params: ThreatParams)
    {
        this.params = params;
        this.value = clamp01(params.startThreat);
    }

    get level (): number
    {
        return this.value;
    }

    get reachedTop (): boolean
    {
        return this.value >= 1;
    }

    get cleared (): boolean
    {
        return this.value <= 0;
    }

    /** Продвигает время на dtSec секунд. */
    tick (dtSec: number): number
    {
        if (dtSec > 0)
        {
            this.value = clamp01(this.value + this.params.risePerSec * dtSec);
        }

        return this.value;
    }

    /** Разовая прибавка (протечка): не поднимает угрозу выше ceiling. */
    raise (amount: number, ceiling: number): number
    {
        this.value = Math.max(this.value, Math.min(clamp01(ceiling), this.value + Math.max(0, amount)));

        return this.value;
    }

    /** Опускает угрозу до отметки to (если она выше). */
    drop (to: number): void
    {
        this.value = Math.min(this.value, clamp01(to));
    }

    /** Учитывает собранные фишки целевого цвета. */
    relieve (targetTiles: number): number
    {
        if (targetTiles > 0)
        {
            this.value = clamp01(this.value - this.params.reliefPerTile * targetTiles);
        }

        return this.value;
    }
}
