import type { Board, DropOutResult } from '../Board';
import type { ColorIndex, Pos, Rng } from '../types';

/**
 * Вид беды на поле. Новый вид = файл с классом (наследник HazardBase) + строка в registry.ts
 * + рисунок в src/game/view/hazards/painters + строки STRINGS.hazard. Остальная игра (уровень, бот) его не знает.
 */
export type HazardKind = 'wave' | 'lava' | 'sand' | 'ice' | 'fall' | 'hole';

/** Ступени по угрозе: [с какой угрозы, сколько]. */
export type Steps = readonly (readonly [number, number])[];

/** Что беда видна на поле — для рисунка: нижние ряды, столбцы, отдельные клетки. */
export interface HazardCover
{
    readonly rows: number;
    readonly cols: readonly number[];
    readonly cells: readonly Pos[];
}

export const NO_COVER: HazardCover = { rows: 0, cols: [], cells: [] };

/** Что беда сделала с полем сама, не ходом игрока. */
export type HazardAction =
    /** Забрала фишки (into — куда их тянет; null — уносит вниз за край). */
    | ({ readonly type: 'take'; readonly into: Pos | null } & DropOutResult)
    /** Перекрасила фишки (лава плавит цвета). */
    | { readonly type: 'recolor'; readonly cells: Pos[]; readonly colors: ColorIndex[] };

/** Один такт беды. */
export interface HazardTick
{
    readonly board: Board;
    /** Угроза 0..1. */
    readonly threat: number;
    /** Сколько секунд прошло (только живое время угрозы). */
    readonly dt: number;
    /** Идёт ход: поле не трогать, действие подождёт. */
    readonly busy: boolean;
    /** Фишки, которые беда не трогает (сюрпризы). */
    readonly keep: (id: number) => boolean;
}

/** Общие для всех бед зависимости: случай и «гистерезис» ступеней. */
export interface HazardDeps
{
    readonly rng: Rng;
    /** Ступень уходит вниз только на столько ниже порога — чтобы не мигала. */
    readonly hysteresis: number;
}

/**
 * Одна беда на поле. Беда сама решает, что закрыть и что сделать с полем; общий распорядитель
 * (HazardDirector) следит, чтобы ход на поле оставался, и считает версии для рисунка.
 */
export interface BoardHazard
{
    readonly kind: HazardKind;
    /** Такт: обновить себя по угрозе и, если пора, что-то сделать с полем. */
    tick (t: HazardTick): HazardAction | null;
    /** Что видно на поле. */
    cover (board: Board): HazardCover;
    /** Клетки, которые нельзя трогать. */
    locked (board: Board): Pos[];
    /** Сколько угрозы стоит касание клетки (лава обжигает). */
    touchCost (pos: Pos, board: Board): number;
    /** Ход доигран, исчезли фишки cleared: какие клетки беды игрок этим отбил. */
    beat (board: Board, cleared: readonly Pos[]): Pos[];
    /** Без закрытых клеток ходить некуда: уступить немного. false — уступать нечего. */
    giveWay (): boolean;
}
