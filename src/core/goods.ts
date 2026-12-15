// Покупки, которые не делают уровни легче: домик (даёт звёзды) и магазин (только красота).

/** Вещи домика: стоят на своих местах, чем их больше — тем уютнее. */
export const HOUSE_ITEMS = [
    { id: 'rug', price: 10 },
    { id: 'lights', price: 10 },
    { id: 'shelf', price: 15 },
    { id: 'lamp', price: 15 },
    { id: 'palm', price: 20 },
    { id: 'armchair', price: 25 }
] as const;
export type HouseItemId = typeof HOUSE_ITEMS[number]['id'];

/** Сколько вещей нужно для прибавки +1 и +2 звезды за новый пройденный уровень. */
export const COSY_STEPS: readonly number[] = [ 3, 6 ];

export function cosyBonus (items: number): number
{
    return COSY_STEPS.filter((n) => items >= n).length;
}

/** Печать на пройденных уровнях карты. */
export const SEALS = [ 'mint', 'blueberry', 'raspberry' ] as const;
export type SealId = typeof SEALS[number];
/** Вид фишек на поле. */
export const TILE_SKINS = [ 'jelly', 'marmalade', 'plush' ] as const;
export type TileSkinId = typeof TILE_SKINS[number];
/** Игрушки, которые стоят в каждой главе карты. */
export const MAP_TOYS = [ 'snowman', 'rocket', 'lighthouse' ] as const;
export type MapToyId = typeof MAP_TOYS[number];

export const SHOP_PRICE: Readonly<Record<SealId | TileSkinId | MapToyId, number>> = {
    mint: 0, blueberry: 15, raspberry: 15,
    jelly: 0, marmalade: 30, plush: 30,
    snowman: 20, rocket: 25, lighthouse: 40
};
