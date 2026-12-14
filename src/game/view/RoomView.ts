import Phaser from 'phaser';
import type { RoomTheme } from '../../config/gameConfig';
import { DEPTH, LAYOUT, ROOM } from '../../config/gameConfig';
import { ROOM_FRAME } from '../assets/placeholders';
import { roomAlarmFrameTextureKey, roomFrameTextureKey, TEX } from '../assets/textureKeys';
import { safeInsets } from './safeArea';

/** Геометрия комнаты-коробки в координатах сцены. */
export interface RoomGeometry
{
    /** Внутренняя часть (стена), куда наливается жидкость. */
    readonly innerLeft: number;
    readonly innerRight: number;
    readonly innerTop: number;
    /** Пол коробки = дно жидкости. */
    readonly floorY: number;
    /** Верх рамки (над ним на вытянутых экранах помещается HUD). */
    readonly frameTop: number;
    /** Ноги короля (верх кубика «К»). */
    readonly kingFeetY: number;
    /** true — вытянутый экран: строка HUD над рамкой; false — HUD внутри комнаты (9:16, планшеты). */
    readonly tall: boolean;
    /** Центр строки HUD (уровень, таймер, пауза). */
    readonly hudY: number;
    /** Во сколько раз комната выше, чем на 9:16 (1..ROOM.growMax): во столько крупнее король, кубики и цифра. */
    readonly grow: number;
    /** Множитель масштаба короля: на вытянутых экранах = grow, при HUD внутри комнаты — чуть меньше (корона не упирается в таймер). */
    readonly kingScale: number;
    /** Тревожная рамка поверх обычной (прозрачна, пока нет паники) и виньетка по краям стены. */
    readonly alarmFrame: Phaser.GameObjects.NineSlice;
    readonly vignette: Phaser.GameObjects.Image;
}

/** Верх рамки и строка HUD для видимой области: на вытянутых экранах HUD над рамкой, иначе — внутри. */
function roomLayout (vis: Phaser.Geom.Rectangle, insetTop: number): { frameTop: number; hudY: number; tall: boolean }
{
    // «Чёлка» (safe-area-inset-top): строка HUD опускается под неё.
    const hudTop = vis.top + Math.max(ROOM.hudTopMargin, insetTop + ROOM.insetGap);
    const tallFrameTop = hudTop + ROOM.hudBand + ROOM.hudGap;

    if (tallFrameTop <= ROOM.tallFrameTopMax)
    {
        return { frameTop: tallFrameTop, hudY: hudTop + ROOM.hudBand / 2 - 6, tall: true };
    }

    return { frameTop: ROOM.frameTop, hudY: Math.max(vis.top + insetTop, ROOM.frameTop + ROOM.frameWidth) + ROOM.compactHudY, tall: false };
}

/** Шаг и ширина диагональных полос фона — как у фона поля в BoardView (полосы стыкуются). */
const BG_STRIPE = 46;
/** В BoardView полосы — это x + y ∈ [−720 + 92k, −674 + 92k]. */
const BG_PHASE = -720;

/**
 * Комната-коробка из макета dir-mix: толстая скруглённая рамка с толщиной, обои в полоску,
 * гирлянда (флажки днём, лампочки вечером), кубики «А К Б» под королём. Рисуется один раз;
 * цвета и гирлянда берутся из темы (RoomTheme выбирается по типу угрозы).
 * Снаружи коробки (поля по бокам и сверху) — фон мира с диагональными полосами: он же закрывает
 * досыпающиеся сверху фишки.
 */
