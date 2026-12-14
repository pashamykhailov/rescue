import type { ColorIndex, SpecialKind } from '../../core/types';

// Ключи всех текстур. Игровой код обращается к графике только через эти ключи,
// поэтому замена заглушек на настоящую графику не трогает логику.

export const TEX = {
    tileBomb: 'tile-bomb',
    boardCell: 'board-cell',
    selectRing: 'select-ring',
    particleDot: 'particle-dot',
    particleBubble: 'particle-bubble',
    particleSpark: 'particle-spark',
    particleStar: 'particle-star',
    fxBeam: 'fx-beam',
    kingCalm: 'king-calm',
    kingPanic: 'king-panic',
    kingSaved: 'king-saved',
    room: 'room',
    uiButton: 'ui-button',
    uiButtonSmall: 'ui-button-small',
    uiPanel: 'ui-panel',
    uiLevel: 'ui-level',
    uiLevelLocked: 'ui-level-locked',
    uiLevelDone: 'ui-level-done',
    iconPause: 'icon-pause',
    iconLock: 'icon-lock',
    iconCheck: 'icon-check'
} as const;

/** Ключ текстуры фишки по её цвету и виду. */
export function tileTextureKey (color: ColorIndex, special: SpecialKind): string
{
    switch (special)
    {
        case 'colorBomb':
            return TEX.tileBomb;
        case 'row':
            return `tile-${color}-row`;
        case 'col':
            return `tile-${color}-col`;
        default:
            return `tile-${color}`;
    }
}
