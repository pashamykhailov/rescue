import type Phaser from 'phaser';
import { HERO_ART, JELLY_KINDS, MOTION, ROOM_THEMES, STYLE_COLORS } from '../../config/gameConfig';
import type { HeroLook } from '../../core/level';
import { DEFAULT_HERO_OUTFIT, MAX_COLORS } from '../../core/level';
import { drawHero, drawHeroBlink, HERO_BLINK } from './heroArt';
import * as P from './placeholders';
import * as W from './worldArt';
import { drawFreezeHaze, drawGem, drawGemRays } from './bonusArt';
import { BRAND_WORD_TEX, drawBrandWord, drawLoadingBg, drawPawStampTexture, drawSuperButton, PAW_STAMP_TEX, SUPER_BUTTON_TEX } from './pawArt';
import { STRINGS } from '../../config/strings';
import { drawArrowIcon, drawCurrentNode, drawDoneNode, drawFadeStrip, drawLockedNode, drawStarIcon, MAP_NODE_TEX } from '../view/map/mapArt';
import { DIFFICULTIES } from '../../core/rescueRun';
import { drawModeIcon, MODE_ICON_SIZE } from './modeArt';
import { drawTourPaw, TOUR_PAW_TEX } from './tourArt';
import { drawTabGlow, drawTabRays, drawTabTile, TAB_IDS, TAB_TEX } from './tabArt';
import { heroTextureKey, tabTextureKey, hudTextureKeys, jellyTextureKeys, mapNodeTextureKey, modeTextureKey, roomAlarmFrameTextureKey, roomDecorTextureKey, roomFrameTextureKey, TEX, tileTextureKey } from './textureKeys';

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

/** Фишки цветов: их перерисовывает «Вид фишек» из магазина. */
export function tileColorEntries (): TextureEntry[]
{
    const out: TextureEntry[] = [];

    for (let color = 0; color < MAX_COLORS; color++)
    {
        out.push(canvas(tileTextureKey(color, 'none'), T, T, (g) => P.drawTile(g, color)));
        out.push(canvas(tileTextureKey(color, 'row'), T, T, (g) => P.drawLineTile(g, color, 'row')));
        out.push(canvas(tileTextureKey(color, 'col'), T, T, (g) => P.drawLineTile(g, color, 'col')));
    }

    return out;
}

function tileEntries (): TextureEntry[]
{
    const out = tileColorEntries();
    out.push(canvas(TEX.tileBomb, T, T, P.drawBombTile));
    // Радужный бриллиант: радиус 40 единиц в поле 128 (запас на обводку и блик).
    out.push(canvas(TEX.gem, 128, 128, (g) =>
    {
        g.translate(64, 64);
        drawGem(g, 40, 0.1);
    }));
    out.push(canvas(TEX.gemRays, 256, 256, (g) => drawGemRays(g, 256)));
    out.push(canvas(TEX.bonusHaze, 128, 128, (g) => drawFreezeHaze(g, 128)));

    return out;
}

/** HUD уровня: общие кремовые детали и плашки/колба для каждого мира. */
function hudEntries (): TextureEntry[]
{
    const { width: pw, height: ph } = P.HUD_PILL;
    const out: TextureEntry[] = [
        canvas(TEX.hudPillCream, pw, ph, (g) => P.drawHudPill(g, STYLE_COLORS.cream, STYLE_COLORS.creamDark)),
        canvas(TEX.hudStopwatch, 48, 48, P.drawHudStopwatch),
        canvas(TEX.hudPauseBars, 30, 34, P.drawHudPauseBars),
        canvas(TEX.superPaw, SUPER_BUTTON_TEX.width, SUPER_BUTTON_TEX.height, (g) => drawSuperButton(g, false)),
        canvas(TEX.superPawGold, SUPER_BUTTON_TEX.width, SUPER_BUTTON_TEX.height, (g) => drawSuperButton(g, true))
    ];

    for (const theme of Object.values(ROOM_THEMES))
    {
        const keys = hudTextureKeys(theme.id);
        const hud = theme.hud;
        out.push(canvas(keys.pill, pw, ph, (g) => P.drawHudPill(g, hud.pill, hud.pillDark)));
        out.push(canvas(keys.alarm, pw, ph, (g) => P.drawHudPill(g, hud.alarm, hud.alarmDark)));
        out.push(canvas(keys.flask, P.HUD_FLASK.width, P.HUD_FLASK.height, (g) => P.drawHudFlask(g, hud.track, hud.flaskDark)));
        out.push(canvas(roomFrameTextureKey(theme.id), P.ROOM_FRAME.width, P.ROOM_FRAME.height, (g) => P.drawRoomFrame(g, theme)));
        // Тревожная рамка: та же форма в цветах паники.
        out.push(canvas(roomAlarmFrameTextureKey(theme.id), P.ROOM_FRAME.width, P.ROOM_FRAME.height,
            (g) => P.drawRoomFrame(g, { ...theme, frame: hud.alarm, frameDark: hud.alarmDark, frameLight: hud.alarmFill })));
    }

    return out;
}

