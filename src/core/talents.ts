/**
 * Таланты (вкладка «Таланты»): шесть улучшений по 4 ступени, покупаются за звёзды.
 * «Помощник» один на все миры, поэтому long и often усиливают сразу всех шестерых.
 */
export const TALENT_IDS = [ 'long', 'often', 'paw', 'warm', 'slow', 'rain' ] as const;
export type TalentId = typeof TALENT_IDS[number];
export type TalentLevels = Readonly<Record<TalentId, number>>;

export const TALENT_MAX = 4;
/** Цена ступени 1, 2, 3, 4. */
export const TALENT_COST: readonly number[] = [ 10, 15, 25, 35 ];

/**
 * Значения по ступеням 0..4 — ровно те числа, которые видит игрок.
 * Ступень 0 — правила игры без покупок (проверяет tests/core/perks.test.ts). Менять — с прогоном бота (--talents).
 */
export const TALENT_VALUES: Readonly<Record<TalentId, readonly number[]>> = {
    /** Сколько секунд помощник держит угрозу. */
    long: [ 4, 4.5, 5, 5.5, 6 ],
    /** Через сколько секунд в среднем прилетает следующий бонус. */
    often: [ 23, 22, 21, 20, 19 ],
    /** Сколько очков нужно для полной лапки. */
    paw: [ 45, 43, 41, 39, 36 ],
    /** Заряд лапки на старте уровня, %. */
    warm: [ 0, 5, 10, 15, 20 ],
    /** На сколько медленнее растёт угроза, %. */
    slow: [ 0, 2.5, 5, 7.5, 10 ],
    /** Сколько заряда даёт собранная радужная фишка, %. */
    rain: [ 0, 5, 10, 15, 20 ]
};

export const NO_TALENTS: TalentLevels = { long: 0, often: 0, paw: 0, warm: 0, slow: 0, rain: 0 };

export function talentValue (id: TalentId, level: number): number
{
    return TALENT_VALUES[id][Math.min(TALENT_MAX, Math.max(0, level))];
}

/** Цена следующей ступени; null — талант уже самый сильный. */
export function talentCost (level: number): number | null
{
    return level < TALENT_MAX ? TALENT_COST[level] : null;
}
