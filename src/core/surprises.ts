import type { Board, CascadeStep } from './Board';
import { findPossibleMoves } from './moves';
import type { ColorIndex, Pos, Rng } from './types';
import { WILD_COLOR } from './types';

/**
 * Плитки-сюрпризы.
 * Бонусы: helper — помощник мира (угроза стоит несколько секунд), rainbow — радужная (подходит к любому цвету).
 * Шалости: leak — протечка (не собрал вовремя — угроза подскочит), sticky — липучка (нельзя двигать),
 * bully — хулиган (меняется местами с соседом).
 */
export const BONUS_KINDS = [ 'helper', 'rainbow' ] as const;
export const PRANK_KINDS = [ 'leak', 'sticky', 'bully' ] as const;
export type BonusKind = typeof BONUS_KINDS[number];
export type PrankKind = typeof PRANK_KINDS[number];
export type SurpriseKind = BonusKind | PrankKind;

type Range = readonly [number, number];

export interface SurpriseRules
{
    /** С какого уровня появляется каждый сюрприз: новое вводим по одному. */
    readonly fromLevel: Readonly<Record<SurpriseKind, number>>;
    /** Когда (с) появляется первый бонус и через сколько после сбора прошлого — следующий. */
    readonly firstBonus: Range;
    readonly bonusGap: Range;
    readonly firstPrank: Range;
    readonly prankGap: Range;
    /** Доля радужных среди бонусов. */
    readonly rainbowShare: number;
    /**
     * Сначала helperFlySec посреди экрана висит и улетает в сцену вспышка с его портретом (взгляд уходит с поля),
     * потом помощник выходит helperIntroSec и держит угрозу helperSec; всё это время она стоит.
     */
    readonly helperFlySec: number;
    readonly helperIntroSec: number;
    readonly helperSec: number;
    /** Протечка: сколько ждёт, сколько добавляет угрозы и выше какой отметки сама не поднимет. */
    readonly leakSec: number;
    readonly leakThreat: number;
    readonly leakCeiling: number;
    /** Раз в сколько секунд хулиган меняется местами. */
    readonly bullySec: number;
    /** Сюрприз садится на плитку в верхних рядах — туда, куда падают новые. */
    readonly dropRows: number;
}

/**
 * Выпадение не зависит ни от угрозы, ни от проигрышей, ни от покупок — только от времени и случая.
 * Менять — только с прогоном бота (npm run balance) до и после.
 */
export const SURPRISE_RULES: SurpriseRules = {
    fromLevel: { helper: 3, rainbow: 6, leak: 11, sticky: 16, bully: 21 },
    firstBonus: [ 8, 14 ],
    bonusGap: [ 18, 28 ],
    firstPrank: [ 14, 22 ],
    prankGap: [ 20, 30 ],
    rainbowShare: 0.3,
    helperFlySec: 1.7,
    helperIntroSec: 0.9,
    helperSec: 6,
    leakSec: 8,
    leakThreat: 0.05,
    leakCeiling: 0.97,
    bullySec: 5,
    dropRows: 3
};

/** Сюрприз на поле: id фишки, на которой он сидит, её цвет и сколько секунд осталось (протечка, хулиган). */
export interface ActiveSurprise
{
    readonly id: number;
    readonly kind: SurpriseKind;
    readonly color: ColorIndex;
    left: number;
}

export type SurpriseEvent = { readonly type: 'spill' | 'bully'; readonly id: number };

/** Расписание и состояние сюрпризов одного забега: не больше одного бонуса и одной шалости сразу. */
export class SurpriseDirector
{
    bonus: ActiveSurprise | null = null;
    prank: ActiveSurprise | null = null;
    private readonly levelId: number;
    private readonly rng: Rng;
    private readonly rules: SurpriseRules;
    private readonly pranks: readonly PrankKind[];
    private clock = 0;
    private freezeLeft = 0;
    private nextBonus: number;
    private nextPrank: number;
    private droppedBonus = false;
    private droppedPrank = false;

    constructor (levelId: number, rng: Rng, rules: SurpriseRules = SURPRISE_RULES)
    {
        this.levelId = levelId;
        this.rng = rng;
        this.rules = rules;
        this.pranks = PRANK_KINDS.filter((k) => levelId >= rules.fromLevel[k]);
        this.nextBonus = BONUS_KINDS.some((k) => levelId >= rules.fromLevel[k]) ? this.within(rules.firstBonus) : Infinity;
        this.nextPrank = this.pranks.length > 0 ? this.within(rules.firstPrank) : Infinity;
    }

    /** Помощник держит угрозу: сколько секунд ещё (0 — угроза идёт как обычно). */
    get frozen (): number
    {
        return this.freezeLeft;
    }

    /**
     * Прошло dt секунд игры. Возвращает, сколько из них угроза шла (остальное — держал помощник), и событие шалости.
     * hold — идёт ход: протечка и хулиган ждут его конца, чтобы не сработать на уже собранной плитке.
     */
    tick (dt: number, hold = false): { live: number; event: SurpriseEvent | null }
    {
        this.clock += dt;
        const stopped = Math.min(this.freezeLeft, dt);
        const live = dt - stopped;
        this.freezeLeft -= stopped;
        const p = this.prank;

        if (!p || p.kind === 'sticky')
        {
            return { live, event: null };
        }

        p.left = Math.max(0, p.left - live);

        if (p.left > 0 || hold || live <= 0)
        {
            return { live, event: null };
        }

        if (p.kind === 'leak')
        {
            this.endPrank();

            return { live, event: { type: 'spill', id: p.id } };
        }

        p.left = this.rules.bullySec;

        return { live, event: { type: 'bully', id: p.id } };
    }

