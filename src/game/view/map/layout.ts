import type { ThreatType } from '../../../core/level';
import type { WorldId } from '../../../core/chapters';
import { CHAPTER_SIZE, chapterIndexOf, chapterInfo, worldOfThreat as coreWorldOfThreat } from '../../../core/chapters';

/**
 * Раскладка бесконечной карты уровней (макет design-demos/map-a.html «Игровой коврик»).
 * Чистая математика без Phaser: позиция уровня — функция от номера, мир — от номера главы, декор — из сида главы,
 * поэтому карту не нужно хранить — любой участок рисуется по номеру уровня.
 *
 * Координаты карты — пиксели игры: x 0..720 (ширина безопасной области), y растёт вниз,
 * уровень 1 стоит на y = 0, следующие уровни уходят вверх (y < 0) бесконечно.
 * Все размеры макета (ширина 390) умножены на MAP_K = 720 / 390.
 */
export const MAP_WIDTH = 720;
/** Во сколько раз карта игры крупнее макета (макет — телефон шириной 390). */
export const MAP_K = MAP_WIDTH / 390;

export const MAP = {
    /** Расстояние между соседними уровнями по вертикали. */
    step: 112 * MAP_K,
    /** Добавка между главами (место для таблички главы). */
    gap: 170 * MAP_K,
    /** Сколько карты ниже уровня 1: табличка «Старт», логотип, «Спаси Лапкинса!», сброс прогресса (и место под переключателем с «Играть»). */
    padBottom: 1110,
    /** Сколько карты над последним уровнем последней открытой для просмотра главы (туман «дальше — новые главы»). */
    padTop: 360 * MAP_K,
    /** Плитка коврика-пазла: 4 в ряд. */
    tile: MAP_WIDTH / 4,
    /** Сколько глав над главой текущего уровня можно посмотреть. */
    chaptersAhead: 2
} as const;

/** Мир главы: по кругу вода → лава → пустыня → мороз → джунгли → космос (src/core/chapters.ts). */
export type MapWorld = WorldId;

export function worldOfChapter (chapter: number): MapWorld
{
    return chapterInfo(chapter).threatType;
}

export function worldOfThreat (t: ThreatType): MapWorld
{
    return coreWorldOfThreat(t);
}

/** Х дорожки в «номере уровня» u (дробный u — точка между узлами). */
export function pathX (u: number): number
{
    return MAP_WIDTH / 2 + MAP_K * (88 * Math.sin(u * 1.12 + 0.5) + 8 * Math.sin(u * 2.7));
}

/** Y узла уровня n (уровень 1 — 0, выше — меньше). */
export function levelY (n: number): number
{
    if (n < 1)
    {
        return (1 - n) * MAP.step;
    }

    return -((n - 1) * MAP.step + (chapterIndexOf(n) - 1) * MAP.gap) || 0;
}

/** Y точки дорожки в «номере уровня» u: между узлами — линейно. */
export function yOfU (u: number): number
{
    if (u <= 1)
    {
        return (1 - u) * MAP.step;
    }

    const a = Math.floor(u);

    return levelY(a) + (levelY(a + 1) - levelY(a)) * (u - a);
}

/** Обратная к yOfU: какой «номер уровня» u на высоте y (двоичный поиск, yOfU убывает). */
export function uOfY (y: number): number
{
    if (y >= 0)
    {
        return 1 - y / MAP.step;
    }

    // Средний шаг по высоте на уровень — грубая оценка, затем уточнение.
    const perLevel = MAP.step + MAP.gap / CHAPTER_SIZE;
    const guess = 1 - y / perLevel;
    let lo = Math.max(1, guess - CHAPTER_SIZE * 2);
    let hi = guess + CHAPTER_SIZE * 2;

    for (let i = 0; i < 40; i++)
    {
        const mid = (lo + hi) / 2;

        if (yOfU(mid) > y)
        {
            lo = mid;
        }
        else
        {
            hi = mid;
        }
    }

    return (lo + hi) / 2;
}

/** Х дорожки на высоте y. */
export function pathXAtY (y: number): number
{
    return pathX(uOfY(y));
}

/** Шов между главой c и главой c + 1 (посередине между их соседними уровнями). */
export function seamY (c: number): number
{
    const last = chapterInfo(c).lastLevel;

    return (levelY(last) + levelY(last + 1)) / 2;
}

/** Глава на высоте y (без ограничения сверху). */
export function chapterAtY (y: number): number
{
    const u = uOfY(y);

    return Math.max(1, Math.floor((u - 0.5) / CHAPTER_SIZE) + 1);
}

/**
 * Карта, открытая для просмотра: от уровня 1 до главы maxChapter (глава текущего уровня + MAP.chaptersAhead).
 * Растёт вместе с прогрессом — при следующем открытии меню.
 */
export class MapLayout
{
    readonly maxChapter: number;
    /** Самая нижняя точка карты (под уровнем 1) и самая верхняя (туман над последней главой). */
    readonly bottom: number;
    readonly top: number;

