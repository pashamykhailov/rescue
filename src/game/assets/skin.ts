import type { SealId, TileSkinId } from '../../core/goods';

/** Что игрок выбрал в «Магазине»: вид фишек и печать на карте. Рисовалки берут отсюда, хранит — PlayerStore. */
export interface Skin
{
    readonly tiles: TileSkinId;
    readonly seal: SealId;
}

let current: Skin = { tiles: 'jelly', seal: 'mint' };

export function skin (): Skin
{
    return current;
}

export function setSkin ({ tiles, seal }: Skin): void
{
    current = { tiles, seal };
}
