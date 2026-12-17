import { createInitialGrid, shuffleGrid } from './generate';
import type { ShuffleResult } from './generate';
import { applyGravity } from './gravity';
import type { TileMove, TileSpawn } from './gravity';
import { Grid, TileFactory } from './Grid';
import { findMatches, hasMatches, planSpecial } from './matches';
import type { SpecialPlan } from './matches';
import { findPossibleMoves, hasAnyMove, isValidSwap } from './moves';
import type { Move } from './moves';
import { cellsAffectedBySpecial, mostFrequentColor } from './specials';
import type { ColorIndex, Pos, Rng, Tile } from './types';
import { posKey, WILD_COLOR } from './types';

/** Защита от бесконечного каскада (на практике каскады короче). */
const MAX_CASCADE_STEPS = 100;

export interface PlacedTile
{
    readonly tile: Tile;
    readonly pos: Pos;
}

export interface ActivatedSpecial
{
    readonly tile: Tile;
    readonly pos: Pos;
    /** Для цветной бомбы — какой цвет она убрала (null — никакой). */
    readonly bombColor: ColorIndex | null;
    /** Клетки, которые задела спецфишка. */
    readonly cells: Pos[];
}

/** Один шаг каскада: удаление -> создание спецфишек -> падение и досыпание. */
export interface CascadeStep
{
    readonly cleared: PlacedTile[];
    readonly activated: ActivatedSpecial[];
    readonly created: PlacedTile[];
    readonly falls: TileMove[];
    readonly spawns: TileSpawn[];
}

export type SwapResult =
    | { readonly valid: false; readonly a: Pos; readonly b: Pos }
    | {
        readonly valid: true;
        readonly a: Pos;
        readonly b: Pos;
        readonly steps: CascadeStep[];
        /** Перемешивание, если после хода не осталось ходов. */
        readonly shuffle: ShuffleResult | null;
    };

/** Итог супер-приёма «молния по цвету» (Board.clearColor). */
export interface ColorStrikeResult
{
    readonly color: ColorIndex;
    /** Клетки, в которые бьют молнии (все фишки цвета до удара). */
    readonly struck: Pos[];
    /** Шаги, как у обмена: первый — удар молний (и сработавшие линии), дальше каскады. */
    readonly steps: CascadeStep[];
    readonly shuffle: ShuffleResult | null;
}

/** Итог Board.dropOut: пропавшие фишки и шаги (первый — падение на их место). */
export interface DropOutResult
{
    readonly lost: PlacedTile[];
    readonly steps: CascadeStep[];
    readonly shuffle: ShuffleResult | null;
    /** Фишки, которые пришлось перекрасить, чтобы сдвиг сам не собрал ряд (показать на экране). */
    readonly recolored: Pos[];
}

export interface BoardOptions
{
    readonly cols: number;
    readonly rows: number;
    readonly colors: number;
    readonly rng: Rng;
    /** Готовая сетка (для тестов). Если не задана — генерируется стабильное поле. */
    readonly grid?: Grid;
    readonly factory?: TileFactory;
}

/** Принудительное срабатывание в первом шаге (обмен со спецфишкой). */
interface ForcedClear
{
    readonly cells: Pos[];
    readonly bombColors: Map<string, ColorIndex | null>;
}

/**
 * Движок поля: принимает обмен и возвращает полное описание его последствий
 * (шаги каскада), чтобы view мог их проиграть анимацией.
 */
export class Board
{
    readonly grid: Grid;
    readonly colors: number;
    private readonly rng: Rng;
    private readonly factory: TileFactory;

    constructor (options: BoardOptions)
    {
        this.colors = options.colors;
        this.rng = options.rng;
        this.factory = options.factory ?? new TileFactory(maxTileId(options.grid) + 1);
        this.grid = options.grid ?? createInitialGrid(options.cols, options.rows, options.colors, options.rng, this.factory);
    }

    get cols (): number
    {
        return this.grid.cols;
    }

    get rows (): number
    {
        return this.grid.rows;
    }

    canSwap (a: Pos, b: Pos): boolean
    {
        return isValidSwap(this.grid, a, b);
    }

    /** Выполняет обмен. Если он недопустим, поле не меняется и возвращается { valid: false }. */
    trySwap (a: Pos, b: Pos): SwapResult
    {
        if (!isValidSwap(this.grid, a, b))
        {
            return { valid: false, a, b };
        }

        this.grid.swap(a, b);

        const steps = this.resolve(this.forcedForSwap(a, b), [ b, a ]);
        const shuffle = this.ensurePlayable();

        return { valid: true, a, b, steps, shuffle };
    }