export function buildRoom (scene: Phaser.Scene, vis: Phaser.Geom.Rectangle, theme: RoomTheme): RoomGeometry
{
    const bgTheme = theme.board;
    const trayTop = LAYOUT.board.y - LAYOUT.trayPad;
    const left = Math.min(0, vis.left) + ROOM.sideMargin;
    const right = Math.max(LAYOUT.board.x * 2 + LAYOUT.board.width, vis.right) - ROOM.sideMargin;
    // На вытянутых экранах рамка ниже, а над ней — строка HUD (как в макете); на 9:16 верх рамки за краем.
    const { frameTop, hudY, tall } = roomLayout(vis, safeInsets(scene).top);
    const fw = ROOM.frameWidth;
    const innerLeft = left + fw;
    const innerRight = right - fw;
    const innerTop = frameTop + fw;
    const floorY = ROOM.frameBottom - fw;
    const grow = Phaser.Math.Clamp(1 + ((floorY - innerTop) / ROOM.baseInnerHeight - 1) * ROOM.growGain, 1, ROOM.growMax);

    // ---------- фон мира над лотком ----------
    const cover = scene.add.graphics().setDepth(DEPTH.rescue - 1);
    const cl = vis.left - 8;
    const cr = vis.right + 8;
    const ct = vis.top - 8;
    const cb = trayTop;

    cover.fillStyle(bgTheme.bg, 1);
    cover.fillRect(cl, ct, cr - cl, cb - ct);
    cover.fillStyle(bgTheme.bgStripe, 1);

    const period = BG_STRIPE * 2;
    let c = cl + ct - period;
    c -= ((c - BG_PHASE) % period + period) % period;

    for (; c < cr + cb; c += period)
    {
        cover.fillPoints([
            new Phaser.Math.Vector2(c - ct, ct),
            new Phaser.Math.Vector2(c + BG_STRIPE - ct, ct),
            new Phaser.Math.Vector2(c + BG_STRIPE - cb, cb),
            new Phaser.Math.Vector2(c - cb, cb)
        ], true);
    }

    // ---------- стена: обои в полоску ----------
    const wall = scene.add.graphics().setDepth(DEPTH.rescue);
    // Чуть заходит под рамку, но со скруглёнными углами — иначе углы торчат из-за скругления рамки.
    const wl = innerLeft - 4;
    const wr = innerRight + 4;
    const wt = innerTop - 4;
    const wh = floorY - innerTop + 8;

    wall.fillStyle(theme.wall, 1);
    wall.fillRoundedRect(wl, wt, wr - wl, wh, 24);
    wall.fillStyle(theme.wallStripe, 1);

    for (let x = innerLeft + 18; x < innerRight - 4; x += 70)
    {
        wall.fillRect(x, wt, Math.min(31, innerRight - x), wh);
    }

    // Тень под верхней кромкой (днём тёплая и узкая, вечером — тёмная и глубокая).
    scene.add.image(innerLeft, innerTop, TEX.wallTopShade)
        .setOrigin(0)
        .setDisplaySize(innerRight - innerLeft, theme.topShade.height)
        .setTint(theme.topShade.color)
        .setAlpha(theme.topShade.alpha)
        .setDepth(DEPTH.rescue);

    // ---------- гирлянда ----------
    // Над светом лавы на стене (он — слой угрозы depthWall) и над цифрой.
    const garland = scene.add.graphics().setDepth(DEPTH.rescue + 0.7);
    const gy = innerTop + 22;
    const sag = 22;
    const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(innerLeft, gy),
        new Phaser.Math.Vector2((innerLeft + innerRight) / 2, gy + sag),
        new Phaser.Math.Vector2(innerRight, gy)
    );

    garland.lineStyle(theme.garland === 'lights' ? 3 : 3.7, theme.garlandWire, 1);
    garland.strokePoints(curve.getPoints(32), false);

    const at = new Phaser.Math.Vector2();
    const colors = theme.garlandColors;

    if (theme.garland === 'flags')
    {
        const flags = Math.max(6, Math.round((innerRight - innerLeft) / 58));

        // Флажки — отдельные картинки, каждый качается на шнурке (по твину на флажок, без кода в кадре).
        for (let i = 0; i < flags; i++)
        {
            curve.getPoint((i + 0.5) / flags, at);
            const flag = scene.add.image(at.x, at.y - 2, TEX.roomFlag)
                .setOrigin(0.5, 0.05)
                .setTint(colors[i % colors.length])
                .setAngle(i % 2 ? 4 : -4)
                .setDepth(DEPTH.rescue + 0.7);
            scene.tweens.add({
                targets: flag,
                angle: i % 2 ? -4 : 4,
                duration: 1100 + (i * 173) % 600,
                delay: (i * 97) % 500,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
    }
    else
    {
        // Вечер: тёплые лампочки с мягким ореолом, который чуть мерцает (по твину на ореол, без кода в кадре).
        const bulbs = Math.max(7, Math.round((innerRight - innerLeft) / 54));

        for (let i = 0; i < bulbs; i++)
        {
            curve.getPoint((i + 0.5) / bulbs, at);
            const halo = scene.add.image(at.x, at.y + 14, TEX.glowDot)
                .setDisplaySize(60, 60)
                .setBlendMode(Phaser.BlendModes.ADD)
                .setAlpha(0.42)
                .setDepth(DEPTH.rescue + 0.65);
            scene.tweens.add({
                targets: halo,
                alpha: 0.22,
                duration: 900 + (i * 377) % 700,
                delay: (i * 211) % 800,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            garland.fillStyle(theme.garlandWire, 1);
            garland.fillRoundedRect(at.x - 5, at.y - 2, 10, 10, 3);
            garland.fillStyle(colors[i % colors.length], 1);
            garland.fillEllipse(at.x, at.y + 15, 16, 20);
            garland.fillStyle(0xffffff, 0.8);
            garland.fillCircle(at.x - 2.5, at.y + 12, 2.5);
        }
    }

    // ---------- кубики «А Б К» под королём ----------
    const bw = ROOM.blockWidth * grow;
    const bh = ROOM.blockHeight * grow;
    const kx = ROOM.kingX;
    const blockDepth = DEPTH.rescue + 1.5;

    // Один ряд: король стоит на «К», по бокам «А» и «Б». Так он ниже и вода к середине угрозы
    // доходит до мантии, как в макете (угроза 1 = подбородок).
    scene.add.image(kx - bw * 1.5 - 3, floorY - bh, TEX.roomBlockA).setOrigin(0).setScale(grow).setDepth(blockDepth);
    scene.add.image(kx + bw * 0.5 + 3, floorY - bh, TEX.roomBlockB).setOrigin(0).setScale(grow).setDepth(blockDepth + 0.01);
    scene.add.image(kx - bw / 2, floorY - bh, TEX.roomBlockK).setOrigin(0).setScale(grow).setDepth(blockDepth + 0.02);

    // ---------- виньетка паники (над жидкостью и королём, под рамкой) ----------
    const vignette = scene.add.image(innerLeft - 4, innerTop - 4, TEX.fxVignette)
        .setOrigin(0)
        .setDisplaySize(innerRight - innerLeft + 8, floorY - innerTop + 8)
        .setTint(theme.hud.alarmFill)
        .setAlpha(0)
        .setVisible(false)
        .setDepth(DEPTH.rescue + 3.6);

    // ---------- рамка коробки (поверх жидкости) ----------
    const frameArgs = [ right - left, ROOM.frameBottom - frameTop + ROOM_FRAME.thickness,
        ROOM_FRAME.slice, ROOM_FRAME.slice, ROOM_FRAME.slice, ROOM_FRAME.sliceBottom ] as const;
    scene.add.nineslice(left, frameTop, roomFrameTextureKey(theme.id), undefined, ...frameArgs)
        .setOrigin(0).setDepth(DEPTH.rescue + 4);
    // Тревожная рамка той же формы: при панике пульсирует поверх обычной.
    const alarmFrame = scene.add.nineslice(left, frameTop, roomAlarmFrameTextureKey(theme.id), undefined, ...frameArgs)
        .setOrigin(0).setDepth(DEPTH.rescue + 4.01).setAlpha(0).setVisible(false);

    // ---------- свет угрозы на верхней кромке лотка (вечер) ----------
    if (theme.trayGlow > 0)
    {
        const tl = LAYOUT.board.x - LAYOUT.trayPad;
        const tw = LAYOUT.board.width + LAYOUT.trayPad * 2;
        const glow = (depth: number) => scene.add.image(tl, trayTop - 4, TEX.wallTopShade)
            .setOrigin(0)
            .setDisplaySize(tw, 30)
            .setTint(0xff8232)
            .setAlpha(theme.trayGlow)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(depth);
        // Под фишками (они на DEPTH.tiles), над лотком.
        const under = glow(DEPTH.boardBack + 0.5);
        // Верх лотка над первым рядом закрыт полосой поверх досыпающихся фишек (BoardView, DEPTH.spawnCover):
        // та же подсветка ещё раз над ней, обрезанная по этой полосе, — шов не виден.
        const coverH = LAYOUT.board.y - (trayTop - 4);
        glow(DEPTH.spawnCover + 0.01).setCrop(0, 0, under.frame.width, under.frame.height * coverH / 30);
    }

    return {
        innerLeft,
        innerRight,
        innerTop,
        floorY,
        frameTop,
        kingFeetY: floorY - bh + 8 * grow,
        tall,
        hudY,
        grow,
        kingScale: tall ? grow : ROOM.compactKingScale,
        alarmFrame,
        vignette
    };
}
