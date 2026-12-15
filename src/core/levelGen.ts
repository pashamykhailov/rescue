import type { WorldId } from './chapters';
import { CHAPTER_SIZE, chapterInfo, chapterOf, WORLD_CYCLE } from './chapters';
import type { ColorName, HeroOutfit, LevelData } from './level';
import { COLOR_NAMES } from './level';
import { createSeededRng } from './rng';

/** Образы Лапкинса по мирам (по 5 — по одному на уровень главы). */
export const WORLD_OUTFITS: Readonly<Record<WorldId, readonly HeroOutfit[]>> = {
    water: [ 'diver', 'pirate', 'astronaut', 'agent', 'superhero' ],
    lava: [ 'firefighter', 'wizard', 'detective', 'rockstar', 'ninja' ],
    sand: [ 'explorer', 'cowboy', 'racer', 'sandboarder', 'tourist' ],
    snow: [ 'skier', 'polar', 'hockey', 'snowman', 'fisher' ],
    vines: [ 'ranger', 'botanist', 'pilot', 'scout', 'bugcatcher' ],
    air: [ 'cadet', 'alien', 'robot', 'captain', 'mechanic' ]
};

/** Целевой цвет последнего ручного уровня (level-10.json) — первый сгенерированный уровень не повторяет его. */
const HANDMADE_LAST_TARGET = COLOR_NAMES.indexOf('purple');
/** Последняя глава из ручных уровней (1–10 = главы 1 и 2). */
const HANDMADE_CHAPTERS = 2;

/**
 * Настройки сложности сгенерированных уровней (11+). Подобраны ботом
 * (≈3,85 с на ход, жадно собирает целевой цвет и спецфишки — тот же бот дал баланс уровней 1–10).
 * ramp — рост внутри главы (0 у первого уровня главы, 1 у последнего);
 * tier — медленный общий рост от главы к главе, упирается в потолок через tierChapters глав (глава 11, уровни 51+).
 */
export const LEVEL_GEN = {
    /** Через сколько сгенерированных глав общий рост сложности достигает потолка. */
    tierChapters: 8,
    /** Рост внутри главы по местам 1..5: быстрее в начале, у последнего уровня — максимум. */
    rampBySlot: [ 0, 0.45, 0.7, 0.88, 1 ],
    startThreat: { base: 0.34, ramp: 0.1, tier: 0.035 },
    risePerSec: { base: 0.009, ramp: 0.0018, tier: 0.0006 },
    reliefPerTile: { base: 0.034, ramp: -0.003, tier: -0.0013 },
    /** Первый уровень главы — «передышка»: 4 цвета (целевых фишек больше), поэтому каждая даёт меньше. */
    fourColorReliefScale: 0.42,
    timeLimitSec: { base: 100, perSlot: 5, tier: 10 }
} as const;

/**
 * Уровень для любого номера после ручных (JSON). Детерминированно: один номер — всегда один и тот же уровень.
 * Мир — по главе (WORLD_CYCLE по кругу), образ Лапкинса — из образов этого мира,
 * сложность — «пила»: растёт внутри главы, в начале следующей отпускает; общий рост медленный и с потолком.
 */
export function generateLevel (id: number): LevelData
{
    const n = Math.max(1, Math.floor(id));
    const chapter = chapterOf(n);
    const slot = n - chapter.firstLevel; // 0..4 внутри главы
    const outfits = WORLD_OUTFITS[chapter.threatType];
    // Образы по кругу, но каждая новая глава мира начинается с другого образа.
    const outfitShift = Math.floor((chapter.index - 1) / WORLD_CYCLE.length);

    const tier = difficultyTier(chapter.index);
    const ramp = LEVEL_GEN.rampBySlot[slot];
    const colors = colorsFor(slot);
    const g = LEVEL_GEN;
    let relief = g.reliefPerTile.base + g.reliefPerTile.ramp * ramp + g.reliefPerTile.tier * tier;

    if (colors === 4)
    {
        relief *= g.fourColorReliefScale;
    }

    return {
        id: n,
        cols: 7,
        rows: 8,
        colors,
        threatType: chapter.threatType,
        hero: outfits[(slot + outfitShift) % outfits.length],
        targetColor: COLOR_NAMES[chapterTargets(chapter.index)[slot]] as ColorName,
        timeLimitSec: Math.round((g.timeLimitSec.base + g.timeLimitSec.perSlot * slot + g.timeLimitSec.tier * tier) / 5) * 5,
        startThreat: round(g.startThreat.base + g.startThreat.ramp * ramp + g.startThreat.tier * tier),
        risePerSec: round(g.risePerSec.base + g.risePerSec.ramp * ramp + g.risePerSec.tier * tier, 4),
        reliefPerTile: round(relief, 4)
    };
}

/** Общий рост сложности 0..1: 0 на первой сгенерированной главе, 1 — потолок (дальше не растёт). */
export function difficultyTier (chapterIndex: number): number
{
    const k = Math.max(0, chapterIndex - HANDMADE_CHAPTERS - 1);

    return Math.min(1, k / LEVEL_GEN.tierChapters);
}

function colorsFor (slot: number): number
{
    return slot === 0 ? 4 : 5;
}

/**
 * Целевые цвета (индексы) уровней главы. Соседние уровни никогда не совпадают, в том числе на стыке глав:
 * цвет последнего уровня главы задан напрямую от номера главы, поэтому хватает пяти шагов без рекурсии.
 */
function chapterTargets (chapterIndex: number): number[]
{
    const rng = createSeededRng(chapterIndex * 7919 + 17);
    const last = lastTargetOf(chapterIndex);
    let prev = chapterIndex - 1 <= HANDMADE_CHAPTERS ? HANDMADE_LAST_TARGET : lastTargetOf(chapterIndex - 1);
    const result: number[] = [];

    for (let slot = 0; slot < CHAPTER_SIZE - 1; slot++)
    {
        const colors = colorsFor(slot);
        const avoid = new Set([ prev ]);

        if (slot === CHAPTER_SIZE - 2)
        {
            avoid.add(last);
        }

        const options: number[] = [];

        for (let c = 0; c < colors; c++)
        {
            if (!avoid.has(c))
            {
                options.push(c);
            }
        }

        prev = options[Math.floor(rng() * options.length)];
        result.push(prev);
    }

    result.push(last);

    return result;
}

function lastTargetOf (chapterIndex: number): number
{
    const rng = createSeededRng(chapterIndex * 104729 + 3);

    return Math.floor(rng() * COLOR_NAMES.length);
}

/** Номер первого сгенерированного уровня (после ручных JSON). */
export const FIRST_GENERATED_LEVEL = chapterInfo(HANDMADE_CHAPTERS + 1).firstLevel;

function round (v: number, digits = 3): number
{
    const k = 10 ** digits;

    return Math.round(v * k) / k;
}
