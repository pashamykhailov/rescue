import type { HeroOutfit } from './level';

/** Одежда мишки: четыре места, в каждом 4 вещи. Вещь взята из готового образа outfit, бонус — число value. */
export const WEAR_SLOTS = [ 'hat', 'suit', 'back', 'hand' ] as const;
export type WearSlot = typeof WEAR_SLOTS[number];

export interface WearItem
{
    readonly id: string;
    readonly outfit: HeroOutfit;
    /**
     * hat — на сколько пунктов (%) ниже стартовая угроза; suit — на сколько % сильнее фишки цели;
     * back — на сколько % слабее протечка; hand — на сколько секунд раньше угроза начинает ждать раздумий.
     */
    readonly value: number;
    /** Цена в звёздах; 0 — есть у всех с самого начала. */
    readonly price: number;
}

const item = (id: string, outfit: HeroOutfit, value: number, price: number): WearItem => ({ id, outfit, value, price });

export const WEAR: Readonly<Record<WearSlot, readonly WearItem[]>> = {
    hat: [ item('tricorn', 'pirate', 2, 0), item('cowboy', 'cowboy', 3, 15), item('helmet', 'firefighter', 4, 25), item('wizard', 'wizard', 5, 40) ],
    suit: [ item('sailor', 'pirate', 3, 0), item('tuxedo', 'agent', 5, 20), item('ski', 'skier', 7, 30), item('hero', 'superhero', 10, 45) ],
    back: [ item('cape', 'superhero', 20, 0), item('board', 'sandboarder', 30, 15), item('tanks', 'diver', 40, 25), item('jetpack', 'astronaut', 50, 35) ],
    hand: [ item('compass', 'scout', 0.3, 0), item('net', 'bugcatcher', 0.5, 15), item('rod', 'fisher', 0.7, 25), item('stick', 'hockey', 1, 35) ]
};

/** Что надето: id вещи или null. Всё null — мишка носит образ уровня. */
export type Worn = Readonly<Record<WearSlot, string | null>>;

export const NOTHING_WORN: Worn = { hat: null, suit: null, back: null, hand: null };

export function wearItem (slot: WearSlot, id: string | null): WearItem | null
{
    return WEAR[slot].find((w) => w.id === id) ?? null;
}

export function isDressed (worn: Worn): boolean
{
    return WEAR_SLOTS.some((s) => wearItem(s, worn[s]) !== null);
}
