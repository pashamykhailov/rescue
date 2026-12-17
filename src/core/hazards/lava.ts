import type { Board } from '../Board';
import type { Pos } from '../types';
import { bottomRows } from './HazardBase';
import type { HazardAction, HazardDeps, HazardKind, HazardTick } from './types';
import { WAVE_RULES, WaveHazard } from './wave';
import type { WaveRules } from './wave';

export interface LavaRules extends WaveRules
{
    /** Раз в сколько секунд цвета в лаве перемешиваются. */
    readonly stirSec: number;
    /** Сколько угрозы стоит касание фишки в лаве. */
    readonly burn: number;
}

export const LAVA_RULES: LavaRules = { ...WAVE_RULES, stirSec: 2, burn: 0.01 };

/** Лава: поднимается снизу, как вода, но не закрывает — касание обжигает, а цвета в ней плавятся и перемешиваются. */
export class LavaHazard extends WaveHazard
{
    override readonly kind: HazardKind = 'lava';
    private readonly lava: LavaRules;
    private timer = 0;

    constructor (deps: HazardDeps, rules: LavaRules = LAVA_RULES)
    {
        super(deps, rules);
        this.lava = rules;
    }

    override tick (t: HazardTick): HazardAction | null
    {
        super.tick(t);

        if (this.rows === 0)
        {
            this.timer = 0;

            return null;
        }

        this.timer += t.dt;

        if (this.timer < this.lava.stirSec || t.busy)
        {
            return null;
        }

        this.timer = 0;

        return this.stir(t);
    }

    /** Трогать лаву можно — фишки в ней не закрыты. */
    override locked (): Pos[]
    {
        return [];
    }

    override touchCost (pos: Pos, board: Board): number
    {
        return pos.row >= board.rows - this.rows ? this.lava.burn : 0;
    }

    /** Ходу лава не мешает — уступать нечего. */
    override giveWay (): boolean
    {
        return false;
    }

    /** Цвета обычных фишек в лаве меняются местами (сколько каких — не меняется), так, чтобы ряд сам не собрался. */
    private stir ({ board, keep }: HazardTick): HazardAction | null
    {
        const cells = bottomRows(board, this.rows).filter((p) =>
        {
            const tile = board.grid.get(p);

            return tile !== null && tile.special === 'none' && tile.color >= 0 && !keep(tile.id);
        });

        if (cells.length < 2)
        {
            return null;
        }

        const old = cells.map((p) => board.grid.get(p)?.color ?? 0);

        for (let attempt = 0; attempt < 12; attempt++)
        {
            const colors = old.slice();

            for (let i = colors.length - 1; i > 0; i--)
            {
                const j = Math.floor(this.rng() * (i + 1));
                [ colors[i], colors[j] ] = [ colors[j], colors[i] ];
            }

            if (colors.some((c, i) => c !== old[i]) && board.quietRecolor(cells, colors))
            {
                const changed = cells.map((_, i) => i).filter((i) => colors[i] !== old[i]);

                return { type: 'recolor', cells: changed.map((i) => cells[i]), colors: changed.map((i) => colors[i]) };
            }
        }

        return null;
    }
}
