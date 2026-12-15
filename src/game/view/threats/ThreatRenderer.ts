import type Phaser from 'phaser';
import { RESCUE } from '../../../config/gameConfig';
import type { ThreatType } from '../../../core/level';
import type { HeroView } from '../HeroView';

/** Где рисуется угроза (в координатах безопасной области). */
export interface ThreatArea
{
    readonly left: number;
    readonly right: number;
    /** Уровень угрозы 0: линия «дна» (угрозы не видно). */
    readonly bottomY: number;
    /** Уровень угрозы 1: линия подбородка мишки. */
    readonly topY: number;
    /**
     * Необязательно: линия порога паники (RESCUE.panicThreshold) — грудь мишки. Шкала тогда ломаная:
     * от дна до груди и от груди до подбородка — каждый отрезок со своим шагом на процент. Только картинка,
     * игровое значение угрозы не меняется.
     */
    readonly panicY?: number;
    /** Необязательно: верх стены (потолок комнаты) — оттуда сыплется песок, свисают лианы. */
    readonly ceilingY?: number;
    /** Необязательно: центр головы мишки и её радиус по x (пузырь воздуха в космосе, лиана вокруг мишки). */
    readonly heroX?: number;
    readonly headY?: number;
    readonly headR?: number;
    /** Слой стены: над обоями, но под огромной цифрой угрозы (например, свет лавы на стене). */
    readonly depthWall: number;
    /** Слой за мишкой (например, задняя волна). */
    readonly depthBack: number;
    /** Слой перед мишкой. */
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
    /**
     * Необязательно: текущая (сглаженная, с волной) линия поверхности угрозы в точке x.
     * По ней огромная цифра угрозы на стене понимает, какая её часть «под водой».
     */
    surfaceAt? (x: number): number;
    /** Необязательно: пауза собственных эмиттеров частиц (твины и таймеры останавливает сцена). */
    setPaused? (paused: boolean): void;
    /**
     * Необязательно: финальный кадр для экрана результата. won — угроза сразу 0 и победная картинка мира,
     * иначе — угроза 1 (смешной провал). Мишку в нужное состояние ставит сама сцена.
     */
    finale? (won: boolean): void;
    /** Необязательно: в сцене помощник — мишка занят, время сцены почти стоит. */
    setHelper? (on: boolean): void;
    destroy (): void;
}

/**
 * Фабрика рендерера. hero — мишка уровня: сцена выживания может двигать его (setPose) —
 * плавать в круге, качаться на лиане, парить в невесомости.
 */
export type ThreatRendererFactory = (scene: Phaser.Scene, area: ThreatArea, hero: HeroView) => ThreatRenderer;

/** Высота линии угрозы для значения level. */
export function threatLineY (area: ThreatArea, level: number): number
{
    const panicY = area.panicY;

    if (panicY === undefined)
    {
        return area.bottomY - (area.bottomY - area.topY) * level;
    }

    const p = RESCUE.panicThreshold;

    return level <= p
        ? area.bottomY - (area.bottomY - panicY) * (level / p)
        : panicY - (panicY - area.topY) * ((level - p) / (1 - p));
}
