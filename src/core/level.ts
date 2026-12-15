import type { ColorIndex } from './types';

/** Все типы угроз. Реализация отрисовки каждого — в src/game/view/threats/. */
export const THREAT_TYPES = [ 'water', 'lava', 'sand', 'snow', 'vines', 'air', 'fire', 'freeze', 'crush' ] as const;
export type ThreatType = typeof THREAT_TYPES[number];

/** Имена цветов фишек; индекс в массиве — ColorIndex. */
export const COLOR_NAMES = [ 'red', 'blue', 'green', 'yellow', 'purple' ] as const;
export type ColorName = typeof COLOR_NAMES[number];

export const MAX_COLORS = COLOR_NAMES.length;

/**
 * Образы героя — мишки Лапкинса (поле "hero" в JSON уровня). Рисунок каждого образа — в src/game/assets/heroArt.ts.
 * Чтобы добавить образ: дописать id сюда и его рисунок в heroArt.ts (TypeScript подскажет, если рисунка нет).
 */
export const HERO_OUTFITS = [
    'diver', 'pirate', 'astronaut', 'agent', 'superhero',
    'firefighter', 'wizard', 'detective', 'rockstar', 'ninja',
    // пустыня
    'explorer', 'cowboy', 'racer', 'sandboarder', 'tourist',
    // мороз
    'skier', 'polar', 'hockey', 'snowman', 'fisher',
    // джунгли
    'ranger', 'botanist', 'pilot', 'scout', 'bugcatcher',
    // космос
    'cadet', 'alien', 'robot', 'captain', 'mechanic'
] as const;
export type HeroOutfit = typeof HERO_OUTFITS[number];

/** Вид мишки на экране: образ уровня или 'custom' — своя одежда игрока (core/wear.ts). */
export type HeroLook = HeroOutfit | 'custom';

/** Образ, если в уровне поле "hero" не указано (он же — в меню). */
export const DEFAULT_HERO_OUTFIT: HeroOutfit = 'diver';

/** Описание уровня (формат JSON-файлов в src/levels/). */
export interface LevelData
{
    readonly id: number;
    readonly cols: number;
    readonly rows: number;
    /** Сколько цветов фишек на поле (3..5). */
    readonly colors: number;
    readonly threatType: ThreatType;
    /** Образ героя на этом уровне (необязательное поле JSON, по умолчанию DEFAULT_HERO_OUTFIT). */
    readonly hero: HeroOutfit;
    /** Цвет, сбор которого понижает угрозу. */
    readonly targetColor: ColorName;
    /** Таймера в игре больше нет; число нужно только для звёзд в старых сохранениях. */
    readonly timeLimitSec: number;
    readonly startThreat: number;
    readonly risePerSec: number;
    readonly reliefPerTile: number;
}

export const colorIndexOf = (name: ColorName): ColorIndex => COLOR_NAMES.indexOf(name);

/**
 * Проверяет сырые данные уровня и возвращает типизированный LevelData.
 * Бросает ошибку с понятным текстом, если файл уровня заполнен неверно.
 */
export function parseLevel (raw: unknown, source = 'level'): LevelData
{
    if (typeof raw !== 'object' || raw === null)
    {
        throw new Error(`${source}: level must be an object`);
    }

    const r = raw as Record<string, unknown>;
    const fail = (msg: string): never =>
    {
        throw new Error(`${source}: ${msg}`);
    };

    const int = (key: string, min: number, max: number): number =>
    {
        const v = r[key];

        if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max)
        {
            fail(`"${key}" must be an integer in [${min}, ${max}], got ${JSON.stringify(v)}`);
        }

        return v as number;
    };

    const num = (key: string, min: number, max: number): number =>
    {
        const v = r[key];

        if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max)
        {
            fail(`"${key}" must be a number in [${min}, ${max}], got ${JSON.stringify(v)}`);
        }

        return v as number;
    };

    const threatType = r.threatType;

    if (typeof threatType !== 'string' || !(THREAT_TYPES as readonly string[]).includes(threatType))
    {
        fail(`"threatType" must be one of ${THREAT_TYPES.join(', ')}`);
    }

    const hero = r.hero ?? DEFAULT_HERO_OUTFIT;

    if (typeof hero !== 'string' || !(HERO_OUTFITS as readonly string[]).includes(hero))
    {
        fail(`"hero" must be one of ${HERO_OUTFITS.join(', ')}, got ${JSON.stringify(r.hero)}`);
    }

    const colors = int('colors', 3, MAX_COLORS);
    const targetColor = r.targetColor;

    if (typeof targetColor !== 'string' || !(COLOR_NAMES as readonly string[]).includes(targetColor))
    {
        fail(`"targetColor" must be one of ${COLOR_NAMES.join(', ')}`);
    }

    if (colorIndexOf(targetColor as ColorName) >= colors)
    {
        fail(`"targetColor" ${String(targetColor)} is not used when colors = ${colors}`);
    }

    return {
        id: int('id', 1, 100000),
        cols: int('cols', 3, 12),
        rows: int('rows', 3, 12),
        colors,
        threatType: threatType as ThreatType,
        hero: hero as HeroOutfit,
        targetColor: targetColor as ColorName,
        timeLimitSec: num('timeLimitSec', 5, 3600),
        startThreat: num('startThreat', 0.01, 0.99),
        risePerSec: num('risePerSec', 0, 1),
        reliefPerTile: num('reliefPerTile', 0, 1)
    };
}
