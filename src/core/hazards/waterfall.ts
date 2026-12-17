import type { Board } from '../Board';
import type { Pos } from '../types';
import { HazardBase } from './HazardBase';
import type { HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick } from './types';

export interface FallRules
{
    /** Ступени: [с какой угрозы, сколько столбцов, раз в сколько секунд течёт]. */
    readonly steps: readonly (readonly [number, number, number])[];
}

export const FALL_RULES: FallRules = { steps: [ [ 0.4, 1, 8 ], [ 0.8, 2, 8 ] ] };

/** Джунгли: водопад — столбец течёт вниз, нижнюю фишку уносит, сверху падает новая. Трогать можно. Сложился ряд — собирается сам. */
export class WaterfallHazard extends HazardBase
{
    readonly kind: HazardKind = 'fall';
    private cols: number[] = [];
    private stage = 0;
    private timer = 0;
    private readonly rules: FallRules;

    constructor (deps: HazardDeps, rules: FallRules = FALL_RULES)
    {
        super(deps);
        this.rules = rules;
    }

    tick ({ board, threat, dt, busy, keep }: HazardTick): HazardAction | null
    {
        const steps = this.rules.steps;
        this.stage = this.step(threat, steps.map(([ from ], i) => [ from, i + 1 ] as const), this.stage);
        const want = this.stage === 0 ? 0 : steps[this.stage - 1][1];
        const period = this.stage === 0 ? Infinity : steps[this.stage - 1][2];

        if (want > this.cols.length)
        {
            this.cols = [ ...this.cols, this.freeColumn(board, this.cols) ];
            this.timer = 0;
        }
        else if (want < this.cols.length)
        {
            this.cols = this.cols.slice(0, want);
        }

        if (this.cols.length === 0)
        {
            this.timer = 0;

            return null;
        }

        this.timer = Math.min(this.timer + dt, period);

        if (this.timer < period || busy)
        {
            return null;
        }

        this.timer = 0;
        // Нижнюю фишку со сюрпризом не уносим — столбец пропускает очередь.
        const bottom = this.cols.map((col) => ({ row: board.rows - 1, col })).filter((p) => !keep(board.grid.get(p)?.id ?? -1));
        const result = board.dropOut(bottom, true);

        if (result.lost.length === 0)
        {
            // Внизу сюрприз, уносить нечего — водопад чуть ждёт и пробует снова.
            this.timer = period * 0.75;

            return null;
        }

        return { type: 'take', into: null, ...result };
    }

    cover (_board: Board): HazardCover
    {
        return { rows: 0, cols: this.cols, cells: [] };
    }

    /** Водопад не закрывает: ловить момент — можно. */
    override locked (): Pos[]
    {
        return [];
    }
}
