import type Phaser from 'phaser';
import type { ThreatType } from '../../../core/level';

/** Где рисуется угроза (в координатах безопасной области). */
export interface ThreatArea
{
    readonly left: number;
    readonly right: number;
    /** Уровень угрозы 0: линия «дна» (угрозы не видно). */
    readonly bottomY: number;
    /** Уровень угрозы 1: линия подбородка короля. */
    readonly topY: number;
    /** Слой за королём (например, задняя волна). */
    readonly depthBack: number;
    /** Слой перед королём. */
    readonly depthFront: number;
}

/**
 * Общий интерфейс визуальной оболочки угрозы.
 * Сама угроза — одно число 0..1 (core/threat.ts); рендерер только показывает его.
 */
export interface ThreatRenderer
{
    readonly type: ThreatType;
    /** Новое значение угрозы 0..1. Рендерер может плавно догонять его. */
    setLevel (level: number): void;
    /** Вызывается каждый кадр, пока игра не на паузе. */
    update (time: number, delta: number): void;
    /** Отклик на сбор целевых фишек (рябь, всплеск). amount — на сколько упала угроза. */
    pulse (amount: number): void;
    destroy (): void;
}

export type ThreatRendererFactory = (scene: Phaser.Scene, area: ThreatArea) => ThreatRenderer;

/** Высота линии угрозы для значения level. */
export function threatLineY (area: ThreatArea, level: number): number
{
    return area.bottomY - (area.bottomY - area.topY) * level;
}
