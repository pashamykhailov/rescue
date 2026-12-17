import { describe, expect, it } from 'vitest';
import { Board, createSeededRng, findMatches, findPossibleMoves, Grid, hasMatches, isValidSwap, mostFrequentColor, shuffleGrid, SURPRISE_RULES, SurpriseDirector, ThreatMeter, WILD_COLOR } from '../../src/core';

const W = WILD_COLOR;
const boardOf = (layout: (number | string)[][], seed = 1): Board =>
{
    const grid = Grid.fromLayout(layout);

    return new Board({ cols: grid.cols, rows: grid.rows, colors: 5, rng: createSeededRng(seed), grid });
};
/** Поле без готовых рядов, на котором есть ходы. */
const PLAIN = [
    [ 0, 1, 2, 3, 4 ],
    [ 1, 0, 3, 4, 2 ],
    [ 0, 2, 1, 3, 0 ],
    [ 2, 0, 4, 1, 3 ],
    [ 3, 4, 2, 0, 1 ]
];

describe('радужная фишка', () =>
{
    it('подходит к любому цвету', () =>
    {
        expect(hasMatches(Grid.fromLayout([ [ 1, W, 1 ], [ 0, 2, 3 ], [ 2, 3, 0 ] ]))).toBe(true);
        expect(hasMatches(Grid.fromLayout([ [ 1, W, 2 ], [ 0, 2, 3 ], [ 2, 3, 0 ] ]))).toBe(false);
    });

    it('может закончить один ряд и начать другой', () =>
    {
        const groups = findMatches(Grid.fromLayout([ [ 1, 1, W, 2, 2 ], [ 0, 3, 4, 3, 0 ], [ 3, 0, 3, 0, 4 ] ]));
        expect(groups.map((g) => [ g.color, g.cells.length ])).toEqual([ [ 1, 3 ], [ 2, 3 ] ]);
    });

    it('ход с радужной допустим, а в собранном ряду она считается цветом ряда', () =>
    {
        const board = boardOf([ [ 1, 1, 3, 4 ], [ 0, 2, W, 3 ], [ 2, 3, 0, 4 ] ]);
        expect(isValidSwap(board.grid, { row: 0, col: 2 }, { row: 1, col: 2 })).toBe(true);
        const result = board.trySwap({ row: 0, col: 2 }, { row: 1, col: 2 });
        expect(result.valid && result.steps[0].cleared.filter((c) => c.tile.color === 1).length).toBe(3);
    });

    it('с бомбой убирает самый частый цвет; сама в счёт цветов не идёт', () =>
    {
        const layout = [ [ 1, 'B', W, 1 ], [ 0, 2, 1, 3 ], [ 2, 3, 0, 1 ] ];
        expect(mostFrequentColor(Grid.fromLayout(layout))).toBe(1);
        const result = boardOf(layout).trySwap({ row: 0, col: 1 }, { row: 0, col: 2 });
        expect(result.valid && result.steps[0].cleared.filter((c) => c.tile.color === 1).length).toBe(4);
    });

    it('не превращается там, где сразу собрался бы ряд, и переживает перемешивание', () =>
    {
        const board = boardOf([ [ 1, 0, 1, 3, 4 ], ...PLAIN.slice(1) ]);
        expect(board.makeWild({ row: 0, col: 1 })).toBe(false);
        expect(board.grid.getAt(0, 1)?.color).toBe(0);
        const plain = boardOf(PLAIN);
        expect(plain.makeWild({ row: 0, col: 4 })).toBe(true);
        shuffleGrid(plain.grid, 5, createSeededRng(3));
        expect(plain.grid.toLayout().flat().filter((c) => c === W)).toHaveLength(1);
    });
});

