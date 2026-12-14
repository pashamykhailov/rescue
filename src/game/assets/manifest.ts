import type Phaser from 'phaser';
import { JELLY_KINDS, KING_ART, LEVEL_NODE_COLORS, MOTION, ROOM, ROOM_THEMES, STYLE_COLORS } from '../../config/gameConfig';
import { MAX_COLORS } from '../../core/level';
import * as P from './placeholders';
import { hudTextureKeys, jellyTextureKeys, levelNodeTextureKeys, roomAlarmFrameTextureKey, TEX, tileTextureKey } from './textureKeys';

/**
 * Источник текстуры:
 * - generated — заглушка, нарисованная кодом (функция draw рисует в Graphics размером width × height);
 * - canvas — нарисованная кодом в Canvas 2D (градиенты, кривые), запекается один раз в CanvasTexture;
 * - image — файл из public/ (png/webp/jpg), путь относительно корня сайта;
 * - svg — векторный файл из public/, растеризуется в указанный размер.
 */
export type TextureSource =
    | { readonly kind: 'generated'; readonly width: number; readonly height: number; readonly draw: (g: Phaser.GameObjects.Graphics) => void }
    | { readonly kind: 'canvas'; readonly width: number; readonly height: number; readonly draw: (ctx: CanvasRenderingContext2D) => void }
    | { readonly kind: 'image'; readonly url: string }
    | { readonly kind: 'svg'; readonly url: string; readonly width: number; readonly height: number };

export interface TextureEntry
{
    readonly key: string;
    readonly source: TextureSource;
}

const gen = (key: string, width: number, height: number, draw: (g: Phaser.GameObjects.Graphics) => void): TextureEntry =>
    ({ key, source: { kind: 'generated', width, height, draw } });

const canvas = (key: string, width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void): TextureEntry =>
    ({ key, source: { kind: 'canvas', width, height, draw } });

const T = P.TILE_TEXTURE_SIZE;

function tileEntries (): TextureEntry[]
{
    const out: TextureEntry[] = [];

    for (let color = 0; color < MAX_COLORS; color++)
    {
        out.push(canvas(tileTextureKey(color, 'none'), T, T, (g) => P.drawTile(g, color)));
        out.push(canvas(tileTextureKey(color, 'row'), T, T, (g) => P.drawLineTile(g, color, 'row')));
        out.push(canvas(tileTextureKey(color, 'col'), T, T, (g) => P.drawLineTile(g, color, 'col')));
    }

    out.push(canvas(TEX.tileBomb, T, T, P.drawBombTile));

    return out;
}

/** HUD уровня: общие кремовые детали и плашки/колба для каждого мира. */
function hudEntries (): TextureEntry[]
{
    const { width: pw, height: ph } = P.HUD_PILL;
    const out: TextureEntry[] = [
        canvas(TEX.hudPillCream, pw, ph, (g) => P.drawHudPill(g, STYLE_COLORS.cream, STYLE_COLORS.creamDark)),
        canvas(TEX.hudStopwatch, 48, 48, P.drawHudStopwatch),
        canvas(TEX.hudPauseBars, 30, 34, P.drawHudPauseBars)
    ];

    for (const theme of Object.values(ROOM_THEMES))
    {
        const keys = hudTextureKeys(theme.id);
        const hud = theme.hud;
        out.push(canvas(keys.pill, pw, ph, (g) => P.drawHudPill(g, hud.pill, hud.pillDark)));
        out.push(canvas(keys.alarm, pw, ph, (g) => P.drawHudPill(g, hud.alarm, hud.alarmDark)));
        out.push(canvas(keys.flask, P.HUD_FLASK.width, P.HUD_FLASK.height, (g) => P.drawHudFlask(g, hud.track, hud.flaskDark)));
        // Тревожная рамка: та же форма в цветах паники.
        out.push(canvas(roomAlarmFrameTextureKey(theme.id), P.ROOM_FRAME.width, P.ROOM_FRAME.height,
            (g) => P.drawRoomFrame(g, { ...theme, frame: hud.alarm, frameDark: hud.alarmDark, frameLight: hud.alarmFill })));
    }

    return out;
}

