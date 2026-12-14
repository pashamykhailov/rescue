import type { Grid, TileFactory } from './Grid';
import { randomInt } from './rng';
import type { Pos, Rng, Tile } from './types';

/** Перемещение существующей фишки вниз. */
export interface TileMove
{
    readonly tile: Tile;
    readonly from: Pos;
    readonly to: Pos;
}

/** Новая фишка, досыпанная сверху. fromRow < 0 — стартовый ряд над полем (для анимации падения). */
export interface TileSpawn
{
    readonly tile: Tile;
    readonly to: Pos;
    readonly fromRow: number;
}

export interface GravityResult
{
    readonly falls: TileMove[];
    readonly spawns: TileSpawn[];
}

/**
 * Опускает фишки в пустые клетки и досыпает новые сверху.
 * Новые фишки получают случайный цвет из [0, colors).
 */
export function applyGravity (grid: Grid, factory: TileFactory, colors: number, rng: Rng): GravityResult
{
    const falls: TileMove[] = [];
    const spawns: TileSpawn[] = [];

    for (let col = 0; col < grid.cols; col++)
    {
        // Идём снизу вверх: writeRow — куда положить следующую найденную фишку.
        let writeRow = grid.rows - 1;

        for (let row = grid.rows - 1; row >= 0; row--)
        {
            const tile = grid.getAt(row, col);

            if (!tile)
            {
                continue;
            }

            if (row !== writeRow)
            {
                grid.set({ row: writeRow, col }, tile);
                grid.set({ row, col }, null);
                falls.push({ tile, from: { row, col }, to: { row: writeRow, col } });
            }

            writeRow--;
        }

        // Строки 0..writeRow пусты: досыпаем. Все новые фишки колонки стартуют стопкой над полем.
        const emptyCount = writeRow + 1;

        for (let row = writeRow; row >= 0; row--)
        {
            const tile = factory.create(randomInt(rng, colors));
            grid.set({ row, col }, tile);
            spawns.push({ tile, to: { row, col }, fromRow: row - emptyCount });
        }
    }

    return { falls, spawns };
}
