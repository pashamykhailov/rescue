import type { HouseItemId, MapToyId, SealId, TileSkinId } from '../core/goods';
import { HOUSE_ITEMS, MAP_TOYS, SEALS, SHOP_PRICE, TILE_SKINS } from '../core/goods';
import type { TalentId, TalentLevels } from '../core/talents';
import { NO_TALENTS, TALENT_IDS, TALENT_MAX, talentCost } from '../core/talents';
import type { WearSlot, Worn } from '../core/wear';
import { NOTHING_WORN, WEAR, WEAR_SLOTS, wearItem } from '../core/wear';
import type { KeyValueStorage } from './KeyValueStorage';

interface PlayerData
{
    version: 1;
    /** Сколько звёзд потрачено за всё время и сколько добавил домик. */
    spent: number;
    bonus: number;
    talents: TalentLevels;
    /** Купленная одежда (id вещей) и что надето. */
    wear: string[];
    worn: Worn;
    house: HouseItemId[];
    /** Купленное в магазине. */
    goods: string[];
    seal: SealId;
    tiles: TileSkinId;
    /** Игрушки, которые сейчас стоят на карте. */
    toys: MapToyId[];
}

const emptyData = (): PlayerData => ({
    version: 1, spent: 0, bonus: 0, talents: { ...NO_TALENTS }, wear: [], worn: { ...NOTHING_WORN }, house: [], goods: [], seal: 'mint', tiles: 'jelly', toys: []
});

type ShopId = SealId | TileSkinId | MapToyId;

/**
 * Кошелёк и всё, что за него куплено: таланты, одежда, домик, магазин.
 * Звёзды за уровни хранит ProgressStore и никогда не уменьшает: здесь записано только потраченное,
 * остаток = заработано + прибавка домика − потрачено. Трата и покупка пишутся одной записью — не разойдутся.
 */
export class PlayerStore
{
    private data = emptyData();

    /** earned — сколько звёзд заработано на уровнях (сумма лучших результатов). */
    constructor (private readonly storage: KeyValueStorage, private readonly earned: () => number, private readonly key = 'minty.player') {}

    async load (): Promise<void>
    {
        this.data = parsePlayer(await this.storage.get(this.key));
    }

    /** Сколько звёзд можно потратить. */
    get balance (): number
    {
        return Math.max(0, this.earned() + this.data.bonus - this.data.spent);
    }

    /** Домик добавил звёзды за пройденный уровень. */
    addBonus (stars: number): void
    {
        if (stars > 0)
        {
            this.data.bonus += stars;
            this.save();
        }
    }

    // ---------- таланты ----------

    get talents (): TalentLevels
    {
        return this.data.talents;
    }

    buyTalent (id: TalentId): boolean
    {
        const price = talentCost(this.data.talents[id]);

        return price !== null && this.pay(price, () =>
        {
            this.data.talents = { ...this.data.talents, [id]: this.data.talents[id] + 1 };
        });
    }

    // ---------- одежда ----------

    get worn (): Worn
    {
        return this.data.worn;
    }

    ownsWear (slot: WearSlot, id: string): boolean
    {
        return wearItem(slot, id)?.price === 0 || this.data.wear.includes(id);
    }

    buyWear (slot: WearSlot, id: string): boolean
    {
        const it = wearItem(slot, id);

        return it !== null && !this.ownsWear(slot, id) && this.pay(it.price, () => this.data.wear.push(id));
    }

    /** Надеть купленную вещь; null — снять. */
    wear (slot: WearSlot, id: string | null): void
    {
        if (id === null || this.ownsWear(slot, id))
        {
            this.data.worn = { ...this.data.worn, [slot]: id };
            this.save();
        }
    }

    // ---------- домик ----------

    get house (): readonly HouseItemId[]
    {
        return this.data.house;
    }

    buyHouse (id: HouseItemId): boolean
    {
        const it = HOUSE_ITEMS.find((h) => h.id === id);

        return it !== undefined && !this.data.house.includes(id) && this.pay(it.price, () => this.data.house.push(id));
    }

    // ---------- магазин ----------

    get seal (): SealId
    {
        return this.data.seal;
    }

