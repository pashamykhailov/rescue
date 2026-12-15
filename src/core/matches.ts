import type { Grid } from './Grid';
import type { ColorIndex, Pos, SpecialKind } from './types';
import { posKey, WILD_COLOR } from './types';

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

/**
 * Линии из 3+ вдоль одного ряда или колонки. Радужная фишка подходит к любому цвету, поэтому может
 * закончить одну линию и начать следующую (красная, красная, радужная, синяя, синяя — две линии).
 */
function scanLine (length: number, colorAt: (i: number) => ColorIndex | null, cellAt: (i: number) => Pos, orientation: 'h' | 'v', out: Run[]): void
{
    let start = 0;

    while (start < length)
    {
        let color: ColorIndex | null = null;
        let end = start;
        // Начало хвоста из радужных: с него может пойти линия следующего цвета.
        let wildTail = -1;

        for (; end < length; end++)
        {
            const c = colorAt(end);

            if (c === WILD_COLOR)
            {
                wildTail = wildTail < 0 ? end : wildTail;
                continue;
            }

            if (c === null || (color !== null && c !== color))
            {
                break;
            }

            color = c;
            wildTail = -1;
        }

        if (color !== null && end - start >= MIN_MATCH)
        {
            const cells: Pos[] = [];

            for (let i = start; i < end; i++)
            {
                cells.push(cellAt(i));
            }

            out.push({ cells, orientation, color });
        }

        const next = wildTail > start && end < length && colorAt(end) !== null ? wildTail : end;
        start = Math.max(next, start + 1);
    }
}

/** Ищет все горизонтальные и вертикальные линии из 3+ фишек одного цвета. */
export function findRuns (grid: Grid): Run[]
{
    const runs: Run[] = [];

    for (let row = 0; row < grid.rows; row++)
    {
        scanLine(grid.cols, (col) => grid.matchColorAt(row, col), (col) => ({ row, col }), 'h', runs);
    }

    for (let col = 0; col < grid.cols; col++)
    {
        scanLine(grid.rows, (row) => grid.matchColorAt(row, col), (row) => ({ row, col }), 'v', runs);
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

    // Линии одного цвета, делящие клетку, попадают в одну группу (радужная может быть в двух группах разных цветов).
    const owner = new Map<string, number>();

    runs.forEach((run, i) =>
    {
        for (const cell of run.cells)
        {
            const key = `${posKey(cell)}:${run.color}`;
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
