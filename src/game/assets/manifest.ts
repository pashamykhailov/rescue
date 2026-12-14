import type Phaser from 'phaser';
import { KING_ART } from '../../config/gameConfig';
import { MAX_COLORS } from '../../core/level';
import * as P from './placeholders';
import { TEX, tileTextureKey } from './textureKeys';

/**
 * Источник текстуры:
 * - generated — заглушка, нарисованная кодом (функция draw рисует в Graphics размером width × height);
 * - image — файл из public/ (png/webp/jpg), путь относительно корня сайта;
 * - svg — векторный файл из public/, растеризуется в указанный размер.
 */
export type TextureSource =
    | { readonly kind: 'generated'; readonly width: number; readonly height: number; readonly draw: (g: Phaser.GameObjects.Graphics) => void }
    | { readonly kind: 'image'; readonly url: string }
    | { readonly kind: 'svg'; readonly url: string; readonly width: number; readonly height: number };

export interface TextureEntry
{
    readonly key: string;
    readonly source: TextureSource;
}

const gen = (key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void): TextureEntry =>
    ({ key, source: { kind: 'generated', width, height, draw } });

const T = P.TILE_TEXTURE_SIZE;

function tileEntries (): TextureEntry[]
{
    const out: TextureEntry[] = [];

    for (let color = 0; color < MAX_COLORS; color++)
    {
        out.push(gen(tileTextureKey(color, 'none'), T, T, (g) => P.drawTile(g, color)));
        out.push(gen(tileTextureKey(color, 'row'), T, T, (g) => P.drawLineTile(g, color, 'row')));
        out.push(gen(tileTextureKey(color, 'col'), T, T, (g) => P.drawLineTile(g, color, 'col')));
    }

    out.push(gen(TEX.tileBomb, T, T, P.drawBombTile));

    return out;
}

/**
 * Единый манифест всех текстур игры.
 *
 * Чтобы заменить заглушку настоящей графикой, положите файл в public/assets/
 * и замените запись, например:
 *   { key: TEX.kingCalm, source: { kind: 'image', url: 'assets/king-calm.png' } }
 * Ключ остаётся прежним, поэтому игровой код менять не нужно.
 */
export const TEXTURE_MANIFEST: readonly TextureEntry[] = [
    ...tileEntries(),
    gen(TEX.boardCell, 104, 104, P.drawBoardCell),
    gen(TEX.selectRing, T, T, P.drawSelectRing),

    gen(TEX.particleDot, 16, 16, P.drawParticleDot),
    gen(TEX.particleBubble, 24, 24, P.drawParticleBubble),
    gen(TEX.particleSpark, 16, 28, P.drawParticleSpark),
    gen(TEX.particleStar, 32, 32, P.drawParticleStar),
    gen(TEX.fxBeam, 64, 64, P.drawBeam),

    gen(TEX.kingCalm, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'calm')),
    gen(TEX.kingPanic, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'panic')),
    gen(TEX.kingSaved, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'saved')),
    gen(TEX.room, P.ROOM_SIZE.width, P.ROOM_SIZE.height, P.drawRoom),

    gen(TEX.uiButton, 360, 104, (g) => P.drawButton(g, 360, 104)),
    gen(TEX.uiButtonSmall, 220, 88, (g) => P.drawButton(g, 220, 88)),
    gen(TEX.uiPanel, 560, 568, P.drawPanel),
    gen(TEX.uiLevel, 120, 120, (g) => P.drawLevelNode(g, 'open')),
    gen(TEX.uiLevelLocked, 120, 120, (g) => P.drawLevelNode(g, 'locked')),
    gen(TEX.uiLevelDone, 120, 120, (g) => P.drawLevelNode(g, 'done')),
    gen(TEX.iconPause, 64, 66, P.drawIconPause),
    gen(TEX.iconLock, 48, 58, P.drawIconLock),
    gen(TEX.iconCheck, 40, 40, P.drawIconCheck)
];
