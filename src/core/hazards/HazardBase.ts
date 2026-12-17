import type { Board } from '../Board';
import type { Pos, Rng } from '../types';
import type { BoardHazard, HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick, Steps } from './types';

/** Основа беды: случай, ступени по угрозе, выбор столбца. Что не переопределено — беда этого не умеет. */
export abstract class HazardBase implements BoardHazard
{
    abstract readonly kind: HazardKind;
    protected readonly rng: Rng;
    protected readonly hysteresis: number;

    constructor (deps: HazardDeps)
    {
        this.rng = deps.rng;
        this.hysteresis = deps.hysteresis;
    }

    abstract tick (t: HazardTick): HazardAction | null;
    abstract cover (board: Board): HazardCover;

    locked (board: Board): Pos[]
    {
        const c = this.cover(board);

        return [ ...bottomRows(board, c.rows), ...columns(board, c.cols), ...c.cells ];
    }

    touchCost (_pos: Pos, _board: Board): number
    {
        return 0;
    }

    beat (_board: Board, _cleared: readonly Pos[]): Pos[]
    {
        return [];
    }

    giveWay (): boolean
    {
        return false;
    }

    /** Ступень по угрозе (см. stepOf). */
    protected step (threat: number, steps: Steps, current: number): number
    {
        return stepOf(threat, steps, current, this.hysteresis);
    }

    /** Случайный элемент списка. */
    protected pick<T> (list: readonly T[]): T
    {
        return list[Math.floor(this.rng() * list.length)];
    }

    /** Новый столбец: не с краю и не впритык к занятым (если такого нет — любой свободный). */
    protected freeColumn (board: Board, taken: readonly number[]): number
    {
        const roomy = range(1, board.cols - 1).filter((c) => taken.every((x) => Math.abs(x - c) > 1));

        return this.pick(roomy.length > 0 ? roomy : range(0, board.cols).filter((c) => !taken.includes(c)));
    }
}

/** Ступень по угрозе: вверх — с порога, вниз — только на hysteresis ниже порога. */
export function stepOf (threat: number, steps: Steps, current: number, hysteresis: number): number
{
    let out = 0;

    for (const [ from, value ] of steps)
    {
        if (threat >= from || (value <= current && threat >= from - hysteresis))
        {
            out = value;
        }
    }

    return out;
}

/** Клетки рядом с какой-нибудь из cleared (или она сама). */
export function touches (p: Pos, cleared: readonly Pos[]): boolean
{
    return cleared.some((c) => Math.abs(c.row - p.row) + Math.abs(c.col - p.col) <= 1);
}

export function range (from: number, to: number): number[]
{
    return Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);
}

/** Клетки n нижних рядов. */
export function bottomRows (board: Board, n: number): Pos[]
{
    return range(board.rows - n, board.rows).flatMap((row) => range(0, board.cols).map((col) => ({ row, col })));
}

/** Клетки столбцов. */
export function columns (board: Board, cols: readonly number[]): Pos[]
{
    return cols.flatMap((col) => range(0, board.rows).map((row) => ({ row, col })));
}