/** Меню, пауза, результат: слои кнопок-желе, значки. */
function uiEntries (): TextureEntry[]
{
    const J = P.JELLY.size;
    const out: TextureEntry[] = [
        canvas(TEX.uiLock, 52, 62, P.drawUiLock),
        canvas(TEX.uiCheck, 48, 48, P.drawUiCheck),
        canvas(TEX.uiSpotlight, P.SPOTLIGHT_SIZE, P.SPOTLIGHT_SIZE, P.drawUiSpotlight),
        canvas(TEX.uiPuff, 48, 48, P.drawUiPuff),
        canvas(TEX.uiSound, P.SETTING_ICON, P.SETTING_ICON, P.drawUiSound),
        canvas(TEX.uiMusic, P.SETTING_ICON, P.SETTING_ICON, P.drawUiMusic),
        canvas(TEX.uiVibrate, P.SETTING_ICON, P.SETTING_ICON, P.drawUiVibrate),
        canvas(TEX.uiEffects, P.SETTING_ICON, P.SETTING_ICON, P.drawUiEffects),
        canvas(TEX.uiSlash, P.SETTING_ICON, P.SETTING_ICON, P.drawUiSlash)
    ];

    for (const [ kind, c ] of Object.entries(JELLY_KINDS))
    {
        const keys = jellyTextureKeys(kind);
        out.push(canvas(keys.base, J, J, (g) => P.drawJellyBase(g, c.dark)));
        out.push(canvas(keys.face, J, J, (g) => P.drawJellyFace(g, c.face)));
    }


    return out;
}

/** Пройденные узлы карты (на них печать): их перерисовывает «Печать» из магазина. */
export function sealEntries (): TextureEntry[]
{
    const { width, height } = MAP_NODE_TEX.small;

    return ([ 'water', 'lava' ] as const).flatMap((world) => [ 0, 1, 2, 3 ].map((stars) =>
        canvas(mapNodeTextureKey(world, 'done', stars), width, height, (g) => drawDoneNode(g, world, stars))));
}

/** Карта уровней: узлы по мирам (пройден с 0–3 звёздами, закрыт, текущий) и значки HUD карты. */
function mapEntries (): TextureEntry[]
{
    const sm = MAP_NODE_TEX.small;
    const cur = MAP_NODE_TEX.current;
    const out: TextureEntry[] = [
        canvas(TEX.mapStar, 48, 48, drawStarIcon),
        canvas(TEX.mapArrow, 48, 48, drawArrowIcon),
        canvas(TEX.mapFade, 8, 128, (g) => drawFadeStrip(g, 8, 128)),
        ...DIFFICULTIES.map((mode) => canvas(modeTextureKey(mode), MODE_ICON_SIZE, MODE_ICON_SIZE, (g) => drawModeIcon(g, mode))),
        ...sealEntries(),
        // Нижнее меню (желейная полка).
        canvas(TEX.tabGlow, 64, 64, drawTabGlow),
        canvas(TEX.tabRays, 256, 256, drawTabRays),
        canvas(TEX.tourPaw, TOUR_PAW_TEX.width, TOUR_PAW_TEX.height, drawTourPaw),
        ...TAB_IDS.map((id) => canvas(tabTextureKey(id), TAB_TEX.size, TAB_TEX.size, (g) => drawTabTile(g, id, 'astronaut')))
    ];

    for (const world of [ 'water', 'lava' ] as const)
    {
        out.push(canvas(mapNodeTextureKey(world, 'locked'), sm.width, sm.height, (g) => drawLockedNode(g, world)));
        out.push(canvas(mapNodeTextureKey(world, 'current'), cur.width, cur.height, (g) => drawCurrentNode(g, world)));
    }

    return out;
}

/**
 * Знак Лапкинса (печать, надпись логотипа, фон загрузки). Экран загрузки рисует их первыми,
 * до остальных текстур (generateTextureEntries в Preload).
 */
export const BRAND_TEXTURES: readonly TextureEntry[] = [
    canvas(TEX.loadBg, 128, 128, (g) => drawLoadingBg(g, 128)),
    canvas(TEX.pawStamp, PAW_STAMP_TEX.big.width, PAW_STAMP_TEX.big.height, (g) => drawPawStampTexture(g, 'big')),
    canvas(TEX.pawStampSmall, PAW_STAMP_TEX.small.width, PAW_STAMP_TEX.small.height, (g) => drawPawStampTexture(g, 'small')),
    canvas(TEX.brandWord, BRAND_WORD_TEX.width, BRAND_WORD_TEX.height, (g) => drawBrandWord(g, STRINGS.heroName, false)),
    canvas(TEX.brandWordDark, BRAND_WORD_TEX.width, BRAND_WORD_TEX.height, (g) => drawBrandWord(g, STRINGS.heroName, true))
];

