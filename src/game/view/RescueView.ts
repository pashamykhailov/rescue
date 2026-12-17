import Phaser from 'phaser';
import type { HudTheme } from '../../config/gameConfig';
import { DEPTH, HERO_ART, REACTIONS, RESCUE, ROOM, roomThemeFor, SAFE_AREA, STYLE_COLORS } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import type { LevelData } from '../../core/level';
import type { RoomTheme } from '../../config/gameConfig';
import { colorIndexOf } from '../../core/level';
import { worldOfThreat } from '../../core/chapters';
import type { WorldId } from '../../core/chapters';
import { SURPRISE_RULES } from '../../core/surprises';
import { HERO_LINES } from '../assets/heroArt';
import { HUD_FLASK, HUD_PILL, RELIEF_PILL } from '../assets/placeholders';
import { hudTextureKeys, TEX, tileTextureKey } from '../assets/textureKeys';
import { HeroView } from './HeroView';
import { BonusScene } from './bonus/BonusScene';
import { heroLook } from '../look';
import type { ThreatArea, ThreatRenderer } from './threats';
import { threatLineY } from './threats/ThreatRenderer';
import { createThreatRenderer } from './threats';
import { GoalIntroView } from './GoalIntroView';
import { buildRoom } from './RoomView';
import { visibleRect } from './safeArea';
import { SuperMeterView } from './SuperMeterView';
import { BURST, BURST_GOLD, BURST_MINT, ComicBurst } from './ComicBurst';
import { ThreatNumeral } from './ThreatNumeral';
import { FONT_HEAVY, hudPill, makeText } from './ui';
import type { Stars } from '../../core/rescueRun';

/** Высота лицевой грани плашек HUD (под ней ещё толщина HUD_PILL.thickness). */
const PILL_FACE = 76;
/** Ширина «трубки» колбы и её отступ от края корпуса. */
const TRACK_W = HUD_FLASK.width - HUD_FLASK.wall * 2;

/** Размер звёздочки в плашке цели. */
const GOAL_STAR = 34;

/** Сколько плашек «−N%» может лететь одновременно. */
const FLIGHT_POOL = 6;
/** Реплика мишки: высота лицевой грани и хвостик к мишке. */
const BUBBLE_FACE = 58;
const BUBBLE_TAIL = 22;

const outBack = (k: number, s = 2.5): number => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
const inOut = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

/** Плашка «−N%», летящая по дуге в колбу. */
interface Flight
{
    readonly pill: Phaser.GameObjects.Container;
    readonly label: Phaser.GameObjects.Text;
    readonly back: Phaser.GameObjects.Image;
    active: boolean;
    elapsed: number;
    x0: number;
    y0: number;
    cx: number;
    cy: number;
    x1: number;
    y1: number;
}

/** Затухающая пружинка «удара» (колба, фишка цели): 0, когда не идёт. */
function springHit (elapsed: number, ms: number, decay: number, freq: number): number
{
    if (elapsed < 0 || elapsed >= ms)
    {
        return 0;
    }

    const a = elapsed / 1000;

    return Math.exp(-a * decay) * Math.cos(a * freq);
}

/**
 * Верхняя треть экрана: комната, мишка Лапкинс, угроза и HUD (супер-приём, цель и звёзды, шкала угрозы).
 * Фон сцены закрывает всё над полем — новые фишки «выпадают» из-под него.
 */
