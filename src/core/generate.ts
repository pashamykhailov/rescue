import { Grid, TileFactory } from './Grid';
import type { TileMove } from './gravity';
import { isStablePlayable } from './moves';
import { randomInt, shuffleInPlace } from './rng';
import type { ColorIndex, Pos, Rng, Tile } from './types';
import { WILD_COLOR } from './types';

const MAX_ATTEMPTS = 200;

/** Выбирает цвет так, чтобы не собрать тройку с двумя фишками слева или сверху. */
function pickSafeColor (grid: Grid, row: number, col: number, colors: number, rng: Rng): ColorIndex
{
    const banned = new Set<ColorIndex>();

    if (col >= 2)
    {
        const c1 = grid.matchColorAt(row, col - 1);

        if (c1 !== null && c1 === grid.matchColorAt(row, col - 2))
        {
            banned.add(c1);
        }
    }

    if (row >= 2)
    {
        const c1 = grid.matchColorAt(row - 1, col);

        if (c1 !== null && c1 === grid.matchColorAt(row - 2, col))
        {
            banned.add(c1);
        }
    }

    const allowed: ColorIndex[] = [];

    for (let c = 0; c < colors; c++)
    {
        if (!banned.has(c))
        {
            allowed.push(c);
        }
    }

    return allowed[randomInt(rng, allowed.length)];
}

/**
 * Создаёт стартовое поле: без готовых совпадений и минимум с одним ходом.
 * Требует хотя бы 3 цвета, иначе избежать троек невозможно.
 */
export function createInitialGrid (cols: number, rows: number, colors: number, rng: Rng, factory = new TileFactory()): Grid
{
    if (colors < 3)
    {
        throw new Error('At least 3 colors are required');
    }

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++)
    {
        const grid = new Grid(cols, rows);

        for (let row = 0; row < rows; row++)
        {
            for (let col = 0; col < cols; col++)
            {
                grid.set({ row, col }, factory.create(pickSafeColor(grid, row, col, colors, rng)));
            }
        }

        if (isStablePlayable(grid))
        {
            return grid;
        }
    }

    throw new Error('Could not generate a playable grid');
}

export interface ShuffleResult
{
    /** Куда переехала каждая фишка. Если пришлось перекрасить фишку, в tile лежит её новая версия (тот же id). */
    readonly moves: TileMove[];
    readonly recolored: boolean;
}

/**
 * Перемешивает фишки на поле, пока не получится стабильное играбельное поле.
 * Если перестановками этого не добиться (например, мало фишек каждого цвета), обычные фишки перекрашиваются.
 */
export function shuffleGrid (grid: Grid, colors: number, rng: Rng): ShuffleResult
{
    const entries: { tile: Tile; from: Pos }[] = [];

    grid.forEach((tile, pos) =>
    {
        if (tile)
        {
            entries.push({ tile, from: pos });
        }
    });

    const positions = entries.map((e) => e.from);

    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++)
    {
        const order = shuffleInPlace(entries.slice(), rng);
        order.forEach((e, i) => grid.set(positions[i], e.tile));

        if (isStablePlayable(grid))
        {
            return {
                moves: order.map((e, i) => ({ tile: e.tile, from: e.from, to: positions[i] })),
                recolored: false
            };
        }
    }

    // Запасной путь: перекрашиваем обычные фишки, сохраняя их id и спецфишки.
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++)
    {
        const moves: TileMove[] = [];

        for (const pos of positions)
        {
            grid.set(pos, null);
        }

        entries.forEach((e) =>
        {
            const tile: Tile = e.tile.special === 'none' && e.tile.color !== WILD_COLOR
                ? { id: e.tile.id, color: pickSafeColor(grid, e.from.row, e.from.col, colors, rng), special: 'none' }
                : e.tile;
            grid.set(e.from, tile);
            moves.push({ tile, from: e.from, to: e.from });
        });

        if (isStablePlayable(grid))
        {
            return { moves, recolored: true };
        }
    }

    throw new Error('Could not shuffle the grid into a playable state');
}
