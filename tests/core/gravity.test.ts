import { describe, expect, it } from 'vitest';
import { applyGravity } from '../../src/core/gravity';
import { Grid, TileFactory } from '../../src/core/Grid';
import { createSeededRng } from '../../src/core/rng';

describe('applyGravity', () =>
{
    it('опускает фишки в пустые клетки, сохраняя их порядок', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 1, 2 ],
            [ '.', 1, 2 ],
            [ 3, '.', 2 ],
            [ '.', '.', 2 ]
        ]);

        const top = grid.getAt(0, 0);
        const mid = grid.getAt(2, 0);

        const result = applyGravity(grid, new TileFactory(1000), 5, createSeededRng(1));

        // Колонка 0: две фишки опустились на дно в прежнем порядке.
        expect(grid.getAt(3, 0)).toBe(mid);
        expect(grid.getAt(2, 0)).toBe(top);

        // Падения описаны с исходной и целевой позицией.
        expect(result.falls).toContainEqual({ tile: mid, from: { row: 2, col: 0 }, to: { row: 3, col: 0 } });
        expect(result.falls).toContainEqual({ tile: top, from: { row: 0, col: 0 }, to: { row: 2, col: 0 } });

        // Колонка 2 была полной — в ней ничего не падает.
        expect(result.falls.filter((f) => f.from.col === 2)).toHaveLength(0);
    });

    it('досыпает новые фишки сверху так, что пустых клеток не остаётся', () =>
    {
        const grid = Grid.fromLayout([
            [ '.', 1, '.' ],
            [ '.', 1, 2 ],
            [ 3, '.', 2 ]
        ]);

        const result = applyGravity(grid, new TileFactory(1000), 4, createSeededRng(7));

        grid.forEach((tile) => expect(tile).not.toBeNull());
        expect(result.spawns).toHaveLength(4);

        for (const spawn of result.spawns)
        {
            expect(spawn.tile.id).toBeGreaterThanOrEqual(1000);
            expect(spawn.tile.special).toBe('none');
            expect(spawn.tile.color).toBeGreaterThanOrEqual(0);
            expect(spawn.tile.color).toBeLessThan(4);
            // Стартовая позиция — над полем.
            expect(spawn.fromRow).toBeLessThan(0);
            expect(grid.get(spawn.to)).toBe(spawn.tile);
        }
    });

    it('новые фишки колонки стартуют стопкой над полем', () =>
    {
        const grid = Grid.fromLayout([
            [ '.', 0, 1 ],
            [ '.', 1, 0 ],
            [ '.', 0, 1 ]
        ]);

        const result = applyGravity(grid, new TileFactory(1), 5, createSeededRng(3));
        const fromRows = result.spawns.filter((s) => s.to.col === 0).map((s) => [ s.to.row, s.fromRow ]);

        expect(fromRows.sort((a, b) => a[0] - b[0])).toEqual([ [ 0, -3 ], [ 1, -2 ], [ 2, -1 ] ]);
    });

    it('ничего не делает с полным полем', () =>
    {
        const grid = Grid.fromLayout([
            [ 0, 1 ],
            [ 1, 0 ],
            [ 0, 1 ]
        ].map((r) => [ ...r, 2 ]));

        const result = applyGravity(grid, new TileFactory(), 5, createSeededRng(1));

        expect(result.falls).toEqual([]);
        expect(result.spawns).toEqual([]);
    });
});
