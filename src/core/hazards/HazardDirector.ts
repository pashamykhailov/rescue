import type { Board, CascadeStep } from '../Board';
import type { WorldId } from '../chapters';
import { findPossibleMoves } from '../moves';
import type { Move } from '../moves';
import type { ColorIndex, Pos, Rng } from '../types';
import { posKey } from '../types';
import { HAZARD_MAKERS, HAZARD_OF } from './registry';
import { HAZARD_RULES } from './rules';
import type { HazardRules } from './rules';
import type { BoardHazard, HazardAction, HazardCover, HazardKind } from './types';
import { NO_COVER } from './types';

/**
 * Распорядитель беды на поле — одна точка входа для уровня и бота, какой бы ни была беда:
 * беда растёт и уходит с угрозой, а распорядитель следит, чтобы на поле оставался ход
 * (иначе беда уступает), помнит закрытые клетки и считает версии для рисунка.
 */
export class HazardDirector
{
    readonly kind: HazardKind;
    /** Растёт при каждом изменении того, что видно, — рисунок обновляется только тогда. */
    version = 0;
    private readonly hazard: BoardHazard | null;
    private readonly rules: HazardRules;
    private seen: HazardCover = NO_COVER;
    private locked = new Set<string>();
    private shape = '';
    private board: Board | null = null;

    constructor (world: WorldId, levelId: number, rng: Rng, rules: HazardRules = HAZARD_RULES)
    {
        this.kind = HAZARD_OF[world];
        this.rules = rules;
        this.hazard = levelId >= rules.fromLevel ? HAZARD_MAKERS[this.kind]({ rng, hysteresis: rules.hysteresis }, rules) : null;
    }

    /** На этом уровне беда вообще бывает на поле. */
    get enabled (): boolean
    {
        return this.hazard !== null;
    }

    /** Что беда сейчас закрывает на поле (для рисунка). */
    get cover (): HazardCover
    {
        return this.seen;
    }

    /** Есть ли сейчас на поле хоть что-то. */
    get shown (): boolean
    {
        return this.seen.rows > 0 || this.seen.cols.length > 0 || this.seen.cells.length > 0;
    }

    /** Выше этой угрозы беда сама не поднимает. */
    get ceiling (): number
    {
        return this.rules.ceiling;
    }

    /** Клетку нельзя трогать. */
    isLocked (pos: Pos): boolean
    {
        return this.locked.has(posKey(pos));
    }

    /** Ход не трогает закрытые клетки. */
    readonly allows = (m: Move): boolean => !this.isLocked(m.a) && !this.isLocked(m.b);

    /** Сколько угрозы стоит касание (лава обжигает); за один ход — не больше одного ожога. */
    touchCost (a: Pos, b: Pos): number
    {
        const { hazard, board } = this;

        return hazard && board ? Math.max(hazard.touchCost(a, board), hazard.touchCost(b, board)) : 0;
    }

    /** Беда забрала фишки: сколько угрозы добавить (только за фишки цвета цели). */
    lossFor (action: HazardAction, target: ColorIndex): number
    {
        return action.type === 'take' ? action.lost.filter((l) => l.tile.special === 'none' && l.tile.color === target).length * this.rules.lostTarget : 0;
    }

    /**
     * Прошло dt секунд (только живое время угрозы), threat — угроза 0..1.
     * busy — идёт ход: поле не трогаем. keep — фишки, которые беда не трогает (сюрпризы).
     */
    tick (dt: number, threat: number, board: Board, busy: boolean, keep: (id: number) => boolean = () => false): HazardAction | null
    {
        if (!this.hazard)
        {
            return null;
        }

        this.board = board;
        const action = this.hazard.tick({ board, threat, dt, busy, keep });
        this.refresh(board);

        return action;
    }

    /** Ход доигран (или беда что-то сделала сама): какие клетки беды игрок отбил. */
    settle (board: Board, steps: readonly CascadeStep[]): Pos[]
    {
        if (!this.hazard)
        {
            return [];
        }

        const beaten = this.hazard.beat(board, steps.flatMap((s) => s.cleared.map((c) => c.pos)));
        this.refresh(board);

        return beaten;
    }

    /** Пересчитать закрытые клетки; если без них ходить некуда — беда уступает, пока ход не появится. */
    private refresh (board: Board): void
    {
        const hazard = this.hazard as BoardHazard;
        let locked = new Set(hazard.locked(board).map(posKey));

        for (let tries = 0; tries < 20 && locked.size > 0; tries++)
        {
            const free = findPossibleMoves(board.grid).some((m) => !locked.has(posKey(m.a)) && !locked.has(posKey(m.b)));

            if (free || !hazard.giveWay())
            {
                break;
            }

            locked = new Set(hazard.locked(board).map(posKey));
        }

        this.locked = locked;
        this.seen = hazard.cover(board);
        const shape = `${this.seen.rows}|${this.seen.cols.join()}|${this.seen.cells.map(posKey).join(';')}`;

        if (shape !== this.shape)
        {
            this.shape = shape;
            this.version++;
        }
    }
}
