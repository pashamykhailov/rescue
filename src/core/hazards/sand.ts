import type { Board } from '../Board';
import { HazardBase } from './HazardBase';
import type { HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick, Steps } from './types';

export interface SandRules
{
    /** Сколько столбцов засыпано: [с какой угрозы, столбцов]. */
    readonly cols: Steps;
    /** Уступил столбец, чтобы был ход, — через сколько секунд можно засыпать снова. */
    readonly regrowSec: number;
}

export const SAND_RULES: SandRules = { cols: [ [ 0.4, 1 ], [ 0.7, 2 ] ], regrowSec: 4 };

/** Пустыня: змея-страж засыпает столбец — двигать нельзя, но в ряды эти фишки входят. */
export class SandHazard extends HazardBase
{
    readonly kind: HazardKind = 'sand';
    private cols: number[] = [];
    private wait = 0;
    private readonly rules: SandRules;

    constructor (deps: HazardDeps, rules: SandRules = SAND_RULES)
    {
        super(deps);
        this.rules = rules;
    }

    tick ({ board, threat, dt }: HazardTick): HazardAction | null
    {
        const want = this.step(threat, this.rules.cols, this.cols.length);
        this.wait = Math.max(0, this.wait - dt);

        if (want > this.cols.length && this.wait <= 0)
        {
            this.cols = [ ...this.cols, this.freeColumn(board, this.cols) ];
        }
        else if (want < this.cols.length)
        {
            this.cols = this.cols.slice(0, want);
        }

        return null;
    }

    cover (_board: Board): HazardCover
    {
        return { rows: 0, cols: this.cols, cells: [] };
    }

    override giveWay (): boolean
    {
        if (this.cols.length === 0)
        {
            return false;
        }

        this.cols = this.cols.slice(0, -1);
        this.wait = this.rules.regrowSec;

        return true;
    }
}
