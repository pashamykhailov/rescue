// Обучение и новинки: что, когда и в каком порядке рассказывать. Без Phaser — проверяется тестами.
// Новая функция в игре = одна строка в FEATURES + её шаги в src/game/tours.ts + тексты STRINGS.tour.
// Наклейка «Новое» на вкладке, показ при первом заходе и «больше не повторять» получаются сами.

/** Что известно об игроке, когда он на карте. */
export interface TourFacts
{
    /** Сколько уровней пройдено. */
    readonly completed: number;
    /** Звёзд в кошельке. */
    readonly balance: number;
    /** Хоть раз проиграл. */
    readonly lost: boolean;
    /** Уже сам пользовался: рассказывать не нужно. */
    readonly modeChanged: boolean;
    readonly dressed: boolean;
    readonly upgraded: boolean;
    readonly shopped: boolean;
}

/** Вкладка нижнего меню, где живёт новинка; map — прямо на карте. */
export type FeaturePlace = 'map' | 'shop' | 'hero' | 'talents' | 'social';

interface Feature
{
    readonly id: string;
    readonly place: FeaturePlace;
    /** Пора рассказать: новинка уже пригодится. */
    readonly ready: (f: TourFacts) => boolean;
    readonly used?: (f: TourFacts) => boolean;
}

/** Порядок — порядок показа: за один приход на карту рассказываем только про одну новинку. */
export const FEATURES = [
    { id: 'start', place: 'map', ready: (f) => f.completed === 0 },
    { id: 'mode', place: 'map', ready: (f) => f.lost, used: (f) => f.modeChanged },
    { id: 'hero', place: 'hero', ready: (f) => f.completed >= 2, used: (f) => f.dressed },
    { id: 'talents', place: 'talents', ready: (f) => f.balance >= 10, used: (f) => f.upgraded },
    { id: 'shop', place: 'shop', ready: (f) => f.completed >= 6, used: (f) => f.shopped },
    { id: 'social', place: 'social', ready: (f) => f.completed >= 8 }
] as const satisfies readonly Feature[];

export type FeatureId = typeof FEATURES[number]['id'];
/** Уроки на уровне: первый ход и первая заряженная лапка. */
export type TourId = FeatureId | 'level' | 'paw';

const LIST: readonly (Feature & { readonly id: FeatureId })[] = FEATURES;

/** Ключи в SettingsStore: про новинку рассказали; к ней уже приводили с карты. */
export const seenTip = (id: TourId): string => `tour:${id}`;
export const ledTip = (id: FeatureId): string => `led:${id}`;

type HasTip = (tip: string) => boolean;

const fresh = (x: Feature & { readonly id: FeatureId }, f: TourFacts, has: HasTip): boolean => !has(seenTip(x.id)) && x.used?.(f) !== true;

/** К чему привести игрока с карты сейчас (null — ни к чему). */
export function nextLead (f: TourFacts, has: HasTip): FeatureId | null
{
    return LIST.find((x) => x.ready(f) && fresh(x, f, has) && !has(ledTip(x.id)))?.id ?? null;
}

/** Вкладки с наклейкой «Новое»: держится, пока игрок туда не зашёл. */
export function newPlaces (f: TourFacts, has: HasTip): FeaturePlace[]
{
    return [ ...new Set(LIST.filter((x) => x.place !== 'map' && x.ready(f) && fresh(x, f, has)).map((x) => x.place)) ];
}

/** Про что рассказать, когда игрок сам открыл вкладку (готовое — первым). */
export function tourOnOpen (place: FeaturePlace, f: TourFacts, has: HasTip): FeatureId | null
{
    const here = LIST.filter((x) => x.place === place && fresh(x, f, has));

    return (here.find((x) => x.ready(f)) ?? here[0])?.id ?? null;
}