    constructor (currentLevel: number)
    {
        this.maxChapter = chapterIndexOf(currentLevel) + MAP.chaptersAhead;
        this.bottom = MAP.padBottom;
        this.top = levelY(chapterInfo(this.maxChapter).lastLevel) - MAP.padTop;
    }

    /** Последний уровень, который рисуется на карте. */
    get lastLevel (): number
    {
        return chapterInfo(this.maxChapter).lastLevel;
    }

    /** Верх куска-главы (меньший y). */
    chapterTop (c: number): number
    {
        return c >= this.maxChapter ? this.top : seamY(c);
    }

    /** Низ куска-главы (больший y). */
    chapterBottom (c: number): number
    {
        return c <= 1 ? this.bottom : seamY(c - 1);
    }

    chapterAtY (y: number): number
    {
        return Math.min(this.maxChapter, chapterAtY(y));
    }

    /** Диапазон «номера уровня» дорожки в главе c: от шва до шва (у первой — от таблички «Старт», у последней — в туман). */
    chapterU (c: number): [ number, number ]
    {
        const info = chapterInfo(c);
        const a = c <= 1 ? -0.05 : info.firstLevel - 0.5;
        const b = c >= this.maxChapter ? info.lastLevel + 3.5 : info.lastLevel + 0.5;

        return [ a, b ];
    }

    /**
     * Прокрутка: scroll — y карты у верхнего края экрана. Пределы для экрана высотой viewH:
     * сверху — туман над последней главой, снизу — низ карты.
     */
    scrollBounds (viewH: number): { min: number; max: number }
    {
        const max = this.bottom - viewH;

        return { min: Math.min(this.top, max), max };
    }
}

// ---------- случайность из сида (одинаковая при каждом открытии) ----------

export function hash (n: number): number
{
    let x = Math.imul(n | 0, 374761393) ^ 0x9e3779b9;
    x = Math.imul(x ^ (x >>> 13), 1274126177);

    return (x ^ (x >>> 16)) >>> 0;
}

