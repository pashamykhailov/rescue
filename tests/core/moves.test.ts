import { describe, expect, it } from 'vitest';
import { createInitialGrid, shuffleGrid } from '../../src/core/generate';
import { Grid } from '../../src/core/Grid';
import { hasMatches } from '../../src/core/matches';
import { findPossibleMoves, hasAnyMove, isStablePlayable, isValidSwap } from '../../src/core/moves';
import { createSeededRng } from '../../src/core/rng';

// Поле без ходов: шахматный узор из 4 цветов не даёт тройку ни одним обменом.
const DEADLOCK = [
    [ 0, 1, 2, 3 ],
    [ 2, 3, 0, 1 ],
    [ 0, 1, 2, 3 ],
    [ 2, 3, 0, 1 ]
];

describe('isValidSwap', () =>
{
    const grid = Grid.fromLayout([
        [ 0, 1, 0, 0 ],
        [ 2, 3, 2, 3 ],
        [ 3, 2, 3, 2 ]
    ]);

    it('разрешает обмен, который создаёт совпадение', () =>
    {
        expect(isValidSwap(grid, { row: 0, col: 0 }, { row: 0, col: 1 })).toBe(true);
    });

    it('запрещает обмен без совпадения', () =>
    {
        expect(isValidSwap(grid, { row: 1, col: 0 }, { row: 2, col: 0 })).toBe(false);
    });

    it('запрещает обмен несоседних клеток и выход за поле', () =>
    {
        expect(isValidSwap(grid, { row: 0, col: 0 }, { row: 0, col: 2 })).toBe(false);
        expect(isValidSwap(grid, { row: 0, col: 0 }, { row: 1, col: 1 })).toBe(false);
        expect(isValidSwap(grid, { row: 0, col: 3 }, { row: 0, col: 4 })).toBe(false);
    });

    it('не меняет поле при проверке', () =>
    {
        const before = grid.toLayout();
        isValidSwap(grid, { row: 0, col: 0 }, { row: 0, col: 1 });
        expect(grid.toLayout()).toEqual(before);
    });

    it('обмен с цветной бомбой всегда допустим', () =>
    {
        const g = Grid.fromLayout([ ...DEADLOCK.slice(0, 3), [ 'B', 3, 0, 1 ] ]);
        expect(isValidSwap(g, { row: 3, col: 0 }, { row: 3, col: 1 })).toBe(true);
    });

    it('обмен двух спецфишек всегда допустим', () =>
    {
        const g = Grid.fromLayout([ ...DEADLOCK.slice(0, 3), [ 'R2', 'C3', 0, 1 ] ]);
        expect(isValidSwap(g, { row: 3, col: 0 }, { row: 3, col: 1 })).toBe(true);
    });
});

describe('hasAnyMove / findPossibleMoves', () =>
{
    it('распознаёт поле без ходов', () =>
    {
        const grid = Grid.fromLayout(DEADLOCK);

        expect(hasMatches(grid)).toBe(false);
        expect(hasAnyMove(grid)).toBe(false);
        expect(findPossibleMoves(grid)).toEqual([]);
    });

    it('находит ход, когда он есть', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 0, 1, 0 ],
            [ 2, 3, 2, 3 ],
            [ 3, 2, 3, 2 ]
        ]);

        expect(hasAnyMove(grid)).toBe(true);
        expect(findPossibleMoves(grid)).toContainEqual({ a: { row: 0, col: 2 }, b: { row: 0, col: 3 } });
    });
});

describe('shuffleGrid', () =>
{
    it('перемешивает поле без ходов в играбельное и сохраняет набор фишек', () =>
    {
        // 6x6, 4 цвета по 9 фишек: перестановкой можно получить ход.
        const layout = [
            [ 0, 1, 2, 3, 0, 1 ],
            [ 2, 3, 0, 1, 2, 3 ],
            [ 0, 1, 2, 3, 0, 1 ],
            [ 2, 3, 0, 1, 2, 3 ],
            [ 0, 1, 2, 3, 0, 1 ],
            [ 2, 3, 0, 1, 2, 3 ]
        ];
        const grid = Grid.fromLayout(layout);
        expect(hasAnyMove(grid)).toBe(false);

        const idsBefore: number[] = [];
        grid.forEach((t) => idsBefore.push(t!.id));

        const result = shuffleGrid(grid, 4, createSeededRng(42));

        expect(isStablePlayable(grid)).toBe(true);
        expect(result.recolored).toBe(false);

        const idsAfter: number[] = [];
        grid.forEach((t) => idsAfter.push(t!.id));
        expect(idsAfter.sort()).toEqual(idsBefore.sort());

        // Каждое перемещение указывает реальное новое место фишки.
        for (const move of result.moves)
        {
            expect(grid.get(move.to)).toBe(move.tile);
        }
    });

    it('приводит к играбельному состоянию даже маленькое поле 3x3 без ходов', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 1, 2 ],
            [ 1, 2, 0 ],
            [ 2, 0, 1 ]
        ]);
        expect(hasAnyMove(grid)).toBe(false);

        const result = shuffleGrid(grid, 3, createSeededRng(5));

        expect(isStablePlayable(grid)).toBe(true);
        expect(result.moves).toHaveLength(9);
    });

    it('перекрашивает фишки, если перестановкой ход получить нельзя', () =>
    {
        // Каждого цвета не больше двух фишек — тройку не собрать никакой перестановкой.
        const grid = Grid.fromLayout([
            [ 0, 1, 2 ],
            [ 3, 4, 0 ],
            [ 1, 2, 3 ]
        ]);
        const ids: number[] = [];
        grid.forEach((t) => ids.push(t!.id));

        const result = shuffleGrid(grid, 5, createSeededRng(11));

        expect(result.recolored).toBe(true);
        expect(isStablePlayable(grid)).toBe(true);

        // id фишек сохраняются, чтобы view мог перекрасить те же спрайты.
        const after: number[] = [];
        grid.forEach((t) => after.push(t!.id));
        expect(after).toEqual(ids);
    });
});

describe('createInitialGrid', () =>
{
    it('создаёт поле 7x8 без готовых совпадений и с ходом (на многих зёрнах)', () =>
    {
        for (let seed = 1; seed <= 200; seed++)
        {
            const grid = createInitialGrid(7, 8, 5, createSeededRng(seed));

            expect(grid.cols).toBe(7);
            expect(grid.rows).toBe(8);
            expect(hasMatches(grid)).toBe(false);
            expect(hasAnyMove(grid)).toBe(true);
            grid.forEach((t) =>
            {
                expect(t).not.toBeNull();
                expect(t!.special).toBe('none');
                expect(t!.color).toBeLessThan(5);
            });
        }
    });

    it('одинаковое зерно даёт одинаковое поле', () =>
    {
        const a = createInitialGrid(7, 8, 5, createSeededRng(9)).toLayout();
        const b = createInitialGrid(7, 8, 5, createSeededRng(9)).toLayout();
        expect(a).toEqual(b);
    });
});