/** Меню, пауза, результат: слои кнопок-желе, узлы уровней по мирам, значки. */
function uiEntries (): TextureEntry[]
{
    const J = P.JELLY.size;
    const N = P.LEVEL_NODE.size;
    const out: TextureEntry[] = [
        canvas(TEX.uiLock, 52, 62, P.drawUiLock),
        canvas(TEX.uiCheck, 48, 48, P.drawUiCheck),
        canvas(TEX.uiPuff, 48, 48, P.drawUiPuff),
        canvas(TEX.uiSound, P.SETTING_ICON, P.SETTING_ICON, P.drawUiSound),
        canvas(TEX.uiMusic, P.SETTING_ICON, P.SETTING_ICON, P.drawUiMusic),
        canvas(TEX.uiVibrate, P.SETTING_ICON, P.SETTING_ICON, P.drawUiVibrate),
        canvas(TEX.uiSlash, P.SETTING_ICON, P.SETTING_ICON, P.drawUiSlash)
    ];

    for (const [ kind, c ] of Object.entries(JELLY_KINDS))
    {
        const keys = jellyTextureKeys(kind);
        out.push(canvas(keys.base, J, J, (g) => P.drawJellyBase(g, c.dark)));
        out.push(canvas(keys.face, J, J, (g) => P.drawJellyFace(g, c.face)));
    }

    for (const [ world, states ] of Object.entries(LEVEL_NODE_COLORS))
    {
        for (const [ state, c ] of Object.entries(states))
        {
            const keys = levelNodeTextureKeys(world, state);
            out.push(canvas(keys.base, N, N, (g) => P.drawNodeBase(g, c.dark)));
            out.push(canvas(keys.face, N, N, (g) => P.drawNodeFace(g, c.face)));
        }
    }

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
    canvas(TEX.boardCell, 104, 104, P.drawBoardCell),
    canvas(TEX.selectRing, T, T, P.drawSelectRing),
    canvas(TEX.reliefPill, P.RELIEF_PILL.width, P.RELIEF_PILL.height, P.drawReliefPill),
    canvas(TEX.fxGloss, T * MOTION.glossFrames, T, (g) => P.drawGlossFrames(g, MOTION.glossFrames)),
    canvas(TEX.fxRing, 96, 96, P.drawRing),
    canvas(TEX.fxVignette, 128, 128, P.drawVignette),
    canvas(TEX.fxSweat, 24, 32, P.drawSweatDrop),
    canvas(TEX.kingBlink, P.KING_BLINK.width, P.KING_BLINK.height, P.drawKingBlink),
    canvas(TEX.roomFlag, 40, 40, P.drawRoomFlag),

    gen(TEX.particleDot, 16, 16, P.drawParticleDot),
    gen(TEX.particleBubble, 24, 24, P.drawParticleBubble),
    gen(TEX.particleSpark, 16, 28, P.drawParticleSpark),
    gen(TEX.particleStar, 32, 32, P.drawParticleStar),
    gen(TEX.fxBeam, 64, 64, P.drawBeam),

    canvas(TEX.kingCalm, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'calm')),
    canvas(TEX.kingPanic, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'panic')),
    canvas(TEX.kingSaved, KING_ART.width, KING_ART.height, (g) => P.drawKing(g, 'saved')),
    canvas(TEX.roomFrame, P.ROOM_FRAME.width, P.ROOM_FRAME.height, (g) => P.drawRoomFrame(g, ROOM_THEMES.water)),
    canvas(TEX.roomFrameLava, P.ROOM_FRAME.width, P.ROOM_FRAME.height, (g) => P.drawRoomFrame(g, ROOM_THEMES.lava)),
    canvas(TEX.roomBlockA, ROOM.blockWidth, ROOM.blockHeight, (g) => P.drawRoomBlock(g, 'А', '#C42446')),
    canvas(TEX.roomBlockB, ROOM.blockWidth, ROOM.blockHeight, (g) => P.drawRoomBlock(g, 'Б', '#1A55C4')),
    canvas(TEX.roomBlockK, ROOM.blockWidth, ROOM.blockHeight, (g) => P.drawRoomBlock(g, 'К', '#C42446')),
    canvas(TEX.wallTopShade, 4, 64, P.drawWallTopShade),
    canvas(TEX.wallWash, 4, 64, P.drawWallWash),
    canvas(TEX.waterBubble, 24, 24, P.drawWaterBubble),
    canvas(TEX.waterDepth, 4, 64, P.drawWaterDepth),
    canvas(TEX.glowDot, 32, 32, P.drawGlowDot),
    canvas(TEX.lavaDepth, 4, 128, P.drawLavaDepth),

    ...hudEntries(),

    ...uiEntries()
];
