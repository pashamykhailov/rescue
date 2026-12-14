import { describe, expect, it } from 'vitest';
import { Grid } from '../../src/core/Grid';
import { findMatches, findRuns, hasMatches, planSpecial } from '../../src/core/matches';
import { posKey } from '../../src/core/types';

const keys = (cells: { row: number; col: number }[]) => cells.map(posKey).sort();

describe('findRuns / findMatches', () =>
{
    it('не находит совпадений на поле без троек', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 1, 0 ],
            [ 1, 0, 1 ],
            [ 0, 1, 0 ]
        ]);

        expect(findRuns(grid)).toEqual([]);
        expect(hasMatches(grid)).toBe(false);
    });

    it('находит горизонтальную тройку', () =>
    {
        const grid = Grid.fromLayout([
            [ 2, 2, 2, 1 ],
            [ 0, 1, 0, 0 ],
            [ 1, 0, 1, 1 ]
        ]);

        const groups = findMatches(grid);

        expect(groups).toHaveLength(1);
        expect(groups[0].color).toBe(2);
        expect(keys(groups[0].cells)).toEqual([ '0,0', '0,1', '0,2' ]);
        expect(groups[0].runs[0].orientation).toBe('h');
    });

    it('находит вертикальную четвёрку у края поля', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 1, 3 ],
            [ 1, 0, 3 ],
            [ 0, 1, 3 ],
            [ 1, 0, 3 ]
        ]);

        const groups = findMatches(grid);

        expect(groups).toHaveLength(1);
        expect(groups[0].cells).toHaveLength(4);
        expect(groups[0].runs[0].orientation).toBe('v');
    });

    it('объединяет пересекающиеся линии (L-форма) в одну группу', () =>
    {
        const grid = Grid.fromLayout([
            [ 4, 0, 1 ],
            [ 4, 1, 0 ],
            [ 4, 4, 4 ]
        ]);

        const groups = findMatches(grid);

        expect(groups).toHaveLength(1);
        expect(groups[0].cells).toHaveLength(5);
        expect(groups[0].runs).toHaveLength(2);
    });

    it('не объединяет соседние, но не пересекающиеся линии разного цвета', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 0, 0 ],
            [ 1, 1, 1 ],
            [ 0, 1, 0 ]
        ]);

        expect(findMatches(grid)).toHaveLength(2);
    });

    it('игнорирует цветные бомбы и пустые клетки', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 'B', 0, 0 ],
            [ 1, '.', 1, 2 ],
            [ 2, 1, 2, 1 ]
        ]);

        expect(hasMatches(grid)).toBe(false);
    });

    it('линейные спецфишки участвуют в совпадении по своему цвету', () =>
    {
        const grid = Grid.fromLayout([
            [ 1, 'R1', 1 ],
            [ 0, 2, 0 ],
            [ 2, 0, 2 ]
        ]);

        expect(findMatches(grid)[0].cells).toHaveLength(3);
    });
});

describe('planSpecial', () =>
{
    it('тройка не создаёт спецфишку', () =>
    {
        const grid = Grid.fromLayout([
            [ 2, 2, 2 ],
            [ 0, 1, 0 ],
            [ 1, 0, 1 ]
        ]);

        expect(planSpecial(findMatches(grid)[0])).toBeNull();
    });

    it('горизонтальная четвёрка создаёт фишку очистки ряда в клетке хода', () =>
    {
        const grid = Grid.fromLayout([
            [ 3, 3, 3, 3 ],
            [ 0, 1, 0, 1 ],
            [ 1, 0, 1, 0 ]
        ]);

        const plan = planSpecial(findMatches(grid)[0], [ { row: 0, col: 2 } ]);

        expect(plan).toEqual({ pos: { row: 0, col: 2 }, kind: 'row', color: 3 });
    });

    it('вертикальная четвёрка создаёт фишку очистки колонки', () =>
    {
        const grid = Grid.fromLayout([
            [ 1, 0, 2 ],
            [ 1, 2, 0 ],
            [ 1, 0, 2 ],
            [ 1, 2, 0 ]
        ]);

        const plan = planSpecial(findMatches(grid)[0]);

        expect(plan?.kind).toBe('col');
        expect(plan?.color).toBe(1);
    });

    it('пятёрка в линию создаёт цветную бомбу без цвета', () =>
    {
        const grid = Grid.fromLayout([
            [ 4, 4, 4, 4, 4 ],
            [ 0, 1, 0, 1, 0 ],
            [ 1, 0, 1, 0, 1 ]
        ]);

        const plan = planSpecial(findMatches(grid)[0]);

        expect(plan?.kind).toBe('colorBomb');
        expect(plan?.color).toBe(-1);
        expect(plan?.pos).toEqual({ row: 0, col: 2 });
    });

    it('L-форма из двух троек не создаёт спецфишку', () =>
    {
        const grid = Grid.fromLayout([
            [ 4, 0, 1 ],
            [ 4, 1, 0 ],
            [ 4, 4, 4 ]
        ]);

        expect(planSpecial(findMatches(grid)[0])).toBeNull();
    });
});