    get tiles (): TileSkinId
    {
        return this.data.tiles;
    }

    get toys (): readonly MapToyId[]
    {
        return this.data.toys;
    }

    ownsGood (id: ShopId): boolean
    {
        return SHOP_PRICE[id] === 0 || this.data.goods.includes(id);
    }

    /** Купил ли хоть что-нибудь в магазине. */
    get hasGoods (): boolean
    {
        return this.data.goods.length > 0;
    }

    buyGood (id: ShopId): boolean
    {
        return !this.ownsGood(id) && this.pay(SHOP_PRICE[id], () => this.data.goods.push(id));
    }

    /** Выбрано ли сейчас: печать и вид фишек — один из трёх, игрушка — стоит ли на карте. */
    inUse (id: ShopId): boolean
    {
        return this.data.seal === id || this.data.tiles === id || this.data.toys.some((t) => t === id);
    }

    /** Взять купленное (печать, вид фишек) или поставить/убрать игрушку. */
    use (id: ShopId): void
    {
        if (!this.ownsGood(id))
        {
            return;
        }

        const seal = SEALS.find((s) => s === id);
        const tiles = TILE_SKINS.find((s) => s === id);
        const toy = MAP_TOYS.find((s) => s === id);

        if (seal)
        {
            this.data.seal = seal;
        }
        else if (tiles)
        {
            this.data.tiles = tiles;
        }
        else if (toy)
        {
            this.data.toys = this.data.toys.includes(toy) ? this.data.toys.filter((t) => t !== toy) : [ ...this.data.toys, toy ];
        }

        this.save();
    }

    // ---------- общее ----------

    private pay (price: number, give: () => void): boolean
    {
        if (this.balance < price)
        {
            return false;
        }

        this.data.spent += price;
        give();
        this.save();

        return true;
    }

    private save (): void
    {
        void this.storage.set(this.key, JSON.stringify(this.data));
    }
}

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const pickFrom = <T extends string>(all: readonly T[], v: unknown): T[] => all.filter((id) => Array.isArray(v) && v.includes(id));

/** Незнакомое и испорченное отбрасывается, остальное остаётся. */
function parsePlayer (raw: string | null): PlayerData
{
    const out = emptyData();
    let p: Partial<Record<keyof PlayerData, unknown>> | null;

    try
    {
        p = JSON.parse(raw ?? 'null') as typeof p;
    }
    catch
    {
        return out;
    }

    if (!p || typeof p !== 'object' || p.version !== 1)
    {
        return out;
    }

    const talents = (p.talents ?? {}) as Partial<Record<TalentId, unknown>>;
    const worn = (p.worn ?? {}) as Partial<Record<WearSlot, unknown>>;
    const allWear = WEAR_SLOTS.flatMap((s) => WEAR[s].map((w) => w.id));
    const wear = pickFrom(allWear, p.wear);
    const goods = pickFrom([ ...SEALS, ...TILE_SKINS, ...MAP_TOYS ], p.goods);
    const wornId = (slot: WearSlot): string | null =>
    {
        const it = WEAR[slot].find((w) => w.id === worn[slot]);

        return it && (it.price === 0 || wear.includes(it.id)) ? it.id : null;
    };

    return {
        version: 1,
        spent: count(p.spent),
        bonus: count(p.bonus),
        talents: Object.fromEntries(TALENT_IDS.map((id) => [ id, Math.min(TALENT_MAX, count(talents[id])) ])) as unknown as TalentLevels,
        wear,
        worn: { hat: wornId('hat'), suit: wornId('suit'), back: wornId('back'), hand: wornId('hand') },
        house: pickFrom(HOUSE_ITEMS.map((h) => h.id), p.house),
        goods,
        seal: SEALS.find((s) => s === p.seal && (SHOP_PRICE[s] === 0 || goods.includes(s))) ?? 'mint',
        tiles: TILE_SKINS.find((s) => s === p.tiles && (SHOP_PRICE[s] === 0 || goods.includes(s))) ?? 'jelly',
        toys: pickFrom(MAP_TOYS, p.toys).filter((t) => goods.includes(t))
    };
}
