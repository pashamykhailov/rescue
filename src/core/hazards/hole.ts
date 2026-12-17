import type { Board } from '../Board';
import type { Pos } from '../types';
import { posKey } from '../types';
import { HazardBase, touches } from './HazardBase';
import type { HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick, Steps } from './types';

export interface HoleRules
{
    /** Сколько дыр: [с какой угрозы, дыр]. */
    readonly holes: Steps;
    /** Раз в сколько секунд дыра тянет соседа; заклеили — через сколько может открыться новая. */
    readonly pullSec: number;
    readonly reopenSec: number;
}

export const HOLE_RULES: HoleRules = { holes: [ [ 0.5, 1 ], [ 0.8, 2 ] ], pullSec: 6, reopenSec: 6 };

/** Космос: дыра в поле тянет соседние фишки; ряд рядом — заплатка из скотча. */
export class HoleHazard extends HazardBase
{
    readonly kind: HazardKind = 'hole';
    private holes: Pos[] = [];
    private wait = 0;
    private readonly clock = new Map<string, number>();
    private readonly rules: HoleRules;

    constructor (deps: HazardDeps, rules: HoleRules = HOLE_RULES)
    {
        super(deps);
        this.rules = rules;
    }

    tick ({ board, threat, dt, busy, keep }: HazardTick): HazardAction | null
    {
        const want = this.step(threat, this.rules.holes, this.holes.length);
        this.wait = Math.max(0, this.wait - dt);

        if (want < this.holes.length)
        {
            this.holes = this.holes.slice(0, want);
        }
        else if (want > this.holes.length && this.wait <= 0)
        {
            this.open(board);
        }

        return busy ? null : this.pull(board, dt, keep);
    }

    cover (_board: Board): HazardCover
    {
        return { rows: 0, cols: [], cells: this.holes };
    }

    /** Ряд рядом с дырой — заклеено. */
    override beat (_board: Board, cleared: readonly Pos[]): Pos[]
    {
        const patched = this.holes.filter((p) => touches(p, cleared));

        if (patched.length > 0)
        {
            this.holes = this.holes.filter((p) => !touches(p, cleared));
            this.wait = this.rules.reopenSec;
        }

        return patched;
    }

    override giveWay (): boolean
    {
        if (this.holes.length === 0)
        {
            return false;
        }

        this.holes = this.holes.slice(0, -1);
        this.wait = this.rules.reopenSec;

        return true;
    }

    /** Дыра открывается не у края и не рядом с другой дырой. */
    private open (board: Board): void
    {
        const spots: Pos[] = [];

        for (let row = 1; row < board.rows - 1; row++)
        {
            for (let col = 1; col < board.cols - 1; col++)
            {
                if (this.holes.every((h) => Math.abs(h.row - row) + Math.abs(h.col - col) > 3))
                {
                    spots.push({ row, col });
                }
            }
        }

        if (spots.length > 0)
        {
            const hole = this.pick(spots);
            this.holes = [ ...this.holes, hole ];
            this.clock.set(posKey(hole), 0);
        }
    }

    /** Пора — дыра втягивает случайного соседа (сюрпризы и другие дыры не трогает). */
    private pull (board: Board, dt: number, keep: (id: number) => boolean): HazardAction | null
    {
        for (const hole of this.holes)
        {
            const key = posKey(hole);
            const t = (this.clock.get(key) ?? 0) + dt;
            this.clock.set(key, t < this.rules.pullSec ? t : 0);

            if (t < this.rules.pullSec)
            {
                continue;
            }

            const around = [ [ -1, 0 ], [ 0, 1 ], [ 0, -1 ], [ 1, 0 ] ]
                .map(([ dr, dc ]) => ({ row: hole.row + dr, col: hole.col + dc }))
                .filter((p) => board.grid.inBounds(p) && !this.holes.some((h) => h.row === p.row && h.col === p.col))
                .filter((p) => !keep(board.grid.get(p)?.id ?? -1));

            if (around.length === 0)
            {
                continue;
            }

            const result = board.dropOut([ this.pick(around) ]);

            if (result.lost.length > 0)
            {
                return { type: 'take', into: hole, ...result };
            }

            // Сдвиг собрал бы ряд сам — дыра чуть ждёт и пробует снова.
            this.clock.set(key, this.rules.pullSec * 0.75);
        }

        return null;
    }
}
