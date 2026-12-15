import type { Grid } from './Grid';
import { hasMatches } from './matches';
import type { ColorIndex, Pos } from './types';
import { areAdjacent, WILD_COLOR } from './types';

export interface Move
{
    readonly a: Pos;
    readonly b: Pos;
}

/**
 * Допустим ли обмен двух клеток:
 * - клетки соседние и обе заняты;
 * - либо одна из фишек — цветная бомба, либо обе — спецфишки,
 *   либо после обмена на поле появляется совпадение.
 */
export function isValidSwap (grid: Grid, a: Pos, b: Pos): boolean
{
    if (!grid.inBounds(a) || !grid.inBounds(b) || !areAdjacent(a, b))
    {
        return false;
    }

    const ta = grid.get(a);
    const tb = grid.get(b);

    if (!ta || !tb)
    {
        return false;
    }

    if (ta.special === 'colorBomb' || tb.special === 'colorBomb')
    {
        return true;
    }

    if (ta.special !== 'none' && tb.special !== 'none')
    {
        return true;
    }

    grid.swap(a, b);
    const ok = createsMatchAround(grid, a) || createsMatchAround(grid, b);
    grid.swap(a, b);

    return ok;
}

/** Быстрая локальная проверка: есть ли линия из 3+, проходящая через клетку p. */
function createsMatchAround (grid: Grid, p: Pos): boolean
{
    const own = grid.matchColorAt(p.row, p.col);

    if (own === null)
    {
        return false;
    }

    if (own !== WILD_COLOR)
    {
        return lineThrough(grid, p, own);
    }

    // Радужная подходит к цвету любого из соседей.
    return [ [ 0, -1 ], [ 0, 1 ], [ -1, 0 ], [ 1, 0 ] ].some(([ dr, dc ]) =>
    {
        const color = grid.matchColorAt(p.row + dr, p.col + dc);

        return color !== null && color !== WILD_COLOR && lineThrough(grid, p, color);
    });
}

/** Есть ли линия из 3+ цвета color через клетку p (радужные фишки считаются этим цветом). */
function lineThrough (grid: Grid, p: Pos, color: ColorIndex): boolean
{
    const fits = (r: number, c: number): boolean =>
    {
        const at = grid.matchColorAt(r, c);

        return at === color || at === WILD_COLOR;
    };

    const count = (dr: number, dc: number): number =>
    {
        let n = 0;
        let r = p.row + dr;
        let c = p.col + dc;

        while (fits(r, c))
        {
            n++;
            r += dr;
            c += dc;
        }

        return n;
    };

    return 1 + count(0, -1) + count(0, 1) >= 3 || 1 + count(-1, 0) + count(1, 0) >= 3;
}

/** Все допустимые ходы на поле (каждая пара — один раз). */
export function findPossibleMoves (grid: Grid): Move[]
{
    const moves: Move[] = [];

    for (let row = 0; row < grid.rows; row++)
    {
        for (let col = 0; col < grid.cols; col++)
        {
            const a = { row, col };
            const right = { row, col: col + 1 };
            const down = { row: row + 1, col };

            if (isValidSwap(grid, a, right))
            {
                moves.push({ a, b: right });
            }

            if (isValidSwap(grid, a, down))
            {
                moves.push({ a, b: down });
            }
        }
    }

    return moves;
}

/** Есть ли хотя бы один ход. Останавливается на первом найденном. */
export function hasAnyMove (grid: Grid): boolean
{
    for (let row = 0; row < grid.rows; row++)
    {
        for (let col = 0; col < grid.cols; col++)
        {
            const a = { row, col };

            if (isValidSwap(grid, a, { row, col: col + 1 }) || isValidSwap(grid, a, { row: row + 1, col }))
            {
                return true;
            }
        }
    }

    return false;
}

/** Стабильное поле: нет готовых совпадений и есть хотя бы один ход. */
export function isStablePlayable (grid: Grid): boolean
{
    return !hasMatches(grid) && hasAnyMove(grid);
}

/** Ход, который собирает линию нужного цвета: фишка from переезжает в to; cells — все её участники до обмена. */
export interface CollectMove
{
    readonly from: Pos;
    readonly to: Pos;
    readonly cells: readonly Pos[];
}

/** Самый нижний такой ход (для урока на первом уровне: сверху место облачку Лапкинса) или null. */
export function findCollectMove (grid: Grid, color: ColorIndex): CollectMove | null
{
    for (const { a, b } of findPossibleMoves(grid).reverse())
    {
        for (const [ from, to ] of [ [ a, b ], [ b, a ] ])
        {
            if (grid.matchColorAt(from.row, from.col) !== color || grid.matchColorAt(to.row, to.col) === color)
            {
                continue;
            }

            for (const [ dr, dc ] of [ [ 0, 1 ], [ 1, 0 ] ])
            {
                const line: Pos[] = [];

                for (const s of [ -1, 1 ])
                {
                    for (let i = 1; ; i++)
                    {
                        const p = { row: to.row + dr * s * i, col: to.col + dc * s * i };

                        if ((p.row === from.row && p.col === from.col) || grid.matchColorAt(p.row, p.col) !== color)
                        {
                            break;
                        }

                        line.push(p);
                    }
                }

                if (line.length >= 2)
                {
                    return { from, to, cells: [ from, to, ...line ] };
                }
            }
        }
    }

    return null;
}