describe('SurpriseDirector', () =>
{
    const at = (levelId: number, board: Board, sec: number): SurpriseDirector =>
    {
        const d = new SurpriseDirector(levelId, createSeededRng(5));
        d.tick(sec);
        d.drop(board);

        return d;
    };

    it('до третьего уровня сюрпризов нет, новые приходят первыми на своём уровне', () =>
    {
        expect(at(2, boardOf(PLAIN), 1000).bonus).toBeNull();
        expect(at(3, boardOf(PLAIN), 30).bonus?.kind).toBe('helper');
        expect(at(10, boardOf(PLAIN), 30).prank).toBeNull();

        for (const [ level, kind ] of [ [ 11, 'leak' ], [ 16, 'sticky' ], [ 21, 'bully' ] ] as const)
        {
            expect(at(level, boardOf(PLAIN), 30).prank?.kind).toBe(kind);
        }

        const six = at(6, boardOf(PLAIN), 30);
        expect(six.bonus?.kind).toBe('rainbow');
    });

    it('на поле не больше одного бонуса и одной шалости', () =>
    {
        const board = boardOf(PLAIN);
        const d = at(21, board, 100);
        d.tick(0.1);
        expect(d.drop(board)).toEqual([]);
        expect(d.bonus?.id).not.toBe(d.prank?.id);
    });

    const collected = (board: Board, id: number) =>
    {
        const pos = board.find(id)!;

        return { cleared: [ { tile: board.grid.get(pos)!, pos } ], activated: [], created: [], falls: [], spawns: [] };
    };

    it('помощник останавливает угрозу на вспышку, выход и 6 секунд', () =>
    {
        const board = boardOf(PLAIN);
        const d = at(3, board, 30);
        d.collect(collected(board, d.bonus!.id));
        expect(d.frozen).toBeCloseTo(8.6);
        expect(d.tick(3).live).toBe(0);
        expect(d.tick(6).live).toBeCloseTo(0.4);
        expect(d.bonus).toBeNull();
    });

    it('протечка проливается через 8 секунд, но ждёт конца хода', () =>
    {
        const board = boardOf(PLAIN);
        const d = at(11, board, 30);
        expect(d.tick(7.9).event).toBeNull();
        expect(d.tick(1, true).event).toBeNull();
        expect(d.tick(0.1).event?.type).toBe('spill');
        expect(d.prank).toBeNull();
        const meter = new ThreatMeter({ startThreat: 0.95, risePerSec: 0, reliefPerTile: 0.01 });
        expect(meter.raise(SURPRISE_RULES.leakThreat, SURPRISE_RULES.leakCeiling)).toBeCloseTo(0.97);
        expect(new ThreatMeter({ startThreat: 0.99, risePerSec: 0, reliefPerTile: 0.01 }).raise(0.05, 0.97)).toBeCloseTo(0.99);
    });

    it('липучку нельзя двигать; она отлипает, когда рядом собрали ряд', () =>
    {
        const board = boardOf(PLAIN);
        const d = at(16, board, 30);
        const pos = board.find(d.prank!.id)!;
        expect(d.isStuck(board, pos)).toBe(true);
        const step = (row: number, col: number) => [ { cleared: [ { tile: board.grid.getAt(row, col)!, pos: { row, col } } ], activated: [], created: [], falls: [], spawns: [] } ];
        expect(d.release(board, step(4, pos.col === 0 ? 4 : 0), false)).toBeNull();
        expect(d.release(board, step(pos.row + 1, pos.col), false)?.kind).toBe('sticky');
        expect(d.isStuck(board, pos)).toBe(false);
    });

    it('хулиган меняется с соседом, не собирая ряд и оставляя ходы', () =>
    {
        for (let seed = 1; seed <= 20; seed++)
        {
            const board = new Board({ cols: 7, rows: 8, colors: 4, rng: createSeededRng(seed) });
            const d = new SurpriseDirector(21, createSeededRng(seed));
            d.tick(30);
            d.drop(board);
            const id = d.prank!.id;
            expect(d.tick(5.1).event).toEqual({ type: 'bully', id });
            const swap = d.bullySwap(board);
            expect(hasMatches(board.grid)).toBe(false);
            expect(findPossibleMoves(board.grid).length).toBeGreaterThan(0);
            expect(swap === null || board.grid.get(swap.b)?.id === id).toBe(true);
        }
    });
});
