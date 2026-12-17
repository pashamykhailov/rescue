import type { Board } from '../Board';
import type { Pos } from '../types';
import { HazardBase } from './HazardBase';
import type { HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick, Steps } from './types';

export interface WaveRules
{
    /** Сколько нижних рядов закрыто: [с какой угрозы, рядов]. */
    readonly rows: Steps;
    /** Ряд у кромки собран («плюх!») — на сколько секунд кромка опускается на ряд. */
    readonly pushSec: number;
}

export const WAVE_RULES: WaveRules = { rows: [ [ 0.4, 1 ], [ 0.6, 2 ], [ 0.8, 3 ] ], pushSec: 4 };

/** Вода: волна снизу закрывает нижние ряды; ряд у кромки — вода ненадолго отступает. */
export class WaveHazard extends HazardBase
{
    readonly kind: HazardKind = 'wave';
    protected stage = 0;
    private pushLeft = 0;
    /** Уступка, чтобы на поле был ход: на сколько рядов и сколько ещё секунд. */
    private yieldRows = 0;
    private yieldLeft = 0;
    private readonly wave: WaveRules;

    constructor (deps: HazardDeps, rules: WaveRules = WAVE_RULES)
    {
        super(deps);
        this.wave = rules;
    }

    /** Сколько нижних рядов закрыто сейчас. */
    get rows (): number
    {
        return Math.max(0, this.stage - (this.pushLeft > 0 ? 1 : 0) - this.yieldRows);
    }

    tick (t: HazardTick): HazardAction | null
    {
        this.pushLeft = Math.max(0, this.pushLeft - t.dt);
        this.yieldLeft = Math.max(0, this.yieldLeft - t.dt);
        this.yieldRows = this.yieldLeft > 0 ? this.yieldRows : 0;
        this.stage = this.step(t.threat, this.wave.rows, this.stage);

        return null;
    }

    cover (): HazardCover
    {
        return { rows: this.rows, cols: [], cells: [] };
    }

    /** Исчезли фишки у кромки (или под ней) — кромка отступает. */
    override beat (board: Board, cleared: readonly Pos[]): Pos[]
    {
        const rows = this.rows;
        const hit = rows > 0 ? cleared.filter((c) => c.row >= board.rows - rows - 1) : [];

        if (hit.length > 0)
        {
            this.pushLeft = this.wave.pushSec;
        }

        return hit;
    }

    override giveWay (): boolean
    {
        if (this.rows === 0)
        {
            return false;
        }

        this.yieldRows++;
        this.yieldLeft = this.wave.pushSec;

        return true;
    }
}
