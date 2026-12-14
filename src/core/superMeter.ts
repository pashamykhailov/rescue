import type { CascadeStep } from './Board';
import type { ColorIndex } from './types';

/**
 * Правило заряда шкалы супер-приёма «Лапка-батарейка».
 * - perTargetTile — за каждую собранную фишку целевого цвета;
 * - perSpecialCreated — за каждую созданную спецфишку (линия, бомба);
 * - perCascadeStep — за каждый шаг каскада, начиная со второго;
 * - capacity — сколько очков нужно для полной шкалы (подобрано ботом: средний игрок ≈ 1 супер-приём за уровень).
 */
export interface SuperMeterRule
{
    readonly perTargetTile: number;
    readonly perSpecialCreated: number;
    readonly perCascadeStep: number;
    readonly capacity: number;
}

export const SUPER_METER_RULE: SuperMeterRule = {
    perTargetTile: 1,
    perSpecialCreated: 2,
    perCascadeStep: 1,
    capacity: 45
};

/** Сколько очков заряда даёт один шаг каскада (index — номер шага хода, 0 — первый). */
export function superChargeForStep (step: CascadeStep, index: number, targetColor: ColorIndex, rule: SuperMeterRule = SUPER_METER_RULE): number
{
    let target = 0;

    for (const c of step.cleared)
    {
        if (c.tile.special !== 'colorBomb' && c.tile.color === targetColor)
        {
            target++;
        }
    }

    return target * rule.perTargetTile
        + step.created.length * rule.perSpecialCreated
        + (index >= 1 ? rule.perCascadeStep : 0);
}

/**
 * Шкала супер-приёма: копит очки за ходы, полная — можно ударить молнией по цвету.
 * Пока шкала полная, заряд не растёт; после приёма — снова 0. На каждый уровень — новая шкала.
 */
export class SuperMeter
{
    readonly rule: SuperMeterRule;
    private points = 0;

    constructor (rule: SuperMeterRule = SUPER_METER_RULE)
    {
        this.rule = rule;
    }

    /** Очки заряда 0..capacity. */
    get charge (): number
    {
        return this.points;
    }

    /** Заряд 0..1 (для шкалы). */
    get fraction (): number
    {
        return this.rule.capacity > 0 ? this.points / this.rule.capacity : 1;
    }

    get full (): boolean
    {
        return this.points >= this.rule.capacity;
    }

    /** Добавляет очки (не выше ёмкости). Возвращает true, если шкала только что заполнилась. */
    add (points: number): boolean
    {
        if (points <= 0 || this.full)
        {
            return false;
        }

        this.points = Math.min(this.rule.capacity, this.points + points);

        return this.full;
    }

    /** Учитывает шаг каскада обычного хода. Возвращает true, если шкала только что заполнилась. */
    addStep (step: CascadeStep, index: number, targetColor: ColorIndex): boolean
    {
        return this.add(superChargeForStep(step, index, targetColor, this.rule));
    }

    /** Тратит полную шкалу. Возвращает false (и ничего не меняет), если шкала не полная. */
    consume (): boolean
    {
        if (!this.full)
        {
            return false;
        }

        this.points = 0;

        return true;
    }
}