/** Генератор случайных чисел 0..1 из сида (mulberry32). */
export function seededRandom (seed: number): () => number
{
    let s = seed | 0;

    return () =>
    {
        s = (s + 0x6d2b79f5) | 0;
        let t = Math.imul(s ^ (s >>> 15), 1 | s);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// ---------- декор по краям ----------

export type DecorKind =
    | 'duckPool' | 'buoy' | 'lighthouse' | 'bucket' | 'boat' | 'starfish' | 'weedPool' | 'shells'
    | 'volcano' | 'rocks' | 'lantern' | 'mushrooms' | 'truck' | 'lavaPool' | 'coals'
    | 'cactus' | 'pyramid' | 'snowman' | 'pine' | 'snowballs' | 'palm' | 'flowerBush' | 'flowers'
    | 'rocket' | 'planetToy' | 'stars';

export interface DecorItem
{
    readonly kind: DecorKind;
    readonly x: number;
    readonly y: number;
    /** Масштаб в единицах макета (×MAP_K при рисовании). */
    readonly s: number;
    /** 1 — как нарисовано, −1 — зеркально (игрушка «смотрит» к дорожке). */
    readonly flip: 1 | -1;
}

const DECOR_KINDS: Readonly<Record<MapWorld, readonly DecorKind[]>> = {
    water: [ 'duckPool', 'buoy', 'lighthouse', 'bucket', 'boat', 'starfish', 'weedPool', 'duckPool', 'buoy', 'boat' ],
    lava: [ 'volcano', 'rocks', 'lantern', 'mushrooms', 'truck', 'lavaPool', 'volcano', 'lantern', 'rocks', 'mushrooms' ],
    sand: [ 'cactus', 'pyramid', 'bucket', 'cactus', 'palm', 'pyramid', 'bucket', 'cactus' ],
    snow: [ 'snowman', 'pine', 'pine', 'snowman', 'bucket', 'pine', 'snowman', 'pine' ],
    vines: [ 'palm', 'flowerBush', 'weedPool', 'palm', 'mushrooms', 'flowerBush', 'palm', 'duckPool' ],
    air: [ 'rocket', 'planetToy', 'rocket', 'planetToy', 'planetToy', 'rocket' ]
};

/** Мелочь на свободный край у дорожки посередине. */
const SMALL_KINDS: Readonly<Record<MapWorld, readonly [ DecorKind, DecorKind ]>> = {
    water: [ 'shells', 'starfish' ],
    lava: [ 'coals', 'rocks' ],
    sand: [ 'shells', 'starfish' ],
    snow: [ 'snowballs', 'snowballs' ],
    vines: [ 'flowers', 'flowers' ],
    air: [ 'stars', 'stars' ]
};

/**
 * Игрушки по краям главы c: раскладываются из сида главы с той стороны, где нет дорожки.
 * toys — купленные игрушки: по очереди занимают каждое второе место вместо обычных.
 * У швов (таблички глав) и у старта игрушек нет.
 */
export function decorOf (layout: MapLayout, c: number, toys: readonly DecorKind[] = []): DecorItem[]
{
    const R = seededRandom(1000 + c * 7919);
    const world = worldOfChapter(c);
    const kinds = DECOR_KINDS[world];
    const out: DecorItem[] = [];
    const top = layout.chapterTop(c);
    // У первой главы — не ниже уровня 1 (ниже — «Старт» и название игры).
    const bottom = c <= 1 ? levelY(1) + 60 * MAP_K : layout.chapterBottom(c);
    const edge = 44 * MAP_K;
    const clearance = 120 * MAP_K;
    // Над последней главой — туман: игрушки только до последнего уровня.
    const stopAt = c >= layout.maxChapter ? levelY(layout.lastLevel) - 40 * MAP_K : top + 40 * MAP_K;
    let place = 0;
    let ki = Math.floor(R() * kinds.length);

    for (let y = bottom - 70 * MAP_K; y > stopAt; y -= (104 + R() * 26) * MAP_K)
    {
        if (c > 1 && Math.abs(y - seamY(c - 1)) < clearance)
        {
            continue;
        }

        if (c < layout.maxChapter && Math.abs(y - seamY(c)) < clearance)
        {
            continue;
        }

        const px = pathXAtY(y);
        const side = px > MAP_WIDTH / 2 ? -1 : 1;
        const x = side < 0 ? edge + R() * 14 * MAP_K : MAP_WIDTH - edge - R() * 14 * MAP_K;
        const own = toys.length > 0 && place % 2 === 0 ? toys[(place / 2 + c) % toys.length] : null;
        place++;
        out.push({ kind: own ?? kinds[ki++ % kinds.length], x, y, s: 0.92 + R() * 0.2, flip: side < 0 ? 1 : -1 });

        // Дорожка посередине — место есть с обеих сторон: мелочь на другой край.
        if (Math.abs(px - MAP_WIDTH / 2) < 40 * MAP_K && R() < 0.8)
        {
            const small: DecorKind = SMALL_KINDS[world][R() < 0.5 ? 0 : 1];
            out.push({ kind: small, x: side < 0 ? MAP_WIDTH - 46 * MAP_K : 46 * MAP_K, y: y + 18 * MAP_K, s: 0.8, flip: side < 0 ? 1 : -1 });
        }
    }

    return out;
}

// ---------- прокрутка: инерция и упругие края ----------

export const SCROLL = {
    /** Затухание скорости за кадр 16.7 мс при свободном полёте. */
    friction: 0.95,
    /** Жёсткость пружины за краем (1/мс²) и затухание за краем. */
    spring: 0.00045,
    overDamping: 0.78,
    /** Время возврата к краю (мс, экспонента). */
    returnMs: 90,
    /** Насколько далеко можно утянуть за край пальцем (асимптота, пиксели). */
    rubberMax: 220,
    /** Ниже этой скорости (пикс/мс) полёт останавливается. */
    minSpeed: 0.015,
    /** Максимальная скорость броска. */
    maxSpeed: 6
} as const;

/** Упругое «перетягивание» за край: чем дальше, тем туже (over — насколько палец ушёл за край). */
export function rubberBand (over: number, max: number = SCROLL.rubberMax): number
{
    const k = Math.abs(over);

    return Math.sign(over) * (1 - 1 / (k / max * 0.55 + 1)) * max;
}

export interface ScrollState
{
    pos: number;
    /** Скорость, пикс/мс (плюс — карта едет к большим y, то есть вниз по карте). */
    vel: number;
}

/**
 * Один шаг свободной прокрутки (палец отпущен): инерция с трением, за краем — пружина назад.
 * Возвращает true, пока карта ещё движется.
 */
export function stepScroll (s: ScrollState, dtMs: number, min: number, max: number): boolean
{
    const dt = Math.min(dtMs, 50);
    const frames = dt / (1000 / 60);
    const over = s.pos < min ? s.pos - min : s.pos > max ? s.pos - max : 0;

    if (over !== 0 && s.vel * over > 0)
    {
        // Летит дальше за край — резко тормозит, пружина тянет назад.
        s.vel -= over * SCROLL.spring * dt;
        s.vel *= Math.pow(SCROLL.overDamping, frames);
        s.pos += s.vel * dt;
    }
    else if (over !== 0)
    {
        // Возврат к краю — плавно, без перелёта внутрь карты.
        s.vel = 0;
        s.pos -= over * (1 - Math.exp(-dt / SCROLL.returnMs));
    }
    else
    {
        s.vel *= Math.pow(SCROLL.friction, frames);
        s.pos += s.vel * dt;
    }

    const overAfter = s.pos < min ? s.pos - min : s.pos > max ? s.pos - max : 0;

    if (Math.abs(s.vel) < SCROLL.minSpeed && Math.abs(overAfter) < 0.5)
    {
        s.vel = 0;
        s.pos = Math.min(max, Math.max(min, s.pos));

        return false;
    }

    return true;
}