    /** Какие сюрпризы собраны этим шагом каскада. Помощник сразу останавливает угрозу. */
    collect (step: CascadeStep): ActiveSurprise[]
    {
        const ids = new Set(step.cleared.map((c) => c.tile.id));
        const out: ActiveSurprise[] = [];

        if (this.bonus && ids.has(this.bonus.id))
        {
            out.push(this.bonus);

            if (this.bonus.kind === 'helper')
            {
                this.freezeLeft = this.rules.helperFlySec + this.rules.helperIntroSec + this.rules.helperSec;
            }

            this.bonus = null;
            this.nextBonus = this.clock + this.within(this.rules.bonusGap);
        }

        if (this.prank && ids.has(this.prank.id))
        {
            out.push(this.prank);
            this.endPrank();
        }

        return out;
    }

    /** Фишку держит липучка — двигать её нельзя. */
    isStuck (board: Board, pos: Pos): boolean
    {
        return this.prank?.kind === 'sticky' && board.grid.get(pos)?.id === this.prank.id;
    }

    /**
     * После хода: липучка отлипает, если рядом с ней собрали ряд, если поле перемешалось
     * или если без неё ходить некуда. Возвращает отлипший сюрприз или null.
     */
    release (board: Board, steps: readonly CascadeStep[], shuffled: boolean): ActiveSurprise | null
    {
        const p = this.prank;

        if (!p || p.kind !== 'sticky')
        {
            return null;
        }

        const now = board.find(p.id);

        if (!now)
        {
            this.endPrank();

            return null;
        }

        // Где липучка была в первом шаге хода: до своего первого падения.
        const at = steps.flatMap((s) => s.falls).find((f) => f.tile.id === p.id)?.from ?? now;
        const near = steps[0]?.cleared.some(({ pos }) => Math.abs(pos.row - at.row) + Math.abs(pos.col - at.col) === 1) ?? false;
        const stuck = (pos: Pos): boolean => pos.row === now.row && pos.col === now.col;

        if (near || shuffled || !findPossibleMoves(board.grid).some((m) => !stuck(m.a) && !stuck(m.b)))
        {
            this.endPrank();

            return p;
        }

        return null;
    }

    /** После хода: пора ли появиться новым сюрпризам. Возвращает появившиеся. */
    drop (board: Board): ActiveSurprise[]
    {
        const out: ActiveSurprise[] = [];

        if (!this.bonus && this.clock >= this.nextBonus)
        {
            this.bonus = this.place(board, this.pickBonus());
            this.droppedBonus ||= this.bonus !== null;

            if (this.bonus)
            {
                out.push(this.bonus);
            }
        }

        if (!this.prank && this.clock >= this.nextPrank)
        {
            this.prank = this.place(board, this.pickPrank());
            this.droppedPrank ||= this.prank !== null;

            if (this.prank)
            {
                out.push(this.prank);
            }
        }

        return out;
    }

    /** Хулиган меняется местами с соседом — так, чтобы не собрать ряд за игрока. Возвращает клетки или null. */
    bullySwap (board: Board): { a: Pos; b: Pos } | null
    {
        const a = this.prank?.kind === 'bully' ? board.find(this.prank.id) : null;

        if (!a)
        {
            return null;
        }

        const around = [ [ 0, 1 ], [ 1, 0 ], [ 0, -1 ], [ -1, 0 ] ];
        const shift = Math.floor(this.rng() * 4);

        for (let i = 0; i < 4; i++)
        {
            const [ dr, dc ] = around[(i + shift) % 4];
            const b = { row: a.row + dr, col: a.col + dc };

            if (board.quietSwap(a, b))
            {
                return { a, b };
            }
        }

        return null;
    }

    /** Поставить сюрприз kind на подходящую плитку верхних рядов (null — сейчас некуда). Открыт для автопроверок. */
    place (board: Board, kind: SurpriseKind): ActiveSurprise | null
    {
        const spots: Pos[] = [];
        board.grid.forEach((tile, pos) =>
        {
            if (tile?.special === 'none' && tile.color !== WILD_COLOR && pos.row < this.rules.dropRows && tile.id !== this.bonus?.id && tile.id !== this.prank?.id)
            {
                spots.push(pos);
            }
        });

        while (spots.length > 0)
        {
            const pos = spots.splice(Math.floor(this.rng() * spots.length), 1)[0];
            const tile = board.grid.get(pos);

            if (!tile || (kind === 'rainbow' && !board.makeWild(pos)))
            {
                continue;
            }

            return {
                id: tile.id,
                kind,
                color: kind === 'rainbow' ? WILD_COLOR : tile.color,
                left: kind === 'leak' ? this.rules.leakSec : kind === 'bully' ? this.rules.bullySec : 0
            };
        }

        return null;
    }

    /** На уровне, где сюрприз вводится, он и выпадает первым. */
    private pickBonus (): BonusKind
    {
        const { fromLevel, rainbowShare } = this.rules;

        if (!this.droppedBonus)
        {
            const fresh = BONUS_KINDS.find((k) => fromLevel[k] === this.levelId);

            if (fresh)
            {
                return fresh;
            }
        }

        return this.levelId >= fromLevel.rainbow && this.rng() < rainbowShare ? 'rainbow' : 'helper';
    }

    private pickPrank (): PrankKind
    {
        const fresh = this.droppedPrank ? undefined : this.pranks.find((k) => this.rules.fromLevel[k] === this.levelId);

        return fresh ?? this.pranks[Math.floor(this.rng() * this.pranks.length)];
    }

    private endPrank (): void
    {
        this.prank = null;
        this.nextPrank = this.clock + this.within(this.rules.prankGap);
    }

    private within ([ from, to ]: Range): number
    {
        return from + this.rng() * (to - from);
    }
}
