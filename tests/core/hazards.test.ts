import { describe, expect, it } from 'vitest';
import { Board, createSeededRng, findMatches, findPossibleMoves, HAZARD_MAKERS, HAZARD_OF, HAZARD_RULES, HazardDirector, stepOf } from '../../src/core';
import type { CascadeStep, Pos } from '../../src/core';
import type { WorldId } from '../../src/core/chapters';

const makeBoard = (seed = 1): Board => new Board({ cols: 7, rows: 8, colors: 5, rng: createSeededRng(seed) });
const make = (world: WorldId, level = 20, seed = 3): HazardDirector => new HazardDirector(world, level, createSeededRng(seed));
/** Ход «собрали фишки в этих клетках». */
const cleared = (...cells: Pos[]): CascadeStep[] => [ { cleared: cells.map((pos) => ({ pos, tile: { id: 0, color: 0, special: 'none' } })), activated: [], created: [], falls: [], spawns: [] } ];

/** Держать угрозу sec секунд. */
function hold (d: HazardDirector, board: Board, threat: number, sec: number): void
{
    for (let t = 0; t < sec; t += 0.1)
    {
        d.tick(0.1, threat, board, false);
    }
}

describe('stepOf', () =>
{
    const steps = [ [ 0.4, 1 ], [ 0.6, 2 ] ] as const;

    it('ступень растёт с порога и уходит чуть ниже него', () =>
    {
        expect(stepOf(0.39, steps, 0, 0.03)).toBe(0);
        expect(stepOf(0.4, steps, 0, 0.03)).toBe(1);
        expect(stepOf(0.38, steps, 1, 0.03)).toBe(1);
        expect(stepOf(0.36, steps, 1, 0.03)).toBe(0);
        expect(stepOf(0.65, steps, 0, 0.03)).toBe(2);
    });
});

describe('реестр бед', () =>
{
    it('у каждого мира есть беда, и каждую беду умеем создать', () =>
    {
        for (const kind of Object.values(HAZARD_OF))
        {
            const hazard = HAZARD_MAKERS[kind]({ rng: createSeededRng(1), hysteresis: 0.03 }, HAZARD_RULES);
            expect(hazard.kind).toBe(kind);
        }
    });

    it('без угрозы любая беда ничего не закрывает и не трогает поле', () =>
    {
        for (const kind of Object.keys(HAZARD_MAKERS) as (keyof typeof HAZARD_MAKERS)[])
        {
            const board = makeBoard();
            const hazard = HAZARD_MAKERS[kind]({ rng: createSeededRng(1), hysteresis: 0.03 }, HAZARD_RULES);

            for (let t = 0; t < 10; t += 0.1)
            {
                expect(hazard.tick({ board, threat: 0.2, dt: 0.1, busy: false, keep: () => false })).toBeNull();
            }

            expect(hazard.locked(board)).toHaveLength(0);
        }
    });
});