    /** Клетки с фишками цвета color (обычные и линейные; у цветной бомбы цвета нет). */
    cellsOfColor (color: ColorIndex): Pos[]
    {
        const cells: Pos[] = [];

        this.grid.forEach((tile, pos) =>
        {
            if (tile && tile.special !== 'colorBomb' && tile.color === color)
            {
                cells.push(pos);
            }
        });

        return cells;
    }

    /**
     * Супер-приём «молния по цвету»: убирает с поля все фишки цвета color.
     * Линейные спецфишки этого цвета срабатывают (их лучи убирают ряд/колонку), цветные бомбы не задеваются.
     * Дальше — обычные падение, досыпание и каскады (первый шаг — удар молний).
     * Если таких фишек нет, поле не меняется (steps пустой).
     */
    clearColor (color: ColorIndex): ColorStrikeResult
    {
        const struck = this.cellsOfColor(color);

        if (struck.length === 0)
        {
            return { color, struck, steps: [], shuffle: null };
        }

        const steps = this.resolve({ cells: struck, bombColors: new Map() }, []);
        const shuffle = this.ensurePlayable();

        return { color, struck, steps, shuffle };
    }

    /** Где сейчас фишка с таким id (null — её уже нет на поле). */
    find (id: number): Pos | null
    {
        let found: Pos | null = null;

        this.grid.forEach((tile, pos) =>
        {
            if (tile?.id === id)
            {
                found = pos;
            }
        });

        return found;
    }

    /** Делает обычную фишку радужной. Если от этого сразу собрался бы ряд, поле не меняется (false). */
    makeWild (pos: Pos): boolean
    {
        const tile = this.grid.get(pos);

        if (!tile || tile.special !== 'none')
        {
            return false;
        }

        this.grid.set(pos, { id: tile.id, color: WILD_COLOR, special: 'none' });

        if (hasMatches(this.grid))
        {
            this.grid.set(pos, tile);

            return false;
        }

        return true;
    }

    /** Меняет две клетки местами без хода игрока. Если собрался бы ряд или не осталось ходов — не меняет (false). */
    quietSwap (a: Pos, b: Pos): boolean
    {
        if (!this.grid.get(a) || !this.grid.get(b))
        {
            return false;
        }

        this.grid.swap(a, b);

        if (hasMatches(this.grid) || !hasAnyMove(this.grid))
        {
            this.grid.swap(a, b);

            return false;
        }

        return true;
    }

    /**
     * Беда на поле забирает фишки (водопад уносит нижнюю, дыра втягивает соседа): они пропадают без срабатывания
     * и без счёта, фишки сверху падают на их место, сверху досыпаются новые. Первый шаг — это падение и досыпание (cleared пуст).
     * cascade = true (водопад): сложившиеся от сдвига ряды собираются обычным каскадом — это следующие шаги.
     * cascade = false (дыра): сама беда рядов не собирает — фишки сдвинутых столбцов, из-за которых сложился бы ряд,
     * перекрашиваются (recolored); не вышло — поле не меняется (lost пуст).
     */
    dropOut (cells: readonly Pos[], cascade = false): DropOutResult
    {
        const backup = this.grid.clone();
        const lost: PlacedTile[] = [];

        for (const pos of cells)
        {
            const tile = this.grid.get(pos);

            if (tile)
            {
                lost.push({ tile, pos });
                this.grid.set(pos, null);
            }
        }

        if (lost.length === 0)
        {
            return { lost, steps: [], shuffle: null, recolored: [] };
        }

        const { falls, spawns } = applyGravity(this.grid, this.factory, this.colors, this.rng);

        if (cascade)
        {
            const fall: CascadeStep = { cleared: [], activated: [], created: [], falls, spawns };
            const steps = [ fall, ...this.resolve(null, []) ];

            return { lost, steps, shuffle: this.ensurePlayable(), recolored: [] };
        }

        // Ряд сложился бы из-за сдвига: фишки сдвинутых столбцов, которые в него попали, перекрашиваются.
        const cols = new Set(lost.map((l) => l.pos.col));
        const recolored = new Map<string, Pos>();

        for (let attempt = 0; hasMatches(this.grid); attempt++)
        {
            const culprits = findMatches(this.grid).flatMap((g) => g.cells)
                .filter((p) => cols.has(p.col) && this.grid.get(p)?.special === 'none');

            if (attempt >= 20 || culprits.length === 0)
            {
                backup.forEach((tile, pos) => this.grid.set(pos, tile));

                return { lost: [], steps: [], shuffle: null, recolored: [] };
            }

            for (const p of culprits)
            {
                const tile = this.grid.get(p) as Tile;
                this.grid.set(p, { ...tile, color: Math.floor(this.rng() * this.colors) });
                recolored.set(posKey(p), p);
            }
        }

        // Досыпанные фишки рисуются уже нового цвета — их перекрашивать на экране не нужно.
        const fresh = spawns.map((sp) => {
            const tile = this.grid.get(sp.to) as Tile;

            return { ...sp, tile };
        });
        const freshKeys = new Set(fresh.map((sp) => posKey(sp.to)));

        return {
            lost,
            steps: [ { cleared: [], activated: [], created: [], falls, spawns: fresh } ],
            shuffle: this.ensurePlayable(),
            recolored: [ ...recolored.values() ].filter((p) => !freshKeys.has(posKey(p)))
        };
    }

