import type { Grid } from './Grid';
import type { ColorIndex, Pos, SpecialKind } from './types';
import { posKey } from './types';

/** Минимальная длина совпадения. */
export const MIN_MATCH = 3;

/** Непрерывная линия одного цвета длиной от MIN_MATCH. */
export interface Run
{
    readonly cells: Pos[];
    readonly orientation: 'h' | 'v';
    readonly color: ColorIndex;
}

/** Группа совпадения: линии одного цвета, имеющие общие клетки (L- и T-формы объединяются). */
export interface MatchGroup
{
    readonly color: ColorIndex;
    readonly cells: Pos[];
    readonly runs: Run[];
}

/** Ищет все горизонтальные и вертикальные линии из 3+ фишек одного цвета. */
export function findRuns (grid: Grid): Run[]
{
    const runs: Run[] = [];

    for (let row = 0; row < grid.rows; row++)
    {
        let start = 0;

        for (let col = 1; col <= grid.cols; col++)
        {
            const startColor = grid.matchColorAt(row, start);
            const same = col < grid.cols && startColor !== null && grid.matchColorAt(row, col) === startColor;

            if (!same)
            {
                if (startColor !== null && col - start >= MIN_MATCH)
                {
                    const cells: Pos[] = [];

                    for (let c = start; c < col; c++)
                    {
                        cells.push({ row, col: c });
                    }

                    runs.push({ cells, orientation: 'h', color: startColor });
                }

                start = col;
            }
        }
    }

    for (let col = 0; col < grid.cols; col++)
    {
        let start = 0;

        for (let row = 1; row <= grid.rows; row++)
        {
            const startColor = grid.matchColorAt(start, col);
            const same = row < grid.rows && startColor !== null && grid.matchColorAt(row, col) === startColor;

            if (!same)
            {
                if (startColor !== null && row - start >= MIN_MATCH)
                {
                    const cells: Pos[] = [];

                    for (let r = start; r < row; r++)
                    {
                        cells.push({ row: r, col });
                    }

                    runs.push({ cells, orientation: 'v', color: startColor });
                }

                start = row;
            }
        }
    }

    return runs;
}

/** Ищет совпадения и объединяет пересекающиеся линии в группы. */
export function findMatches (grid: Grid): MatchGroup[]
{
    const runs = findRuns(grid);
    const parent = runs.map((_, i) => i);

    const find = (i: number): number =>
    {
        while (parent[i] !== i)
        {
            parent[i] = parent[parent[i]];
            i = parent[i];
        }

        return i;
    };

    // Линии, делящие клетку, попадают в одну группу.
    const owner = new Map<string, number>();

    runs.forEach((run, i) =>
    {
        for (const cell of run.cells)
        {
            const key = posKey(cell);
            const other = owner.get(key);

            if (other === undefined)
            {
                owner.set(key, i);
            }
            else
            {
                parent[find(i)] = find(other);
            }
        }
    });

    const byRoot = new Map<number, Run[]>();

    runs.forEach((run, i) =>
    {
        const root = find(i);
        const list = byRoot.get(root) ?? [];
        list.push(run);
        byRoot.set(root, list);
    });

    const groups: MatchGroup[] = [];

    for (const groupRuns of byRoot.values())
    {
        const seen = new Set<string>();
        const cells: Pos[] = [];

        for (const run of groupRuns)
        {
            for (const cell of run.cells)
            {
                const key = posKey(cell);

                if (!seen.has(key))
                {
                    seen.add(key);
                    cells.push(cell);
                }
            }
        }

        groups.push({ color: groupRuns[0].color, cells, runs: groupRuns });
    }

    return groups;
}

/** Есть ли на поле хотя бы одно совпадение. */
export function hasMatches (grid: Grid): boolean
{
    return findRuns(grid).length > 0;
}

export interface SpecialPlan
{
    readonly pos: Pos;
    readonly kind: Exclude<SpecialKind, 'none'>;
    readonly color: ColorIndex;
}

/**
 * Решает, какую спецфишку даёт группа:
 * - линия из 5+ — цветная бомба;
 * - линия из 4 — линейная фишка (горизонтальная линия -> очищает ряд, вертикальная -> колонку);
 * - иначе (3 в ряд, L/T из троек) — ничего.
 *
 * Спецфишка появляется в клетке, куда игрок передвинул фишку (если она в группе),
 * иначе — в середине самой длинной линии.
 */
export function planSpecial (group: MatchGroup, preferred: readonly Pos[] = []): SpecialPlan | null
{
    let longest = group.runs[0];

    for (const run of group.runs)
    {
        if (run.cells.length > longest.cells.length)
        {
            longest = run;
        }
    }

    const length = longest.cells.length;

    if (length < 4)
    {
        return null;
    }

    const kind: SpecialPlan['kind'] = length >= 5 ? 'colorBomb' : longest.orientation === 'h' ? 'row' : 'col';

    const groupKeys = new Set(group.cells.map(posKey));
    const preferredInGroup = preferred.find((p) => groupKeys.has(posKey(p)));
    const pos = preferredInGroup ?? longest.cells[Math.floor((length - 1) / 2)];

    return { pos, kind, color: kind === 'colorBomb' ? -1 : group.color };
}