export class RescueView
{
    readonly hero: HeroView;
    /** Шкала супер-приёма в строке HUD. */
    readonly superMeter: SuperMeterView;
    /** Комикс-вспышка «ЛАПКА ГОТОВА!» под шкалой лапки. */
    private readonly pawBurst: ComicBurst;
    private readonly helperBurst: ComicBurst;
    /** Лапка зарядилась, пока летела вспышка помощника: её вспышка — сразу после. */
    private pawWaits = false;
    private readonly world: WorldId;
    private readonly helperSec: number;
    private readonly hudY: number;
    /** Сценки бонусов: помощник мира и радужный бриллиант. */
    readonly bonus: BonusScene;
    private readonly scene: Phaser.Scene;
    private readonly threat: ThreatRenderer;
    /** Звёзды, которые ещё можно получить за этот забег. */
    private readonly goalStars: Phaser.GameObjects.Image[] = [];
    private shownStars: Stars = 3;
    private readonly goalDivider: Phaser.GameObjects.Image;
    /** Плашка цели и звёзд: обычная (кремовая) и тревожная — переключаются видимостью. */
    private readonly goalCalm: Phaser.GameObjects.NineSlice;
    private readonly goalAlarm: Phaser.GameObjects.NineSlice;
    /** Плашка целиком (для пульса в тревоге). */
    private readonly goalGroup: Phaser.GameObjects.Container;
    /** Снежинка «угроза стоит» у плашки цели. */
    private readonly freezeBadge: Phaser.GameObjects.Container;
    private frozen = false;
    private goalHot = false;
    /** Колба целиком (пружинит, когда в неё влетает «−N%»), тревожная часть жидкости (пульсирует). */
    private readonly gaugeGroup: Phaser.GameObjects.Container;
    private readonly gaugeAlarm: Phaser.GameObjects.Graphics;
    private gaugeHit = -1;
    /** Фишка цели в «Собирай:» подпрыгивает при сборе. */
    private readonly targetChip: Phaser.GameObjects.Image;
    private readonly targetScale: number;
    private targetHit = -1;
    /** Данные уровня для заставки цели. */
    private readonly level: LevelData;
    private readonly roomTheme: RoomTheme;
    /** Пунктир порога паники на стене. */
    private readonly wallMark: Phaser.GameObjects.Graphics | null;
    /** Тревога комнаты: рамка и виньетка. */
    private readonly alarmFrame: Phaser.GameObjects.NineSlice;
    private readonly vignette: Phaser.GameObjects.Image;
    /** Паника (угроза выше порога) и её плавная сила 0..1 для пульса. */
    private panic = false;
    private panicAmount = 0;
    private clock = 0;
    private ready = false;
    private pendingPhew = false;
    /** Реплика мишки. */
    private readonly bubble: Phaser.GameObjects.Container;
    private readonly bubbleHot: Phaser.GameObjects.NineSlice;
    private readonly bubbleCool: Phaser.GameObjects.NineSlice;
    private readonly bubbleTail: Phaser.GameObjects.Graphics;
    private readonly bubbleText: Phaser.GameObjects.Text;
    private readonly bubbleScale: number;
    private readonly bubbleMinTop: number;
    private bubbleElapsed = -1;
    private bubbleMs = 0;
    private bubbleIsHot = false;
    private lastPanicBubble = -1e9;
    private lastPhewBubble = -1e9;
    private readonly flights: Flight[] = [];
    /** Колба-шкала: жидкость перерисовывается только при смене целого процента. */
    private readonly hud: HudTheme;
    private readonly gaugeFill: Phaser.GameObjects.Graphics;
    private readonly gaugeTrackTop: number;
    private readonly gaugeTrackBottom: number;
    private readonly gaugeTag: Phaser.GameObjects.NineSlice;
    private readonly gaugeTagHot: Phaser.GameObjects.NineSlice;
    private readonly gaugeText: Phaser.GameObjects.Text;
    private shownPct = -1;
    private readonly banner: Phaser.GameObjects.Text;
    private readonly gaugeX: number;
    /** Где угроза в комнате: для плашки «−N%» (держим её ниже лица мишки). */
    private readonly threatArea: ThreatArea;
    private threatLevel = 0;
    /** Огромная цифра на стене — только в обычной комнате (в сцене выживания её нет). */
    private readonly numeral: ThreatNumeral | null;
    /** Поверхность жидкости для цифры (null — у угрозы нет поверхности). Создаётся один раз. */
    private readonly surfaceAt: ((x: number) => number) | null;
    /** Мишка заговорил (реплика показана): hot — «Ой-ой!», иначе «Фух!». Для звука и вибрации. */
    onSay: ((hot: boolean) => void) | null = null;

