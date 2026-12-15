// Базовые типы логики поля. Модуль не зависит от Phaser.

/** Индекс цвета фишки: 0..colors-1. У «цветной бомбы» цвета нет. */
export type ColorIndex = number;

/** Цвет «цветной бомбы» — она не совпадает ни с одним цветом. */
export const NO_COLOR = -1;

/** Цвет радужной фишки: совпадает с любым цветом (но не бомба — у неё special = 'none'). */
export const WILD_COLOR = -2;

/**
 * Вид спецфишки.
 * - none — обычная фишка;
 * - row — очищает весь ряд (создаётся горизонтальным совпадением из 4);
 * - col — очищает всю колонку (создаётся вертикальным совпадением из 4);
 * - colorBomb — убирает все фишки одного цвета (совпадение из 5 в линию).
 */
export type SpecialKind = 'none' | 'row' | 'col' | 'colorBomb';

export interface Tile {
    /** Уникальный id фишки: по нему view сопоставляет спрайт и фишку. */
    readonly id: number;
    readonly color: ColorIndex;
    readonly special: SpecialKind;
}

export interface Pos {
    readonly row: number;
    readonly col: number;
}

/** Генератор случайных чисел в диапазоне [0, 1). Подменяется в тестах. */
export type Rng = () => number;

export const posKey = (p: Pos): string => `${p.row},${p.col}`;

export const samePos = (a: Pos, b: Pos): boolean => a.row === b.row && a.col === b.col;

export const areAdjacent = (a: Pos, b: Pos): boolean =>
    Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