    /** Перекрашивает обычные фишки (лава плавит цвета). Если собрался бы ряд или пропали бы ходы — не меняет (false). */
    quietRecolor (cells: readonly Pos[], colors: readonly ColorIndex[]): boolean
    {
        const before = cells.map((p) => this.grid.get(p));

        if (before.some((t) => !t || t.special !== 'none' || t.color < 0))
        {
            return false;
        }

        cells.forEach((p, i) => this.grid.set(p, { ...(before[i] as Tile), color: colors[i] }));

        if (hasMatches(this.grid) || !hasAnyMove(this.grid))
        {
            cells.forEach((p, i) => this.grid.set(p, before[i]));

            return false;
        }

        return true;
    }

    /** Перемешивает поле, если ходов нет. Возвращает null, если перемешивать не нужно. */
    ensurePlayable (): ShuffleResult | null
    {
        if (hasAnyMove(this.grid))
        {
            return null;
        }

        return shuffleGrid(this.grid, this.colors, this.rng);
    }

    /** Любой допустимый ход (для подсказки) или null. allowed отсекает запрещённые (липучка). */
    findHint (prefer?: (move: Move) => boolean, allowed: (move: Move) => boolean = () => true): Move | null
    {
        const moves = findPossibleMoves(this.grid).filter(allowed);

        if (moves.length === 0)
        {
            return null;
        }

        return (prefer ? moves.find(prefer) : undefined) ?? moves[0];
    }

    /** Что должно сработать сразу после обмена, даже без совпадения. */
    private forcedForSwap (a: Pos, b: Pos): ForcedClear | null
    {
        const ta = this.grid.get(a);
        const tb = this.grid.get(b);

        if (!ta || !tb)
        {
            return null;
        }

        const bombColors = new Map<string, ColorIndex | null>();

        // Две бомбы: очищается всё поле.
        if (ta.special === 'colorBomb' && tb.special === 'colorBomb')
        {
            const cells: Pos[] = [];
            this.grid.forEach((_, pos) => cells.push(pos));
            bombColors.set(posKey(a), null);
            bombColors.set(posKey(b), null);

            return { cells, bombColors };
        }

        // Бомба + фишка: бомба убирает все фишки цвета партнёра.
        if (ta.special === 'colorBomb' || tb.special === 'colorBomb')
        {
            const bombPos = ta.special === 'colorBomb' ? a : b;
            const other = ta.special === 'colorBomb' ? tb : ta;
            const otherPos = ta.special === 'colorBomb' ? b : a;

            // Бомба + радужная: вместе убирают самый частый цвет поля.
            if (other.color === WILD_COLOR)
            {
                bombColors.set(posKey(bombPos), mostFrequentColor(this.grid));

                return { cells: [ bombPos, otherPos ], bombColors };
            }

            bombColors.set(posKey(bombPos), other.color);

            // Комбо «бомба + линия»: все фишки цвета партнёра становятся линиями и срабатывают разом.
            if (other.special === 'row' || other.special === 'col')
            {
                const cells: Pos[] = [ bombPos, otherPos ];

                this.grid.forEach((tile, pos) =>
                {
                    if (tile && tile.special === 'none' && tile.color === other.color)
                    {
                        // id сохраняется — view продолжает узнавать спрайт.
                        const special = this.rng() < 0.5 ? 'row' : 'col';
                        this.grid.set(pos, { id: tile.id, color: tile.color, special });
                        cells.push(pos);
                    }
                });

                return { cells, bombColors };
            }

            return { cells: [ bombPos ], bombColors };
        }

        // Комбо «линия + линия»: крест — ряд и колонка через место обмена,
        // даже если обе линии смотрели в одну сторону (раньше чистился один и тот же ряд).
        if (ta.special !== 'none' && tb.special !== 'none')
        {
            this.grid.set(b, { id: tb.id, color: tb.color, special: 'row' });
            this.grid.set(a, { id: ta.id, color: ta.color, special: 'col' });

            return { cells: [ a, b ], bombColors };
        }

        return null;
    }

