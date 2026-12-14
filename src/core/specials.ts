import type { Grid } from './Grid';
import type { ColorIndex, Pos, Tile } from './types';

/** Самый частый цвет на поле среди обычных и линейных фишек (для бомбы, взорванной не обменом). */
export function mostFrequentColor (grid: Grid, exclude?: ReadonlySet<string>): ColorIndex | null
{
    const counts = new Map<ColorIndex, number>();

    grid.forEach((tile, pos) =>
    {
        if (!tile || tile.special === 'colorBomb' || exclude?.has(`${pos.row},${pos.col}`))
        {
            return;
        }

        counts.set(tile.color, (counts.get(tile.color) ?? 0) + 1);
    });

    let best: ColorIndex | null = null;
    let bestCount = 0;

    // При равенстве берём меньший индекс цвета — результат детерминирован.
    for (const [color, count] of [...counts.entries()].sort((a, b) => a[0] - b[0]))
    {
        if (count > bestCount)
        {
            best = color;
            bestCount = count;
        }
    }

    return best;
}

/**
 * Клетки, которые очищает сработавшая спецфишка.
 * bombColor — цвет, который уберёт цветная бомба; null — бомба ничего не трогает, кроме себя.
 */
export function cellsAffectedBySpecial (grid: Grid, pos: Pos, tile: Tile, bombColor: ColorIndex | null): Pos[]
{
    const cells: Pos[] = [];

    switch (tile.special)
    {
        case 'row':
            for (let col = 0; col < grid.cols; col++)
            {
                cells.push({ row: pos.row, col });
            }
            break;

        case 'col':
            for (let row = 0; row < grid.rows; row++)
            {
                cells.push({ row, col: pos.col });
            }
            break;

        case 'colorBomb':
            cells.push(pos);

            if (bombColor !== null)
            {
                grid.forEach((other, otherPos) =>
                {
                    if (other && other.special !== 'colorBomb' && other.color === bombColor)
                    {
                        cells.push(otherPos);
                    }
                });
            }
            break;

        case 'none':
            cells.push(pos);
            break;
    }

    return cells;
}
