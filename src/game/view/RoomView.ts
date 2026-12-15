import Phaser from 'phaser';
import type { RoomTheme } from '../../config/gameConfig';
import { DEPTH, LAYOUT, ROOM } from '../../config/gameConfig';
import { ROOM_FRAME } from '../assets/placeholders';
import { roomAlarmFrameTextureKey, roomDecorTextureKey, roomFrameTextureKey, TEX } from '../assets/textureKeys';
import { ROOM_WINDOW } from '../assets/worldArt';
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
    /** Ступни мишки (он стоит на полу комнаты). */
    readonly heroFeetY: number;
    /** true — вытянутый экран: строка HUD над рамкой; false — HUD внутри комнаты (9:16, планшеты). */
    readonly tall: boolean;
    /** Центр строки HUD (уровень, таймер, пауза). */
    readonly hudY: number;
    /** Во сколько раз комната выше, чем на 9:16 (1..ROOM.growMax): во столько крупнее мишка и цифра. */
    readonly grow: number;
    /** Множитель масштаба мишки: на вытянутых экранах = grow, при HUD внутри комнаты — чуть меньше (шапки не упираются в HUD). */
    readonly heroScale: number;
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
 * гирлянда (флажки днём, лампочки вечером), мишка стоит на полу. Рисуется один раз;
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

    // Сцена выживания: полосы, рисунок стены и гирлянду заменяет рисунок мира от рендерера угрозы.
    if (!theme.scene)
    {
        decorateWall(scene, theme, wall, innerLeft, innerRight, innerTop, floorY, wt, wh, grow);
    }

    // ---------- виньетка паники (над жидкостью и мишкой, под рамкой) ----------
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
        heroFeetY: floorY - ROOM.heroFloorLift * grow,
        tall,
        hudY,
        grow,
        heroScale: tall ? Math.min(grow, ROOM.tallHeroGrowMax) : ROOM.compactHeroScale,
        alarmFrame,
        vignette
    };
}


/** Обычная комната: полосы обоев, тень под кромкой, рисунок стены мира и гирлянда. */
function decorateWall (scene: Phaser.Scene, theme: RoomTheme, wall: Phaser.GameObjects.Graphics, innerLeft: number, innerRight: number,
    innerTop: number, floorY: number, wt: number, wh: number, grow: number): void
{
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

    // ---------- рисунок стены мира (окно, иллюминатор, листья) ----------
    addWallDecor(scene, theme, innerLeft, innerRight, innerTop, floorY, grow);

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

    if (theme.garland !== 'lights')
    {
        // Флажки (днём), листочки (джунгли) или звёздочки (космос) — одна логика, разная картинка.
        const tex = theme.garland === 'leaves' ? TEX.roomLeaf : theme.garland === 'stars' ? TEX.roomStar : TEX.roomFlag;
        const flags = Math.max(6, Math.round((innerRight - innerLeft) / 58));

        // Флажки — отдельные картинки, каждый качается на шнурке (по твину на флажок, без кода в кадре).
        for (let i = 0; i < flags; i++)
        {
            curve.getPoint((i + 0.5) / flags, at);
            const flag = scene.add.image(at.x, at.y - 2, tex)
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

}

/**
 * Рисунок на стене (новые миры, направление «Яркий день»): окно с видом слева над огромной цифрой
 * (цифра может немного заходить на него), снежинки, листья монстеры, панели обшивки.
 * Вода и лава — без рисунка (как были).
 */
function addWallDecor (scene: Phaser.Scene, theme: RoomTheme, innerLeft: number, innerRight: number, innerTop: number, floorY: number, grow: number): void
{
    const depth = DEPTH.rescue + 0.05;
    const id = theme.id;
    // Верх огромной цифры (как в RescueView: база и кегль растут с высотой комнаты).
    const numeralTop = floorY - ROOM.numeralLift - (grow - 1) * 200 - ROOM.numeralFont * grow * 0.72;
    // Над окном — плашка «Собирай» и гирлянда.
    const topLimit = innerTop + 96;

    if (id === 'sand' || id === 'snow' || id === 'air')
    {
        const avail = numeralTop + 40 - topLimit;
        const s = Phaser.Math.Clamp(avail / ROOM_WINDOW.height, 0.55, 0.9);
        scene.add.image(innerLeft + 26 + (ROOM_WINDOW.width * s) / 2, numeralTop + 40, roomDecorTextureKey(id))
            .setOrigin(0.5, 1)
            .setScale(s)
            .setDepth(depth);
    }

    const g = scene.add.graphics().setDepth(depth);

    if (id === 'snow')
    {
        // Белые снежинки на обоях.
        g.lineStyle(3.5, 0xffffff, 0.8);

        for (let i = 0; i < 7; i++)
        {
            const x = innerLeft + 290 + (i % 4) * 96;
            const y = topLimit + Math.floor(i / 4) * 130 + (i % 2) * 36;
            const r = 13;

            for (let k = 0; k < 6; k++)
            {
                const a = (k / 6) * Math.PI * 2;
                g.lineBetween(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r);
                g.lineBetween(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, x + Math.cos(a + 0.5) * r * 0.8, y + Math.sin(a + 0.5) * r * 0.8);
            }
        }
    }
    else if (id === 'air')
    {
        // Панели обшивки каюты: швы и заклёпки.
        g.lineStyle(3, 0x5a4cb8, 0.16);
        g.fillStyle(0x5a4cb8, 0.18);

        for (let y = innerTop + 130; y < floorY; y += 120)
        {
            g.lineBetween(innerLeft, y, innerRight, y);

            for (let x = innerLeft + 22; x < innerRight; x += 64)
            {
                g.fillCircle(x, y + 11, 3);
            }
        }

        for (let x = innerLeft + 150; x < innerRight; x += 205)
        {
            g.lineBetween(x, innerTop, x, floorY);
        }
    }
    else if (id === 'vines')
    {
        // Большие полупрозрачные листья монстеры на обоях.
        const W = innerRight - innerLeft;
        const H = floorY - innerTop;
        for (const [ fx, fy, sc, rot ] of [ [ 0.2, 0.36, 1.15, -0.4 ], [ 0.86, 0.58, 1, 0.6 ], [ 0.7, 0.24, 0.75, 2.2 ] ] as const)
        {
            scene.add.image(innerLeft + W * fx, innerTop + H * fy, TEX.roomMonstera)
                .setScale(sc)
                .setRotation(rot)
                .setTint(0x5bb450)
                .setAlpha(0.32)
                .setDepth(depth);
        }
    }
}