/**
 * Мишка Лапкинс в одном образе: три состояния и кусок-моргание.
 * Образ по умолчанию рисуется при загрузке (он в меню), остальные — когда уровень с ними открывается
 * (ensureHeroTextures в loadTextures.ts), чтобы загрузка не росла с числом образов.
 */
export function heroTextureEntries (outfit: HeroLook): TextureEntry[]
{
    const { width: w, height: h, unit } = HERO_ART;

    return [
        canvas(heroTextureKey(outfit, 'calm'), w, h, (g) => drawHero(g, outfit, 'calm')),
        canvas(heroTextureKey(outfit, 'panic'), w, h, (g) => drawHero(g, outfit, 'panic')),
        canvas(heroTextureKey(outfit, 'saved'), w, h, (g) => drawHero(g, outfit, 'saved')),
        canvas(heroTextureKey(outfit, 'blink'), HERO_BLINK.width * unit, HERO_BLINK.height * unit, (g) => drawHeroBlink(g, outfit))
    ];
}

/**
 * Единый манифест всех текстур игры.
 *
 * Чтобы заменить заглушку настоящей графикой, положите файл в public/assets/
 * и замените запись, например:
 *   { key: TEX.roomFlag, source: { kind: 'image', url: 'assets/room-flag.png' } }
 * Ключ остаётся прежним, поэтому игровой код менять не нужно.
 */
export const TEXTURE_MANIFEST: readonly TextureEntry[] = [
    ...BRAND_TEXTURES,
    ...tileEntries(),
    canvas(TEX.boardCell, 104, 104, P.drawBoardCell),
    canvas(TEX.selectRing, T, T, P.drawSelectRing),
    canvas(TEX.reliefPill, P.RELIEF_PILL.width, P.RELIEF_PILL.height, P.drawReliefPill),
    canvas(TEX.fxGloss, T * MOTION.glossFrames, T, (g) => P.drawGlossFrames(g, MOTION.glossFrames)),
    canvas(TEX.fxRing, 96, 96, P.drawRing),
    canvas(TEX.fxVignette, 128, 128, P.drawVignette),
    canvas(TEX.fxSweat, 24, 32, P.drawSweatDrop),
    canvas(TEX.roomFlag, 40, 40, P.drawRoomFlag),
    canvas(TEX.roomLeaf, 40, 48, P.drawRoomLeaf),
    canvas(TEX.roomStar, 44, 44, P.drawRoomStar),

    gen(TEX.particleDot, 16, 16, P.drawParticleDot),
    gen(TEX.particleBubble, 24, 24, P.drawParticleBubble),
    gen(TEX.particleSpark, 16, 28, P.drawParticleSpark),
    gen(TEX.particleStar, 32, 32, P.drawParticleStar),
    gen(TEX.fxBeam, 64, 64, P.drawBeam),

    ...heroTextureEntries(DEFAULT_HERO_OUTFIT),
    canvas(TEX.wallTopShade, 4, 64, P.drawWallTopShade),
    canvas(TEX.wallWash, 4, 64, P.drawWallWash),
    canvas(TEX.waterBubble, 24, 24, P.drawWaterBubble),
    canvas(TEX.waterDepth, 4, 64, P.drawWaterDepth),
    canvas(TEX.glowDot, 32, 32, P.drawGlowDot),
    canvas(TEX.lavaDepth, 4, 128, P.drawLavaDepth),
    canvas(TEX.threatLeaf, W.THREAT_LEAF.width, W.THREAT_LEAF.height, W.drawThreatLeaf),
    canvas(TEX.threatShade, 4, 64, W.drawThreatShade),
    canvas(roomDecorTextureKey('sand'), W.ROOM_WINDOW.width, W.ROOM_WINDOW.height, W.drawSandWindow),
    canvas(roomDecorTextureKey('snow'), W.ROOM_WINDOW.width, W.ROOM_WINDOW.height, W.drawSnowWindow),
    canvas(roomDecorTextureKey('air'), W.ROOM_WINDOW.width, W.ROOM_WINDOW.height, W.drawAirPorthole),
    canvas(TEX.roomMonstera, W.ROOM_MONSTERA.width, W.ROOM_MONSTERA.height, W.drawMonstera),
    ...W.THREAT_FLOWER_COLORS.map((col, i) => canvas(`${TEX.threatFlower}-${i}`, W.THREAT_FLOWER, W.THREAT_FLOWER, (g) => W.drawThreatFlower(g, col))),

    ...hudEntries(),

    ...uiEntries(),

    ...mapEntries()
];