describe('HazardDirector', () =>
{
    it('на первых уровнях беды на поле нет', () =>
    {
        const d = make('water', HAZARD_RULES.fromLevel - 1);
        hold(d, makeBoard(), 0.9, 2);
        expect(d.enabled).toBe(false);
        expect(d.shown).toBe(false);
    });

    it('вода закрывает нижние ряды по угрозе и отступает от ряда у кромки', () =>
    {
        const board = makeBoard();
        const d = make('water');
        hold(d, board, 0.3, 1);
        expect(d.cover.rows).toBe(0);
        hold(d, board, 0.65, 1);
        expect(d.cover.rows).toBe(2);
        expect(d.isLocked({ row: 7, col: 3 })).toBe(true);
        expect(d.isLocked({ row: 5, col: 3 })).toBe(false);

        expect(d.settle(board, cleared({ row: 5, col: 2 })).length).toBeGreaterThan(0);
        expect(d.cover.rows).toBe(1);
        hold(d, board, 0.65, HAZARD_RULES.wave.pushSec + 0.5);
        expect(d.cover.rows).toBe(2);
    });

    it('лава не закрывает клетки, но обжигает касание', () =>
    {
        const board = makeBoard();
        const d = make('lava');
        hold(d, board, 0.45, 0.5);
        expect(d.cover.rows).toBe(1);
        expect(d.isLocked({ row: 7, col: 0 })).toBe(false);
        expect(d.touchCost({ row: 6, col: 0 }, { row: 7, col: 0 })).toBe(HAZARD_RULES.lava.burn);
        expect(d.touchCost({ row: 5, col: 0 }, { row: 6, col: 0 })).toBe(0);
    });

    it('лава перемешивает цвета в своих рядах, сколько каких — не меняется, ряд сам не собирается', () =>
    {
        const board = makeBoard(5);
        const d = make('lava');
        const colorsOf = (): number[] => Array.from({ length: 21 }, (_, i) => board.grid.get({ row: 5 + Math.floor(i / 7), col: i % 7 })?.color ?? -9).sort();
        const before = colorsOf();
        let stirs = 0;

        for (let t = 0; t < 10; t += 0.1)
        {
            stirs += d.tick(0.1, 0.85, board, false)?.type === 'recolor' ? 1 : 0;
        }

        expect(stirs).toBeGreaterThan(0);
        expect(colorsOf()).toEqual(before);
        expect(findPossibleMoves(board.grid).length).toBeGreaterThan(0);
    });

    it('песок засыпает столбец, а потом второй', () =>
    {
        const board = makeBoard();
        const d = make('sand');
        hold(d, board, 0.45, 0.5);
        expect(d.cover.cols.length).toBe(1);
        expect(d.isLocked({ row: 0, col: d.cover.cols[0] })).toBe(true);
        hold(d, board, 0.75, 0.5);
        expect(d.cover.cols.length).toBe(2);
        hold(d, board, 0.2, 0.5);
        expect(d.cover.cols.length).toBe(0);
    });

    it('лёд растёт из углов, бьётся рядом с рядом и тает с угрозой', () =>
    {
        const board = makeBoard();
        const d = make('snow');
        hold(d, board, 0.8, 20);
        expect(d.cover.cells.length).toBe(HAZARD_RULES.ice.max);
        expect(d.cover.cells.some((p) => p.row === 0 && p.col === 0)).toBe(true);

        const target = d.cover.cells[0];
        expect(d.settle(board, cleared({ row: target.row, col: target.col })).length).toBeGreaterThan(0);
        expect(d.isLocked(target)).toBe(false);

        hold(d, board, 0.2, 20);
        expect(d.cover.cells.length).toBe(0);
    });

    it('водопад уносит нижнюю фишку столбца, но раз в 8 секунд и не во время хода', () =>
    {
        const board = makeBoard();
        const d = make('vines');
        hold(d, board, 0.45, 0.1);
        expect(d.cover.cols.length).toBe(1);
        const col = d.cover.cols[0];

        for (let t = 0; t < 7.5; t += 0.1)
        {
            expect(d.tick(0.1, 0.45, board, false)).toBeNull();
        }

        for (let t = 0; t < 3; t += 0.1)
        {
            expect(d.tick(0.1, 0.45, board, true)).toBeNull();
        }

        let falls = 0;

        for (let t = 0; t < 40; t += 0.1)
        {
            const bottom = board.grid.get({ row: 7, col })?.id;
            const act = d.tick(0.1, 0.45, board, false);

            if (act?.type === 'take')
            {
                falls++;
                expect(act.lost[0].tile.id).toBe(bottom);
                expect(board.grid.get({ row: 7, col })?.id).not.toBe(bottom);
                expect(act.steps[0].cleared).toHaveLength(0);
            }
        }

        expect(falls).toBeGreaterThan(3);
        expect(falls).toBeLessThan(7);
        expect(findMatches(board.grid)).toHaveLength(0);
    });

    it('ряд, сложившийся от водопада, собирается, а фишки не перекрашиваются', () =>
    {
        let rows = 0;

        for (let seed = 1; seed < 60; seed++)
        {
            const board = makeBoard(seed);
            const colors = new Map<number, number>();
            board.grid.forEach((tile) => tile && colors.set(tile.id, tile.color));
            const result = board.dropOut([ { row: 7, col: 3 } ], true);

            expect(result.lost).toHaveLength(1);
            expect(result.recolored).toHaveLength(0);
            rows += result.steps.slice(1).filter((s) => s.cleared.length >= 3).length;
            board.grid.forEach((tile) => tile && colors.has(tile.id) && expect(tile.color).toBe(colors.get(tile.id)));
            expect(findMatches(board.grid)).toHaveLength(0);
        }

        expect(rows).toBeGreaterThan(0);
    });

    it('унесённая фишка цвета цели поднимает угрозу, чужая — нет', () =>
    {
        const board = makeBoard();
        const d = make('vines');
        hold(d, board, 0.45, 0.1);

        for (let t = 0; t < 30; t += 0.1)
        {
            const act = d.tick(0.1, 0.45, board, false);

            if (act?.type === 'take')
            {
                const color = act.lost[0].tile.color;
                expect(d.lossFor(act, color)).toBeCloseTo(HAZARD_RULES.lostTarget);
                expect(d.lossFor(act, color + 1)).toBe(0);

                return;
            }
        }

        throw new Error('водопад так и не потёк');
    });

    it('водопад не уносит сюрприз', () =>
    {
        const board = makeBoard();
        const d = make('vines');
        hold(d, board, 0.45, 0.1);
        const keepId = board.grid.get({ row: 7, col: d.cover.cols[0] })?.id;
        let lost = false;

        for (let t = 0; t < 20; t += 0.1)
        {
            const act = d.tick(0.1, 0.45, board, false, (id) => id === keepId);
            lost ||= act?.type === 'take' && act.lost.some((l) => l.tile.id === keepId);
        }

        expect(lost).toBe(false);
    });

    it('дыра тянет соседа и заклеивается рядом с рядом', () =>
    {
        const board = makeBoard();
        const d = make('air');
        hold(d, board, 0.55, 0.1);
        expect(d.cover.cells.length).toBe(1);
        const hole = d.cover.cells[0];
        expect(d.isLocked(hole)).toBe(true);

        let pulled = false;

        for (let t = 0; t < HAZARD_RULES.hole.pullSec * 4; t += 0.1)
        {
            pulled ||= d.tick(0.1, 0.55, board, false)?.type === 'take';
        }

        expect(pulled).toBe(true);
        expect(d.settle(board, cleared({ row: hole.row, col: hole.col + 1 }))).toHaveLength(1);
        expect(d.cover.cells).toHaveLength(0);
        hold(d, board, 0.55, 1);
        expect(d.cover.cells).toHaveLength(0);
    });

    it('на поле всегда остаётся ход мимо закрытых клеток', () =>
    {
        for (const world of [ 'water', 'sand', 'snow', 'air' ] as const)
        {
            for (let seed = 1; seed < 30; seed++)
            {
                const board = makeBoard(seed);
                const d = make(world, 20, seed);
                hold(d, board, 0.95, 15);
                expect(findPossibleMoves(board.grid).some(d.allows)).toBe(true);
            }
        }
    });
});