    /** Разрешает поле до стабильного состояния, записывая каждый шаг. */
    private resolve (forced: ForcedClear | null, preferred: Pos[]): CascadeStep[]
    {
        const steps: CascadeStep[] = [];

        for (let i = 0; i < MAX_CASCADE_STEPS; i++)
        {
            const isFirst = i === 0;
            const groups = findMatches(this.grid);
            const stepForced = isFirst ? forced : null;

            if (groups.length === 0 && !stepForced)
            {
                break;
            }

            const clear = new Map<string, PlacedTile>();
            const addClear = (pos: Pos): boolean =>
            {
                const key = posKey(pos);
                const tile = this.grid.get(pos);

                if (!tile || clear.has(key))
                {
                    return false;
                }

                clear.set(key, { tile, pos });

                return true;
            };

            // 1. Совпадения и план спецфишек.
            const plans: SpecialPlan[] = [];
            const plannedAt = new Set<string>();

            for (const group of groups)
            {
                for (const pos of group.cells)
                {
                    const wild = this.grid.get(pos)?.color === WILD_COLOR;

                    // Радужная засчитывается цветом ряда, который с ней собрали.
                    if (addClear(pos) && wild)
                    {
                        const entry = clear.get(posKey(pos)) as PlacedTile;
                        clear.set(posKey(pos), { pos, tile: { ...entry.tile, color: group.color } });
                    }
                }

                const plan = planSpecial(group, isFirst ? preferred : []);

                if (plan && !plannedAt.has(posKey(plan.pos)))
                {
                    plans.push(plan);
                    plannedAt.add(posKey(plan.pos));
                }
            }

            stepForced?.cells.forEach(addClear);

            // 2. Цепная реакция спецфишек.
            const activated = this.expandSpecials(clear, stepForced?.bombColors ?? new Map(), addClear);

            // 3. Удаление.
            const cleared = [ ...clear.values() ];

            for (const c of cleared)
            {
                this.grid.set(c.pos, null);
            }

            // 4. Новые спецфишки появляются на месте совпадения.
            const created = plans.map((plan) =>
            {
                const tile = this.factory.create(plan.color, plan.kind);
                this.grid.set(plan.pos, tile);

                return { tile, pos: plan.pos };
            });

            // 5. Гравитация и досыпание.
            const { falls, spawns } = applyGravity(this.grid, this.factory, this.colors, this.rng);

            steps.push({ cleared, activated, created, falls, spawns });
        }

        return steps;
    }

    private expandSpecials (
        clear: Map<string, PlacedTile>,
        bombColors: Map<string, ColorIndex | null>,
        addClear: (pos: Pos) => boolean
    ): ActivatedSpecial[]
    {
        const activated: ActivatedSpecial[] = [];
        const processed = new Set<string>();
        const queue: PlacedTile[] = [ ...clear.values() ].filter((c) => c.tile.special !== 'none');

        while (queue.length > 0)
        {
            const item = queue.shift() as PlacedTile;
            const key = posKey(item.pos);

            if (processed.has(key))
            {
                continue;
            }

            processed.add(key);

            let bombColor: ColorIndex | null = null;

            if (item.tile.special === 'colorBomb')
            {
                bombColor = bombColors.has(key)
                    ? bombColors.get(key) ?? null
                    : mostFrequentColor(this.grid, new Set(clear.keys()));
            }

            const cells = cellsAffectedBySpecial(this.grid, item.pos, item.tile, bombColor);
            activated.push({ tile: item.tile, pos: item.pos, bombColor, cells });

            for (const cell of cells)
            {
                if (addClear(cell))
                {
                    const added = clear.get(posKey(cell)) as PlacedTile;

                    if (added.tile.special !== 'none')
                    {
                        queue.push(added);
                    }
                }
            }
        }

        return activated;
    }
}

function maxTileId (grid?: Grid): number
{
    let max = 0;

    grid?.forEach((tile) =>
    {
        if (tile && tile.id > max)
        {
            max = tile.id;
        }
    });

    return max;
}
