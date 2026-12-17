import type { Board } from '../Board';
import type { Pos } from '../types';
import { posKey } from '../types';
import { HazardBase, touches } from './HazardBase';
import type { HazardAction, HazardCover, HazardDeps, HazardKind, HazardTick } from './types';

export interface IceRules
{
    /** С какой угрозы и до какой лёд растёт от min до max клеток. */
    readonly from: number;
    readonly to: number;
    readonly min: number;
    readonly max: number;
    /** Раз в сколько секунд растёт и тает по клетке; разбили — через сколько растёт снова. */
    readonly growSec: number;
    readonly thawSec: number;
    readonly regrowSec: number;
}

export const ICE_RULES: IceRules = { from: 0.4, to: 0.8, min: 4, max: 10, growSec: 1.2, thawSec: 0.8, regrowSec: 3 };

/** Мороз: лёд растёт из углов, фишку во льду не сдвинуть; ряд рядом лёд разбивает; тает с угрозой. */
export class IceHazard extends HazardBase
{
    readonly kind: HazardKind = 'ice';
    /** Лёд по порядку роста (последний тает первым). */
    private ice: Pos[] = [];
    private on = 0;
    private timer = 0;
    private wait = 0;
    private readonly rules: IceRules;

    constructor (deps: HazardDeps, rules: IceRules = ICE_RULES)
    {
        super(deps);
        this.rules = rules;
    }

    tick ({ board, threat, dt }: HazardTick): HazardAction | null
    {
        const { from, to, min, max, growSec, thawSec } = this.rules;
        this.on = this.step(threat, [ [ from, 1 ] ], this.on);
        const want = this.on === 0 ? 0 : Math.round(min + (max - min) * Math.min(1, Math.max(0, (threat - from) / (to - from))));
        this.wait = Math.max(0, this.wait - dt);
        this.timer += dt;

        if (this.ice.length > want && this.timer >= thawSec)
        {
            this.timer = 0;
            this.ice = this.ice.slice(0, -1);
        }
        else if (this.ice.length < want && this.timer >= growSec && this.wait <= 0)
        {
            this.timer = 0;
            const spot = this.nextSpot(board);
            this.ice = spot ? [ ...this.ice, spot ] : this.ice;
        }
        else if (this.ice.length === want)
        {
            this.timer = Math.min(this.timer, growSec);
        }

        return null;
    }

    cover (_board: Board): HazardCover
    {
        return { rows: 0, cols: [], cells: this.ice };
    }

    /** Лёд рядом с исчезнувшими фишками бьётся. */
    override beat (_board: Board, cleared: readonly Pos[]): Pos[]
    {
        const broke = this.ice.filter((p) => touches(p, cleared));

        if (broke.length > 0)
        {
            this.ice = this.ice.filter((p) => !touches(p, cleared));
            this.wait = this.rules.regrowSec;
        }

        return broke;
    }

    override giveWay (): boolean
    {
        if (this.ice.length === 0)
        {
            return false;
        }

        this.ice = this.ice.slice(0, -1);
        this.wait = this.rules.regrowSec;

        return true;
    }

    /** Свободная клетка ближе всех к какому-нибудь углу; углы заполняются по очереди. */
    private nextSpot (board: Board): Pos | null
    {
        const taken = new Set(this.ice.map(posKey));
        const corners = [ { row: 0, col: 0 }, { row: 0, col: board.cols - 1 }, { row: board.rows - 1, col: 0 }, { row: board.rows - 1, col: board.cols - 1 } ];
        const dist = (a: Pos, b: Pos): number => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);
        const nearest = (p: Pos): number => corners.reduce((best, c, i) => (dist(p, c) < dist(p, corners[best]) ? i : best), 0);
        const own = corners.map((_, i) => this.ice.filter((p) => nearest(p) === i).length);
        let best: Pos | null = null;
        let bestScore = Infinity;

        board.grid.forEach((_tile, pos) =>
        {
            if (taken.has(posKey(pos)))
            {
                return;
            }

            const score = Math.min(...corners.map((c, i) => dist(pos, c) * 2 + own[i] * 3)) + this.rng() * 0.5;

            if (score < bestScore)
            {
                bestScore = score;
                best = pos;
            }
        });

        return best;
    }
}