    constructor (scene: Phaser.Scene, level: LevelData, helperSec: number, onPause: () => void, onSuper: () => void)
    {
        this.scene = scene;
        this.level = level;

        // Комната-коробка: на широких экранах продолжается за края безопасной области.
        const vis = visibleRect(scene);
        // Оформление комнаты (стены, гирлянда, цифра) выбирается по типу угрозы — без кода на уровень.
        const roomTheme = roomThemeFor(level.threatType);
        this.roomTheme = roomTheme;
        const room = buildRoom(scene, vis, roomTheme);
        const centerX = SAFE_AREA.width / 2;

        // Мишка (в своей одежде или в образе уровня) стоит на полу; угроза: задняя волна за ним, передняя — перед ним.
        // В высокой комнате (вытянутый экран) мишка и цифра крупнее — комната не пустует.
        this.hero = new HeroView(scene, heroLook(level.hero), ROOM.heroX, room.heroFeetY, DEPTH.rescue + 2, HERO_ART.scale * room.heroScale);
        this.alarmFrame = room.alarmFrame;
        this.vignette = room.vignette;
        // Угроза 0 — пол, порог паники — грудь, угроза 1 — подбородок: в начале уровня костюм виден,
        // в панике всё лицо (глаза, рот, лапки на щеках) над поверхностью.
        const area = {
            left: room.innerLeft,
            right: room.innerRight,
            bottomY: room.floorY,
            topY: this.hero.chinY,
            panicY: this.hero.chestY,
            ceilingY: room.innerTop,
            heroX: this.hero.artX(0),
            headY: this.hero.artY(HERO_LINES.headY),
            headR: this.hero.artX(72) - this.hero.artX(0),
            depthWall: DEPTH.rescue + 0.3,
            depthBack: DEPTH.rescue + 1,
            depthFront: DEPTH.rescue + 3
        };
        this.threatArea = area;
        this.threat = createThreatRenderer(level.threatType, scene, area, this.hero);
        const threat = this.threat;
        this.surfaceAt = threat.surfaceAt ? (px: number) => threat.surfaceAt!(px) : null;

        // Огромная цифра угрозы на левой стене: за жидкостью, подводная часть — светлой копией поверх волны.
        // В сцене выживания (море, вулкан, ракета…) её нет: место занимает рисунок мира, процент — в колбе.
        this.numeral = roomTheme.scene ? null : new ThreatNumeral(scene, {
            x: ROOM.numeralX,
            // Чем выше комната, тем выше и крупнее цифра (на 9:16 — у самого пола).
            baseline: room.floorY - ROOM.numeralLift - (room.grow - 1) * 200,
            fontSize: Math.round(ROOM.numeralFont * room.grow),
            maxRight: ROOM.numeralMaxRight,
            theme: roomTheme.numeral,
            underMode: roomTheme.numeralUnder,
            depthFace: DEPTH.rescue + 0.5,
            depthUnder: area.depthFront + 0.2
        });

        // ---------- HUD (макет dir-mix: желейные плашки с толщиной) ----------
        const hudDepth = DEPTH.hud;
        const hud = roomTheme.hud;
        this.hud = hud;
        const hudKeys = hudTextureKeys(roomTheme.id);
        const hudY = room.hudY;
        const pillTop = hudY - PILL_FACE / 2;
        const cream = '#' + STYLE_COLORS.cream.toString(16).padStart(6, '0');

        // Шкала супер-приёма «Лапка-батарейка» — на месте бывшей плашки «Уровень N» (номер уровня — в паузе и заставке).
        // Выше затемнения режима выбора цвета: она и есть кнопка «отмена».
        this.superMeter = new SuperMeterView(scene, 24, hudY, hudKeys.pill, hud, DEPTH.hud + 2, onSuper);
        // Затемнение вспышки — под шкалой лапки: она остаётся яркой.
        this.pawBurst = new ComicBurst(scene, DEPTH.hud + 3, DEPTH.hud + 1.9);
        this.helperBurst = new ComicBurst(scene, DEPTH.hud + 3.1, DEPTH.hud + 1.9);
        this.world = worldOfThreat(level.threatType);
        this.helperSec = helperSec;
        this.hudY = hudY;

        // Цель и звёзды: кремовая плашка; при панике — тревожная (красная / красно-оранжевая).
        const goalX = 24 + this.superMeter.width + 14;
        const goalW = 196;
        // Всё в контейнере с центром в середине плашки: в тревоге плашка «стучит» (пульс масштабом).
        const tl = -goalW / 2;
        this.goalCalm = hudPill(scene, TEX.hudPillCream, tl, -PILL_FACE / 2, goalW, PILL_FACE, 0);
        this.goalAlarm = hudPill(scene, hudKeys.alarm, tl, -PILL_FACE / 2, goalW, PILL_FACE, 0).setVisible(false);
        // Фишка цели — прямо в плашке (вместо крупной плашки «Собирай:» в комнате, которая закрывала сцену).
        const tileSize = 50;
        const target = scene.add.image(tl + 12 + tileSize / 2, 0, tileTextureKey(colorIndexOf(level.targetColor), 'none'));
        target.setScale(tileSize / target.width);
        this.targetChip = target;
        this.targetScale = target.scaleX;
        // Тонкая черта между фишкой и звёздами.
        this.goalDivider = scene.add.image(tl + 12 + tileSize + 9, 0, TEX.particleDot)
            .setDisplaySize(3, 34).setTint(STYLE_COLORS.ink).setAlpha(0.2);

        for (let i = 0; i < 3; i++)
        {
            this.goalStars.push(scene.add.image(tl + 12 + tileSize + 34 + i * 36, 0, TEX.mapStar).setDisplaySize(GOAL_STAR, GOAL_STAR));
        }

        this.goalGroup = scene.add.container(goalX + goalW / 2, hudY, [ this.goalCalm, this.goalAlarm, target, this.goalDivider, ...this.goalStars ])
            .setDepth(hudDepth);

        // Значок «время стоит» (снежинка) на углу плашки: в режиме выбора цвета супер-приёма. Над затемнением.
        const flake = scene.add.graphics();
        flake.fillStyle(STYLE_COLORS.ink, 1);
        flake.fillCircle(0, 3, 21);
        flake.fillStyle(0x9fe8ff, 1);
        flake.fillCircle(0, 0, 21);
        flake.lineStyle(4, 0xffffff, 1);

        for (let i = 0; i < 3; i++)
        {
            const a = (i * Math.PI) / 3 + Math.PI / 2;
            const dx = Math.cos(a) * 13;
            const dy = Math.sin(a) * 13;
            flake.lineBetween(-dx, -dy, dx, dy);
        }

        flake.fillStyle(0xffffff, 1);
        flake.fillCircle(0, 0, 4);
        this.freezeBadge = scene.add.container(goalX + goalW - 8, hudY - PILL_FACE / 2 + 2, [ flake ])
            .setDepth(DEPTH.hud + 2)
            .setVisible(false);

        // Пауза: кремовая плашка с толщиной. Зона нажатия 120×120 (на телефоне ~60 pt) — больше 44 pt / 48 dp.
        const pauseW = 88;
        const pauseX = SAFE_AREA.width - 24 - pauseW;
        const pauseBtn = scene.add.container(pauseX + pauseW / 2, hudY, [
            hudPill(scene, TEX.hudPillCream, -pauseW / 2, -PILL_FACE / 2, pauseW, PILL_FACE, 0),
            scene.add.image(0, 0, TEX.hudPauseBars)
        ]).setDepth(hudDepth);
        const pauseZone = scene.add.zone(pauseX + pauseW / 2, hudY + 4, 120, 120)
            .setName('btn-pause')
            .setDepth(hudDepth + 0.2)
            .setInteractive({ useHandCursor: true });
        pauseZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => pauseBtn.setScale(0.94));
        pauseZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => pauseBtn.setScale(1));
        pauseZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
        {
            pauseBtn.setScale(1);
            onPause();
        });

        // Под строкой HUD (если она в комнате) или от верха стены (вытянутый экран).
        const contentTop = room.tall ? room.innerTop + 14 : pillTop + PILL_FACE + HUD_PILL.thickness + 14;

        this.bonus = new BonusScene(scene, this.hero, {
            holdSec: helperSec,
            area,
            world: worldOfThreat(level.threatType),
            top: contentTop,
            onHelper: (on) => this.threat.setHelper?.(on)
        });

        // Колба-шкала справа: тег со значением сверху, корпус до пола, отметка порога паники с тегом «60%».
        this.gaugeX = Math.min(room.innerRight - 46, 650);
        const gx = this.gaugeX;
        const tagW = 96;
        const tagFace = 46;
        // Тег «60%» слева от колбы не выше середины головы мишки: выше — поля шляп и ушки, тег бы на них налез.
        // В высокой комнате колба поэтому ниже верха стены (тег значения — сразу над ней).
        const trackBottom = room.floorY - 4 - HUD_FLASK.thickness - HUD_FLASK.wall;
        const markLimit = this.hero.artY(HERO_LINES.headY);
        const p = RESCUE.panicThreshold;
        const flaskTop = Math.max(
            contentTop + tagFace + 18,
            Math.round(trackBottom - (trackBottom - markLimit) / p - HUD_FLASK.wall)
        );
        const tagTop = flaskTop - 18 - tagFace;
        this.gaugeTag = hudPill(scene, hudKeys.pill, gx - tagW / 2, tagTop, tagW, tagFace, hudDepth, 0.5);
        this.gaugeTagHot = hudPill(scene, hudKeys.alarm, gx - tagW / 2, tagTop, tagW, tagFace, hudDepth, 0.5).setVisible(false);
        this.gaugeText = scene.add.text(gx, tagTop + tagFace / 2, '', {
            fontFamily: FONT_HEAVY, fontSize: '26px', fontStyle: '900', color: cream
        }).setOrigin(0.5).setDepth(hudDepth + 0.1);

        const flaskH = room.floorY - 4 - flaskTop;
        const flaskBottom = flaskTop + flaskH;
        // Колба — контейнер с опорой у дна: пружинит, когда в неё влетает «−N%». Графика внутри рисуется
        // в координатах сцены (смещение −gx, −flaskBottom).
        const flask = scene.add.nineslice(
            -HUD_FLASK.width / 2, flaskTop - flaskBottom, hudKeys.flask, undefined, HUD_FLASK.width, flaskH,
            HUD_FLASK.width / 2, HUD_FLASK.width / 2, HUD_FLASK.slice, HUD_FLASK.sliceBottom
        ).setOrigin(0);
        this.gaugeTrackTop = flaskTop + HUD_FLASK.wall;
        this.gaugeTrackBottom = flaskTop + flaskH - HUD_FLASK.thickness - HUD_FLASK.wall;
        this.gaugeFill = scene.add.graphics().setPosition(-gx, -flaskBottom);
        this.gaugeAlarm = scene.add.graphics().setPosition(-gx, -flaskBottom);

        // Пунктир порога паники на стене (за цифрой и жидкостью): докуда можно пускать воду/лаву.
        // Тёмная тень под штрихами + яркий цвет темы — читается и на светлых обоях, и на тёмной стене лавы.
        // В сцене выживания стены нет — пунктира тоже.
        if (roomTheme.scene)
        {
            this.wallMark = null;
        }
        else
        {
            const wallMark = scene.add.graphics().setDepth(DEPTH.rescue + 0.4);

            for (let x = room.innerLeft + 12; x < gx - HUD_FLASK.width / 2 - 16; x += 36)
            {
                wallMark.fillStyle(hud.pillDark, 0.4);
                wallMark.fillRoundedRect(x + 1, area.panicY - 2, 24, 8, 4);
                wallMark.fillStyle(hud.panicLine, 1);
                wallMark.fillRoundedRect(x, area.panicY - 4, 24, 7, 3.5);
            }

            wallMark.setAlpha(hud.panicLineAlpha);
            this.wallMark = wallMark;
        }

        const markY = this.gaugeY(RESCUE.panicThreshold);
        const mark = scene.add.graphics().setPosition(-gx, -flaskBottom);
        mark.fillStyle(hud.alarm, 1);
        mark.fillRoundedRect(gx - HUD_FLASK.width / 2 - 6, markY - 3, HUD_FLASK.width + 12, 6, 3);
        this.gaugeGroup = scene.add.container(gx, flaskBottom, [ flask, this.gaugeFill, this.gaugeAlarm, mark ]).setDepth(hudDepth);
        const markTagW = 76;
        const markFace = 36;
        hudPill(scene, hudKeys.alarm, gx - HUD_FLASK.width / 2 - 8 - markTagW, markY - markFace / 2, markTagW, markFace, hudDepth + 0.15, 0.5);
        scene.add.text(gx - HUD_FLASK.width / 2 - 8 - markTagW / 2, markY, STRINGS.percent(Math.round(RESCUE.panicThreshold * 100)), {
            fontFamily: FONT_HEAVY, fontSize: '21px', fontStyle: '900', color: cream
        }).setOrigin(0.5).setDepth(hudDepth + 0.2);

        // Баннер — на уровне туловища мишки, чтобы не закрывать его лицо.
        this.banner = makeText(scene, centerX, this.hero.artY(-40), '', 40, '#ffffff', {
            backgroundColor: '#1b1530cc',
            padding: { x: 22, y: 10 }
        }).setDepth(DEPTH.hud + 1).setVisible(false);

        // Плашки «−N%»: мятная подложка + текст, летят по дуге в колбу (считаются в update).
        for (let i = 0; i < FLIGHT_POOL; i++)
        {
            const back = scene.add.image(0, 0, TEX.reliefPill);
            // Центр лицевой грани плашки выше центра текстуры (снизу толщина).
            const label = scene.add.text(0, -5, '', {
                fontFamily: FONT_HEAVY,
                fontSize: '40px',
                fontStyle: '900',
                color: STYLE_COLORS.inkCss
            }).setOrigin(0.5);
            const pill = scene.add.container(0, 0, [ back, label ]).setDepth(DEPTH.hud + 1).setVisible(false);
            this.flights.push({ pill, label, back, active: false, elapsed: 0, x0: 0, y0: 0, cx: 0, cy: 0, x1: 0, y1: 0 });
        }

        // Реплика мишки («Ой-ой!» / «Фух!»): желейная плашка с хвостиком к мишке.
        this.bubbleHot = scene.add.nineslice(0, 0, hudKeys.alarm, undefined, 160, BUBBLE_FACE + HUD_PILL.thickness,
            HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.sliceBottom).setOrigin(0);
        this.bubbleCool = scene.add.nineslice(0, 0, TEX.hudPillCream, undefined, 160, BUBBLE_FACE + HUD_PILL.thickness,
            HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.sliceBottom).setOrigin(0);
        this.bubbleTail = scene.add.graphics();
        this.bubbleText = scene.add.text(0, 0, '', {
            fontFamily: FONT_HEAVY, fontSize: '32px', fontStyle: '900', color: cream
        }).setOrigin(0.5);
        this.bubble = scene.add.container(0, 0, [ this.bubbleTail, this.bubbleHot, this.bubbleCool, this.bubbleText ])
            .setDepth(DEPTH.hud + 0.5)
            .setVisible(false);
        // На 9:16 (HUD внутри комнаты) места меньше — реплика мельче.
        this.bubbleScale = room.tall ? 1 : 0.8;
        // Верх реплики — не выше начала содержимого комнаты (иначе на 9:16 она заходит на HUD).
        this.bubbleMinTop = contentTop;

        this.setThreat(level.startThreat);
        this.panic = level.startThreat > RESCUE.panicThreshold;
        this.panicAmount = this.panic ? 1 : 0;
        this.ready = true;
    }

    setThreat (level: number): void
    {
        this.threat.setLevel(level);
        this.threatLevel = level;
        this.bonus.threat = level;
        const panic = level > RESCUE.panicThreshold;
        this.numeral?.setValue(level, panic);
        this.drawGauge(level, panic);
        this.updateGoalAlarm();

        if (this.ready && panic !== this.panic)
        {
            // Вход в панику — «Ой-ой!»; выход (угрозу сбили фишками) — «Фух!» и подскок в следующем кадре,
            // когда Level уже переключит мишку в спокойное состояние.
            if (panic)
            {
                this.say(true);
            }
            else
            {
                this.pendingPhew = true;
            }
        }

        this.panic = panic;
    }

    /** Высота уровня value (0..1) в колбе: шкала линейная, как игровое значение. */
    private gaugeY (value: number): number
    {
        return this.gaugeTrackBottom - (this.gaugeTrackBottom - this.gaugeTrackTop) * Phaser.Math.Clamp(value, 0, 1);
    }

    /** Колба и тег значения: перерисовка только при смене целого процента. */
    private drawGauge (level: number, panic: boolean): void
    {
        const pct = Math.round(Phaser.Math.Clamp(level, 0, 1) * 100);

        if (pct === this.shownPct)
        {
            return;
        }

        this.shownPct = pct;
        this.gaugeText.setText(STRINGS.percent(pct));
        this.gaugeTag.setVisible(!panic);
        this.gaugeTagHot.setVisible(panic);

        const g = this.gaugeFill;
        const hud = this.hud;
        const left = this.gaugeX - TRACK_W / 2;
        const bottom = this.gaugeTrackBottom;
        const top = this.gaugeY(pct / 100);
        const h = bottom - top;
        g.clear();

        if (h >= 2)
        {
            // Скругление только снизу (по трубке), верх — ровная поверхность.
            const r = Math.min(TRACK_W / 2, h);
            const corners = { tl: 0, tr: 0, bl: r, br: r };
            g.fillStyle(hud.gauge, 1);
            g.fillRoundedRect(left, top, TRACK_W, h, corners);
            // Светлая левая часть — как градиент в макете.
            g.fillStyle(hud.gaugeLight, 1);
            g.fillRoundedRect(left, top, TRACK_W * 0.45, h, { tl: 0, tr: 0, bl: r, br: 0 });

            // Выше отметки паники жидкость в колбе тревожного цвета (пульсирует в update).
            this.gaugeAlarm.clear();

            if (panic)
            {
                const markY = this.gaugeY(RESCUE.panicThreshold);
                this.gaugeAlarm.fillStyle(hud.alarmFill, 1);
                this.gaugeAlarm.fillRect(left, top, TRACK_W, markY - top);
            }

            g.fillStyle(0xffffff, 0.45);
            g.fillRect(left, top, TRACK_W, 3);
        }

        // Блик стекла по всей высоте трубки.
        g.fillStyle(0xffffff, 0.5);
        g.fillRoundedRect(left + 6, this.gaugeTrackTop + 8, 5, bottom - this.gaugeTrackTop - 16, 2.5);
    }

    /** Таймер тревожного цвета: мишка в панике или время на исходе. */
    private updateGoalAlarm (): void
    {
        const hot = this.threatLevel > RESCUE.panicThreshold;

        if (hot === this.goalHot)
        {
            return;
        }

        this.goalHot = hot;
        this.goalCalm.setVisible(!hot);
        this.goalAlarm.setVisible(hot);
        this.goalDivider.setTint(hot ? STYLE_COLORS.cream : STYLE_COLORS.ink);
    }

    /** Сколько звёзд ещё можно получить: потерянная мягко сжимается и бледнеет, без звука и упрёка. */
    setStars (stars: Stars): void
    {
        if (stars === this.shownStars)
        {
            return;
        }

        this.shownStars = stars;
        this.goalStars.forEach((star, i) =>
        {
            if (i >= stars && star.alpha === 1)
            {
                star.setTint(0x000000);
                this.scene.tweens.add({ targets: star, alpha: 0.2, scale: star.scaleX * 0.8, duration: 420, ease: 'Quad.easeOut' });
            }
        });
    }

    /**
     * Отклик на сбор целевых фишек: рябь угрозы, фишка цели подпрыгивает, плашка «−N%» вылетает из поля
     * (from — центр собранных фишек) и по дуге летит в колбу; колба пружинит, когда плашка в неё попадает.
     */
    pulseRelief (amount: number, from?: { x: number; y: number }): void
    {
        this.threat.pulse(amount);
        this.targetHit = 0;

        const pct = Math.round(amount * 100);
        const f = this.flights.find((fl) => !fl.active);

        if (pct <= 0 || !f)
        {
            return;
        }

        f.label.setText(`−${pct}%`);
        // Плашка не уже текста (для «−100%»).
        f.back.setDisplaySize(Math.max(RELIEF_PILL.width, f.label.width + 44), RELIEF_PILL.height);

        // Без точки старта — слева от колбы, ниже поверхности жидкости (лицо мишки не закрываем).
        f.x0 = from?.x ?? this.gaugeX - 40 - RELIEF_PILL.width / 2;
        f.y0 = from?.y ?? Math.min(threatLineY(this.threatArea, this.threatLevel) + 56, this.threatArea.bottomY - 34);
        f.x1 = this.gaugeX;
        f.y1 = this.gaugeY(this.threatLevel) + 4;
        // Дуга: вершина выше и старта, и колбы (макет dir-1).
        f.cx = f.x0 + (f.x1 - f.x0) * 0.15 + 74;
        f.cy = Math.min(f.y0 - 40, f.y1) - 200;
        f.elapsed = 0;
        f.active = true;
        f.pill.setPosition(f.x0, f.y0).setScale(0.2).setAlpha(1).setVisible(true);
    }

    /** Угроза стоит (выбор цвета супер-приёма, помощник мира) — плашка цели бледнеет, на углу снежинка. */
    setTimeFrozen (frozen: boolean): void
    {
        if (frozen === this.frozen)
        {
            return;
        }

        this.frozen = frozen;
        this.freezeBadge.setVisible(frozen).setScale(frozen ? 1 : 0.5);
        this.goalGroup.setAlpha(frozen ? 0.55 : 1);

        if (frozen)
        {
            this.scene.tweens.add({ targets: this.freezeBadge, scale: { from: 0.4, to: 1 }, duration: 260, ease: 'Back.easeOut' });
        }
    }

    /** Пауза: эмиттеры угрозы замирают (твины и таймеры сцены останавливает Level). */
    setPaused (paused: boolean): void
    {
        this.threat.setPaused?.(paused);
    }

    /** Реплика мишки: hot — «Ой-ой!» (тревожная плашка), иначе «Фух!» (кремовая). Не чаще кулдауна. */
    private say (hot: boolean): void
    {
        const last = hot ? this.lastPanicBubble : this.lastPhewBubble;
        const cooldown = hot ? REACTIONS.panicBubbleCooldownMs : REACTIONS.phewBubbleCooldownMs;

        if (this.clock - last < cooldown)
        {
            return;
        }

        this.onSay?.(hot);

        if (hot)
        {
            this.lastPanicBubble = this.clock;
        }
        else
        {
            this.lastPhewBubble = this.clock;
        }

        const text = this.bubbleText;
        text.setText(hot ? STRINGS.speech.panic : STRINGS.speech.phew)
            .setColor(hot ? '#FFF3DA' : STYLE_COLORS.inkCss);
        const w = Math.ceil(text.width) + 48;
        const h = BUBBLE_FACE;
        const face = hot ? this.bubbleHot : this.bubbleCool;
        this.bubbleHot.setVisible(hot);
        this.bubbleCool.setVisible(!hot);
        face.setSize(w, h + HUD_PILL.thickness).setPosition(-w / 2, -h / 2);
        text.setPosition(0, -2);

        // Хвостик вниз-вправо, к голове мишки: толщина, затем лицо.
        const tail = this.bubbleTail;
        const faceColor = hot ? this.hud.alarm : STYLE_COLORS.cream;
        const sideColor = hot ? this.hud.alarmDark : STYLE_COLORS.creamDark;
        tail.clear();
        tail.fillStyle(sideColor, 1);
        tail.fillTriangle(w / 2 - 56, h / 2 - 4, w / 2 - 22, h / 2 - 4, w / 2 - 4, h / 2 + BUBBLE_TAIL + HUD_PILL.thickness - 4);
        tail.fillStyle(faceColor, 1);
        tail.fillTriangle(w / 2 - 56, h / 2 - 8, w / 2 - 22, h / 2 - 8, w / 2 - 6, h / 2 + BUBBLE_TAIL - 4);

        // Кончик хвостика — над левым ухом мишки (точка рисунка heroArt), реплика — выше и левее, над огромной цифрой.
        const sc = this.bubbleScale;
        // Если над головой мало места (крупный мишка на 9:16), реплика ниже, у левого виска.
        let tipX = this.hero.artX(-HERO_LINES.headRx * 0.6);
        let y = this.hero.artY(HERO_LINES.headTop - 26) - (h / 2 + BUBBLE_TAIL) * sc;

        if (y - (h / 2) * sc < this.bubbleMinTop)
        {
            y = this.bubbleMinTop + (h / 2) * sc;
            tipX = this.hero.artX(-HERO_LINES.headRx);
        }

        this.bubble.setPosition(tipX - (w / 2 - 6) * sc, y).setScale(0).setVisible(true);
        this.bubbleElapsed = 0;
        this.bubbleMs = hot ? REACTIONS.panicBubbleMs : REACTIONS.phewBubbleMs;
        this.bubbleIsHot = hot;
    }

    /**
     * Заставка начала уровня: карточка «Чтобы спасти Лапкинса, собирай [фишка]», потом фишка улетает
     * в плашку таймера (до прилёта фишка в таймере скрыта).
     */
    /** Места для обучения (координаты сцены): мишка, шкала угрозы, плашка цели. */
    tourSpot (what: 'hero' | 'gauge' | 'goal'): Phaser.Geom.Rectangle
    {
        const R = Phaser.Geom.Rectangle;

        if (what === 'hero')
        {
            const r = this.threatArea.headR ?? 100;
            const top = this.hero.artY(HERO_LINES.headY) - r * 2;

            return new R(this.hero.artX(0) - r * 1.75, top, r * 3.5, this.hero.chinY + r * 0.75 - top);
        }

        if (what === 'gauge')
        {
            const top = this.gaugeTag.y;

            return new R(this.gaugeX - 54, top, 108, this.gaugeGroup.y - top);
        }

        return new R(this.goalGroup.x - 98, this.goalGroup.y - PILL_FACE / 2, 196, PILL_FACE + HUD_PILL.thickness);
    }

    showGoalIntro (onDone: () => void): void
    {
        const target = this.targetChip;
        target.setAlpha(0);
        new GoalIntroView(this.scene, {
            levelId: this.level.id,
            threat: STRINGS.threat[this.level.threatType],
            tileKey: target.texture.key,
            bgColor: this.hud.pillDark,
            glowColor: this.hud.gaugeLight,
            pillKind: this.roomTheme.id,
            target: () => ({
                x: this.goalGroup.x + target.x * this.goalGroup.scaleX,
                y: this.goalGroup.y + target.y * this.goalGroup.scaleY,
                size: target.displayWidth
            }),
            onDone: () =>
            {
                target.setAlpha(1);
                this.targetHit = 0;
                onDone();
            }
        });
    }

    showBanner (message: string, holdMs = 1100): void
    {
        this.scene.tweens.killTweensOf(this.banner);
        this.banner.setText(message).setVisible(true).setAlpha(1).setScale(0.6);

        this.scene.tweens.add({
            targets: this.banner,
            scale: 1,
            duration: 220,
            ease: 'Back.easeOut'
        });
        this.scene.tweens.add({
            targets: this.banner,
            alpha: 0,
            delay: holdMs,
            duration: 300,
            onComplete: () => this.banner.setVisible(false)
        });
    }

    /** Лапка зарядилась: вспышка «ЛАПКА ГОТОВА!» под шкалой, хвостиком на кнопку-лапку. */
    showPawReady (): void
    {
        if (this.helperBurst.flying)
        {
            this.pawWaits = true;

            return;
        }

        const paw = this.superMeter.pawPos;
        this.pawBurst.show({
            look: BURST_GOLD,
            picture: { key: TEX.superPawGold, height: 232, maxW: 240, y: -168 },
            title: STRINGS.super.burst,
            titleSize: 80,
            titleY: 26,
            note: STRINGS.super.burstNote,
            centerMs: BURST.centerMs,
            flyMs: BURST.flyMs,
            dim: 0.6,
            to: { x: 250, y: this.hudY + 190 },
            stay: { title: STRINGS.super.burstStay, tailTo: { x: paw.x + 30, y: paw.y + 34 } }
        });
    }

    /** Собрали помощника: вспышка с его портретом улетает в сцену, и там он выходит (onArrive). */
    showHelper (onArrive: () => void): void
    {
        const { name, does } = STRINGS.surprise.come[this.world];
        this.bonus.startHelper(onArrive);
        this.pawBurst.hurry();
        this.helperBurst.show({
            look: BURST_MINT,
            picture: { key: this.bonus.portraitKey, height: 290, maxW: 380, y: -88 },
            title: name,
            titleSize: 72,
            titleY: 98,
            note: STRINGS.surprise.comeFor(does, this.helperSec),
            centerMs: SURPRISE_RULES.helperFlySec * 1000 - BURST.flyMs,
            flyMs: BURST.flyMs,
            dim: 0.45,
            to: this.bonus.landing
        });
    }

    /** Игрок нажал на лапку или уровень кончился: вспышки больше не нужны. */
    hideBursts (): void
    {
        this.pawWaits = false;
        this.pawBurst.hide();
        this.helperBurst.hide();
    }

    update (time: number, delta: number): void
    {
        this.clock += delta;
        this.threat.update(time, delta);
        // После сцены мира: она уже поставила мишку, бонус может его перехватить.
        this.bonus.update(delta);
        this.numeral?.update(time, this.surfaceAt);
        this.hero.update(delta);

        if (this.pendingPhew)
        {
            this.pendingPhew = false;
            this.say(false);
            this.hero.hop();
        }

        this.updateAlarm(delta);
        this.updateFlights(delta);
        this.updateBubble(delta);
        this.updateHits(delta);
        this.superMeter.update(delta);
        this.pawBurst.update(delta);
        this.helperBurst.update(delta);

        if (this.pawWaits && !this.helperBurst.flying)
        {
            this.pawWaits = false;
            this.showPawReady();
        }

        if (this.frozen)
        {
            this.freezeBadge.setAngle(this.freezeBadge.angle + delta * 0.03);
        }
    }

    /** Паника: рамка, виньетка, пунктир и колба пульсируют тревожным цветом; плашка цели «стучит». */
    private updateAlarm (delta: number): void
    {
        const target = this.panic ? 1 : 0;
        this.panicAmount += (target - this.panicAmount) * Math.min(1, delta / 250);
        const pa = this.panicAmount;
        const pulse = pa * (0.55 + 0.45 * Math.sin(this.clock * REACTIONS.pulseRate));
        const on = pa > 0.01;

        this.alarmFrame.setVisible(on).setAlpha(pulse * REACTIONS.frameAlarm);
        this.vignette.setVisible(on).setAlpha(pulse * REACTIONS.vignette);
        this.wallMark?.setAlpha(pa > 0.5 ? 0.6 + 0.4 * pulse : this.hud.panicLineAlpha);
        this.gaugeAlarm.setAlpha(0.55 + 0.4 * pulse);

        // Удар раз в секунду: короткий «тук» масштабом.
        const beat = this.goalHot ? Math.max(0, Math.sin(this.clock * 0.001 * Math.PI * 2)) * REACTIONS.goalBeat : 0;
        this.goalGroup.setScale(1 + beat);
    }

    private updateFlights (delta: number): void
    {
        for (const f of this.flights)
        {
            if (!f.active)
            {
                continue;
            }

            f.elapsed += delta;
            const k = f.elapsed / REACTIONS.reliefFlightMs;

            if (k >= 1)
            {
                f.active = false;
                f.pill.setVisible(false);
                this.gaugeHit = 0;
                continue;
            }

            if (k < 0.3)
            {
                // Выскакивает из поля с пружинкой.
                const p = k / 0.3;
                f.pill.setPosition(f.x0, f.y0 - 40 * (1 - Math.pow(1 - p, 3))).setScale(Math.max(0, outBack(p, 3)));
            }
            else
            {
                // По дуге (квадратичная Безье) в колбу, уменьшаясь.
                const p = inOut((k - 0.3) / 0.7);
                const sy = f.y0 - 40;
                const q = 1 - p;
                f.pill.setPosition(q * q * f.x0 + 2 * q * p * f.cx + p * p * f.x1, q * q * sy + 2 * q * p * f.cy + p * p * f.y1)
                    .setScale(1 - 0.45 * p);
            }
        }
    }

    private updateBubble (delta: number): void
    {
        if (this.bubbleElapsed < 0)
        {
            return;
        }

        this.bubbleElapsed += delta;
        const e = this.bubbleElapsed;

        if (e >= this.bubbleMs)
        {
            this.bubbleElapsed = -1;
            this.bubble.setVisible(false);

            return;
        }

        const kIn = Math.min(1, e / 320);
        const kOut = Phaser.Math.Clamp((e - (this.bubbleMs - 220)) / 220, 0, 1);
        let sc = outBack(kIn) * (1 - kOut * kOut);

        if (this.bubbleIsHot)
        {
            // «Ой-ой!» мелко дрожит.
            sc *= 1 + 0.05 * Math.sin(e * 0.014);
        }

        this.bubble.setScale(Math.max(0, sc) * this.bubbleScale);
    }

    /** Пружинки «удара»: колба (влетела плашка) и фишка цели (собрали фишки). */
    private updateHits (delta: number): void
    {
        if (this.gaugeHit >= 0)
        {
            this.gaugeHit += delta;
            const hit = springHit(this.gaugeHit, REACTIONS.gaugeWobbleMs, 5.5, 20);
            this.gaugeGroup.setScale(1 + hit * 0.18, 1 - hit * 0.06);

            if (this.gaugeHit >= REACTIONS.gaugeWobbleMs)
            {
                this.gaugeHit = -1;
                this.gaugeGroup.setScale(1);
            }
        }

        if (this.targetHit >= 0)
        {
            this.targetHit += delta;
            const a = this.targetHit / 1000;
            const th = this.targetHit < 600 ? Math.exp(-a * 6) * Math.sin(a * 22) : 0;
            this.targetChip.setScale(this.targetScale * (1 + th * 0.25), this.targetScale * (1 - th * 0.2));

            if (this.targetHit >= 600)
            {
                this.targetHit = -1;
                this.targetChip.setScale(this.targetScale);
            }
        }
    }
}
