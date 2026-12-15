// Все настраиваемые числа игры в одном месте.
import type { WorldId } from '../core/chapters';
import { worldOfThreat } from '../core/chapters';
import type { ThreatType } from '../core/level';

/**
 * Временный режим для просмотра дизайна: все уровни открыты в меню независимо от прогресса.
 * Перед релизом вернуть false.
 */
export const UNLOCK_ALL_LEVELS = true;

/** Безопасная область 9:16: всё важное помещается в неё на любом экране. */
export const SAFE_AREA = {
    width: 720,
    height: 1280
} as const;

/**
 * Чёткость на экранах с высокой плотностью (телефоны ×2…×3). Игра считает всё в координатах 720×1280,
 * а рисует в «множитель» раз крупнее — примерно в настоящих пикселях экрана (см. view/renderScale.ts).
 * Без этого картинка 720 растягивалась на 1170 пикселей iPhone и выглядела мыльной.
 */
export const RENDER = {
    /** Потолок множителя: больше ×2 к 720 на глаз уже не видно, а видеокарте тяжелее. */
    maxScale: 2,
    /** Потолок пикселей холста (≈ экран iPhone 13–15 целиком): на планшетах и «макс»-телефонах множитель ниже. */
    maxPixels: 3_000_000,
    /** Множитель округляется вниз до шага (стабильные размеры текстур). */
    step: 0.125,
    /** Автоснижение качества: если медианный кадр дольше этого (мс) — телефон не тянет. */
    slowFrameMs: 1000 / 48,
    /** Сколько кадров в окне замера и шаг снижения множителя. */
    sampleFrames: 120,
    downStep: 0.25,
    /** Сколько мс после старта/смены сцены и после снижения не мерить (запекание текстур даёт всплески). */
    settleMs: 2500
} as const;

/** Раскладка экрана уровня внутри безопасной области (в пикселях игры). */
export const LAYOUT = {
    /** Нижние две трети — поле. Фишки вписываются в эту область. */
    board: { x: 24, y: 470, width: 672, height: 774 },
    /** Отступ лотка вокруг клеток поля; верх лотка = board.y − trayPad (до этой линии сцену закрывает комната). */
    trayPad: 14,
    /** Толщина лотка (тёмная полоса снизу). */
    trayThickness: 12,
    /** Максимальный размер клетки поля. */
    maxTileSize: 92,
    /** Доля клетки, которую занимает фишка (остальное — зазор). */
    tileFill: 0.9,
    /**
     * На вытянутых экранах (390×844 и т.п.) лишняя высота уходит в основном наверх — в комнату и HUD,
     * а не пустой полосой под лотком. Доля лишней высоты над безопасной областью (0.5 — по центру).
     */
    tallTopShare: 0.9
} as const;

/** Длительности анимаций, мс. */
export const TIMING = {
    swap: 150,
    clear: 170,
    createSpecial: 200,
    /** Время падения на одну клетку; итог ограничен fallMax. */
    fallPerRow: 70,
    fallMin: 140,
    fallMax: 420,
    /** Пауза между шагами каскада (уменьшена с 60 — задержка по столбцам добавляет немного времени). */
    cascadePause: 40,
    shuffle: 380,
    selectPulse: 520,
    /** Через сколько секунд бездействия показать подсказку. */
    hintDelay: 6000,
    /** Задержка перед экраном результата. */
    resultDelay: 1400
} as const;

/**
 * «Сочность» (game feel): задержка падения по столбцам, нарастание каскада, микропауза перед спецфишкой,
 * ударная волна, замедление на победном ходе, «на волоске».
 */
/**
 * Уровни силы отклика (скил game-feel): чем важнее событие, тем сильнее тряска, дольше стоп-кадр
 * и больше искр. Самое сильное — только редким событиям, иначе обычные ходы утомляют и прячут удары.
 * - small — обычный сбор 3 камушков (бывает постоянно): без тряски и стоп-кадра, мало искр;
 * - medium — линия (частая спецфишка): средняя тряска, короткий стоп-кадр;
 * - large — бомба, комбо спецфишек, супер-приём: полная тряска, долгий стоп-кадр.
 * shake — доля самой сильной тряски maxShake (доля ширины/высоты 720×1280), shakeMs — сколько гаснет.
 */
export const FEEL_TIERS = {
    maxShake: { x: 0.028, y: 0.016 },
    small: { shake: 0, shakeMs: 0, hitStopMs: 0, particlesPerTile: 4 },
    medium: { shake: 0.5, shakeMs: 380, hitStopMs: 55 },
    large: { shake: 1, shakeMs: 500, hitStopMs: 120 }
} as const;

/** Тряска уровня силы tier в формате { duration, x, y }. */
const tierShake = (tier: { readonly shake: number; readonly shakeMs: number }) => ({
    duration: tier.shakeMs,
    x: FEEL_TIERS.maxShake.x * tier.shake,
    y: FEEL_TIERS.maxShake.y * tier.shake
});

export const FEEL = {
    /** Задержка старта падения на каждый следующий столбец (мс) и её потолок — полное досыпание не затягивается. */
    columnStaggerMs: 24,
    columnStaggerMaxMs: 110,
    /** После скольких шагов каскада эффекты больше не усиливаются. */
    cascadeCap: 4,
    /** На потолке каскада: «чпок» крупнее на столько (доля), частиц больше на столько, вспышка ярче на столько. */
    cascadePopBoost: 0.16,
    cascadeParticlesBoost: 6,
    cascadeFlashBoost: 0.25,
    /** Микропауза (hit-stop) перед срабатыванием спецфишки, мс: линия — средний уровень, бомба и комбо — сильный. */
    hitStopMs: FEEL_TIERS.medium.hitStopMs,
    hitStopLargeMs: FEEL_TIERS.large.hitStopMs,
    /** Ударная волна от спецфишки: радиус (в клетках), сдвиг соседей (доля клетки), время «туда» (мс; обратно — столько же). */
    shockRadius: 2.6,
    shockPush: 0.12,
    shockOutMs: 70,
    /** Победный ход: замедление времени (множитель) и его длительность в реальных мс. */
    slowMoScale: 0.4,
    slowMoMs: 520,
    /** Порог «на волоске»: угроза в начале победного хода. */
    closeCallThreat: 0.9,
    /** Таймер: последние секунды тикают. */
    timerTickSec: 10,
    /** Экран результата: набегание оставшегося времени — мс на секунду и потолок общей длительности. */
    countUpPerSecMs: 45,
    countUpMaxMs: 1400,
    /** Печать «СПАСЁН» на победе: задержка после появления экрана, время падения, во сколько раз крупнее в начале,
     *  сила сплющивания при ударе (доля) и тряска экрана (мс, доля экрана). */
    stampDelayMs: 700,
    stampDropMs: 220,
    stampFromScale: 2.4,
    stampSquash: 0.14,
    stampShake: { duration: 160, intensity: 0.006 }
} as const;

/**
 * Комфорт эффектов (скил game-feel). Настройка «Тряска и вспышки» (settings.effects) и правила,
 * которые действуют всегда: яркие вспышки — не чаще 3 в секунду (WCAG 2.3.1), стоп-кадры в серии затухают.
 */
export const COMFORT = {
    flash: { windowMs: 1000, maxBright: 3, brightAlpha: 0.3, softAlpha: 0.15 },
    /** Спокойный режим (эффекты выкл.): любая вспышка не ярче этого — просто мягкий оттенок. */
    calmFlashAlpha: 0.12,
    /** Стоп-кадры: удар в течение chainMs после прошлого — короче в decay раз; короче minMs — без замирания. */
    hitStop: { chainMs: 450, decay: 0.5, minMs: 25 }
} as const;

/**
 * Супер-приём «Лапка-батарейка» (макет design-demos/super-meter.html, вариант C).
 * Правило заряда и ёмкость шкалы — в core/superMeter.ts (SUPER_METER_RULE), здесь — только вид и «сочность».
 */
export const SUPER = {
    /** Капсула в строке HUD: ширина (с «плюсиком» батарейки), радиус кнопки-лапки, число ячеек. */
    width: 300,
    buttonR: 40,
    cells: 5,
    /** Высота зоны нажатия (≥ 88 единиц — палец не промахнётся). */
    hitHeight: 112,
    /** Полёт искры заряда из поля в шкалу, мс. */
    chargeFlightMs: 480,
    /** Полная шкала: ячейки сливаются в полосу за столько мс; лапка «штампует» раз в столько мс. */
    mergeMs: 300,
    stampEveryMs: 1100,
    /** Молния вдоль корпуса: перерисовка «изломов» раз в столько мс. */
    crackleMs: 70,
    /** Режим выбора цвета: затемнение комнаты/HUD, покачивание фишек (градусы), его скорость. */
    dimAlpha: 0.38,
    wiggleDeg: 5,
    wiggleRate: 0.011,
    /** Удар: пауза после выбора (хит-стоп), промежуток между молниями, жизнь одной молнии, изломы. */
    hitStopMs: FEEL_TIERS.large.hitStopMs,
    boltStaggerMs: 38,
    boltMs: 300,
    boltSegment: 34,
    boltJitter: 15,
    /** Вспышка экрана и тряска камеры при ударе. */
    flashAlpha: 0.42,
    flashMs: 360,
    shake: tierShake(FEEL_TIERS.large),
    /** Надпись «СУПЕРХОД!»: сколько держится. */
    titleMs: 1100
} as const;

/** Ввод. */
export const INPUT = {
    /** Минимальная длина свайпа как доля размера клетки. */
    swipeThreshold: 0.33
} as const;

/** Визуальные эффекты. */
export const FX = {
    /** Искр на исчезнувшую фишку (уровень small; на каскаде прибавляется cascadeParticlesBoost). */
    particlesPerTile: FEEL_TIERS.small.particlesPerTile,
    particleReserve: 400,
    /**
     * Тряска камеры при срабатывании спецфишек — по уровням силы FEEL_TIERS (линия — средний, бомба — сильный).
     * Плавная, гаснет квадратично (TraumaShake).
     */
    shakeLine: tierShake(FEEL_TIERS.medium),
    shakeBomb: tierShake(FEEL_TIERS.large),
    /** Сколько лучей очистки линии держать в пуле (на луч — два: ореол и белая сердцевина). */
    beamPool: 12,
    /** Луч линии: рост от фишки к краям, общее время, вспышка лотка. */
    beamGrowMs: 120,
    beamMs: 550,
    beamTrayFlash: 0.18,
    /** Бомба цвета: короткая вспышка лотка. */
    bombFlash: 0.65,
    bombFlashMs: 320,
    /** Кольца-всплески при исчезновении фишек (пул). */
    ringPool: 24,
    ringMs: 420
} as const;

/**
 * Пружинистые движения фишек (макет dir-1): растяжение в полёте, сплющивание с затухающей пружиной
 * при приземлении, просадка нажатой фишки на свою толщину, «чпок» перед исчезновением, блеск в простое.
 */
export const MOTION = {
    /** Растяжение в полёте (к концу падения): по x сужается, по y вытягивается. */
    fallStretchX: 0.09,
    fallStretchY: 0.14,
    /** Приземление: k = e^(−a·decay)·cos(a·freq), a — секунды; scaleY·(1 − squashY·k), scaleX·(1 + squashX·k). */
    landMs: 560,
    landSquashY: 0.22,
    landSquashX: 0.17,
    landDecay: 7.5,
    landFreq: 24,
    /** Нажатая/выбранная фишка проседает на толщину (доля высоты текстуры), скорость (мс до ~63%). */
    pressDip: 0.12,
    pressMs: 45,
    /** Ведущая фишка при обмене чуть подрастает. */
    swapLeadGrow: 0.12,
    /** «Чпок»: первые popUp доли времени исчезновения фишка раздувается до popPeak, затем схлопывается. */
    popUp: 0.3,
    popStart: 1.08,
    popPeak: 1.28,
    /** Сила белой вспышки при «чпоке» (0..1). */
    popFlash: 0.7,
    /** Блеск: полоса пробегает по случайной фишке раз в glossMin..glossMax мс, за glossMs мс. */
    glossMinMs: 1800,
    glossMaxMs: 3600,
    glossMs: 480,
    glossFrames: 10
} as const;

/** Реакции комнаты: паника, облегчение, реплики мишки. */
export const REACTIONS = {
    /** Частота пульса тревоги (рад/мс) и сила подсветки рамки и виньетки. */
    pulseRate: 0.009,
    frameAlarm: 0.9,
    vignette: 0.45,
    /** Пульс таймера (удар в секунду) и его сила. */
    timerBeat: 0.06,
    /** Реплики: показ (мс) и пауза до следующей такой же, чтобы не частить у порога. */
    panicBubbleMs: 1700,
    panicBubbleCooldownMs: 7000,
    phewBubbleMs: 1300,
    phewBubbleCooldownMs: 4000,
    /** Полёт плашки «−N%» в колбу и пружинка колбы. */
    reliefFlightMs: 720,
    gaugeWobbleMs: 700,
    /** Мишка: моргание (раз в min..max мс) и подскок при «Фух!». */
    blinkMinMs: 2800,
    blinkMaxMs: 5200,
    blinkMs: 130,
    hopMs: 700,
    hopHeight: 16,
    /** Капли пота в панике: раз в sweatEveryMs мс одна капля скатывается вниз. */
    sweatEveryMs: 650,
    sweatMs: 700
} as const;

/**
 * Текстуры мишки Лапкинса (src/game/assets/heroArt.ts): рисунок в «единицах мишки» (ступни — 0, рост ≈ 180),
 * unit пикселей текстуры на единицу (чёткость при увеличении). Поле рисунка — от left до right по x и от top до
 * bottom по y (с запасом на шапки, шлем, плащ и звёздочки). Линии груди/подбородка (подъём жидкости) — HERO_LINES в heroArt.ts.
 */
export const HERO_ART = {
    unit: 2,
    width: 500,
    height: 528,
    /** Точка «ступни» в пикселях текстуры. */
    footX: 250,
    footY: 500,
    /** Масштаб спрайта в комнате уровня (при росте комнаты ×1). */
    scale: 0.74
} as const;

/**
 * Комната-коробка уровня (в координатах безопасной области). Низ комнаты фиксирован над лотком,
 * верх рамки на экране 9:16 уходит за край, на вытянутых экранах над ним остаётся место для HUD.
 */
export const ROOM = {
    /** Внешний край рамки от краёв экрана. */
    sideMargin: 6,
    /** Верх рамки на экране 9:16 (за краем экрана, HUD внутри комнаты). */
    frameTop: -30,
    /**
     * Вытянутые экраны: строка HUD над рамкой (отступ сверху, высота плашек с толщиной, зазор до рамки).
     * Если так верх рамки оказывается не выше tallFrameTopMax, экран считается «обычным» (9:16): рамка
     * уходит за край (frameTop), HUD — внутри комнаты.
     */
    hudTopMargin: 22,
    /** Зазор между «чёлкой» (safe-area-inset-top) и строкой HUD. */
    insetGap: 8,
    hudBand: 90,
    hudGap: 22,
    tallFrameTopMax: 40,
    /** Низ лицевой грани рамки (под ней ещё толщина). */
    frameBottom: 436,
    /** Ширина рамки и её толщина снизу. */
    frameWidth: 18,
    frameThickness: 16,
    /**
     * Высота стены (от пола до верха) на экране 9:16. В более высокой комнате мишка и цифра крупнее:
     * рост = 1 + (высота / baseInnerHeight − 1) · growGain, не больше growMax (мишка заполняет комнату, как в макете).
     */
    baseInnerHeight: 430,
    growGain: 1.6,
    growMax: 1.32,
    /** Мишка стоит на полу комнаты: середина по x и насколько ступни выше пола (при росте ×1). */
    heroX: 412,
    heroFloorLift: 4,
    /**
     * На вытянутых экранах мишка растёт с комнатой, но не больше чем ×tallHeroGrowMax (цифра — до growMax):
     * иначе широкая голова упирается в цифру и плашку «60%».
     */
    tallHeroGrowMax: 1.12,
    /** Огромная цифра угрозы на левой стене: левый край, базовая линия над полом, кегль (при росте ×1). */
    numeralX: 36,
    numeralLift: 34,
    numeralFont: 232,
    /** Правый край, за который цифра не заходит (дальше — мишка). */
    numeralMaxRight: 278,
    /**
     * На 9:16 и планшетах HUD внутри комнаты: мишка чуть меньше, чтобы шапки не упирались в HUD,
     * а строка HUD прижата выше (центр строки от верха видимой области).
     */
    compactHeroScale: 0.9,
    compactHudY: 46
} as const;

/** Цвета огромной цифры угрозы: лицо (градиент), толщина, подводная часть; hot — при панике. */
export interface NumeralTheme
{
    readonly face: readonly [ string, string ];
    readonly side: string;
    readonly under: string;
    readonly faceHot: readonly [ string, string ];
    readonly sideHot: string;
    readonly underHot: string;
    /** Контур подводной копии: без него тонкие части цифр («4») теряются на светлой воде. */
    readonly underEdge: string;
    readonly underEdgeHot: string;
}

/**
 * Как показывать часть цифры, ушедшую под жидкость.
 * ripple — светлая копия нарезана полосками, которые колышутся (вода);
 * melt — бледно-золотая копия нарезана столбиками, которые неровно «стекают» вниз (лава);
 * still — светлая копия-«оттиск» без движения (песок, снег, лианы: угроза плотная, цифра проступает сквозь неё).
 */
export type NumeralUnderMode = 'ripple' | 'melt' | 'still';

export const NUMERAL_THEMES = {
    water: { face: [ '#FFFFFF', '#FFE8C4' ], side: '#C9733A', under: '#E9FCFF', faceHot: [ '#FFC2CA', '#FF8A96' ], sideHot: '#C42446', underHot: '#FFD3DA', underEdge: '#0B6FA6', underEdgeHot: '#B0284F' },
    lava: { face: [ '#FFF4EA', '#F6CFC0' ], side: '#8E3350', under: '#FFF1B8', faceHot: [ '#FFD9BE', '#FFA071' ], sideHot: '#B8340F', underHot: '#FFE29A', underEdge: '#A3261A', underEdgeHot: '#C2300E' },
    sand: { face: [ '#FFFFFF', '#FFF0D0' ], side: '#C98A3E', under: '#FFF6DC', faceHot: [ '#FFC2CA', '#FF8A96' ], sideHot: '#C42446', underHot: '#FFD3DA', underEdge: '#8E6428', underEdgeHot: '#B0284F' },
    snow: { face: [ '#FFFFFF', '#E6F4FF' ], side: '#5C8CC8', under: '#F2FAFF', faceHot: [ '#FFC2CA', '#FF8A96' ], sideHot: '#C42446', underHot: '#FFD3DA', underEdge: '#3A6AB0', underEdgeHot: '#B0284F' },
    vines: { face: [ '#FFFFFF', '#F0FFE0' ], side: '#3A9258', under: '#F4FFEA', faceHot: [ '#FFC2CA', '#FF8A96' ], sideHot: '#C42446', underHot: '#FFD3DA', underEdge: '#1F6B2A', underEdgeHot: '#B0284F' },
    air: { face: [ '#FFFFFF', '#E8E0FF' ], side: '#5A4CB8', under: '#FFFFFF', faceHot: [ '#FFC2CA', '#FF8A96' ], sideHot: '#C42446', underHot: '#FFD3DA', underEdge: '#5A4CB8', underEdgeHot: '#B0284F' }
} as const satisfies Record<string, NumeralTheme>;

/** Правила спасения. */
export const RESCUE = {
    /** Выше этого уровня угрозы мишка паникует. */
    panicThreshold: 0.6
} as const;

/** Порядок отрисовки слоёв уровня. Сцена спасения выше фишек: она закрывает досыпание над полем. */
export const DEPTH = {
    boardBack: 0,
    tiles: 2,
    /**
     * Полоса лотка над первым рядом (BoardView): закрывает досыпающиеся фишки в щели между комнатой
     * и полем. Выше обычных фишек, ниже обмениваемых и «чпокающих» (tiles + 0.5) и рамки выбора.
     */
    spawnCover: 2.4,
    select: 3,
    fx: 4,
    particles: 5,
    rescue: 10,
    hud: 20,
    overlay: 30
} as const;

/** Пулы спрайтов фишек: запас сверх размера поля (на одновременные исчезновения и досыпание). */
export const POOL = {
    tileExtra: 24
} as const;

/** Желейная палитра фишек: основной цвет, тёмный (толщина, тень символа), светлый (верх грани). */
export interface TileShades
{
    readonly base: number;
    readonly dark: number;
    readonly light: number;
}

/** Порядок совпадает с COLOR_NAMES в core/level.ts. Общая палитра леденцов из макета dir-mix. */
export const TILE_PALETTE: readonly TileShades[] = [
    { base: 0xff5468, dark: 0xc42446, light: 0xff9aa8 }, // red
    { base: 0x2f8cff, dark: 0x1a55c4, light: 0x8cc0ff }, // blue
    { base: 0x5bcf3a, dark: 0x2c8f22, light: 0xa8ee88 }, // green
    { base: 0xffc93a, dark: 0xd4860e, light: 0xffe7a0 }, // yellow
    { base: 0xa65cff, dark: 0x6a2ed0, light: 0xd4aaff }  // purple
];

/** Основные цвета фишек (для частиц, лучей и UI). */
export const TILE_COLORS: readonly number[] = TILE_PALETTE.map((p) => p.base);

/** Оформление поля по мирам: фон вокруг лотка, лоток, клетки-слоты. */
export interface BoardTheme
{
    /** Фон экрана вокруг лотка и его диагональные полосы. */
    readonly bg: number;
    readonly bgStripe: number;
    readonly tray: number;
    /** Толщина лотка (низ). */
    readonly trayDark: number;
    /** Светлая кромка сверху. */
    readonly trayLight: number;
    readonly cellA: number;
    readonly cellB: number;
}

export const BOARD_THEMES = {
    water: { bg: 0x3bddb0, bgStripe: 0x36d3a8, tray: 0x0f4a50, trayDark: 0x08292d, trayLight: 0x1f6a71, cellA: 0x0b3a3f, cellB: 0x0d4248 },
    lava: { bg: 0x4a1830, bgStripe: 0x511b35, tray: 0x4a1a36, trayDark: 0x26091a, trayLight: 0x74345a, cellA: 0x2f0e22, cellB: 0x36112a },
    // Новые миры (макет worlds-a.html, «Яркий день»).
    sand: { bg: 0xf7c873, bgStripe: 0xf2bd62, tray: 0x7a4a22, trayDark: 0x4a2a10, trayLight: 0x9e6a38, cellA: 0x6a3e1a, cellB: 0x734420 },
    snow: { bg: 0x9fd8ff, bgStripe: 0x94d0fa, tray: 0x1f4e8c, trayDark: 0x0f2c56, trayLight: 0x3a70b4, cellA: 0x173f75, cellB: 0x1a447d },
    vines: { bg: 0x7ed957, bgStripe: 0x74d04c, tray: 0x1f6b3a, trayDark: 0x0e3d1e, trayLight: 0x3a9258, cellA: 0x17572e, cellB: 0x1b6034 },
    air: { bg: 0xb8a6ff, bgStripe: 0xae9afa, tray: 0x3b2f8a, trayDark: 0x1e1650, trayLight: 0x5a4cb8, cellA: 0x30267a, cellB: 0x352a82 }
} as const satisfies Record<WorldId, BoardTheme>;

/** Тема поля по типу угрозы (мир — worldOfThreat). */
export function boardThemeFor (threatType: ThreatType): BoardTheme
{
    return BOARD_THEMES[worldOfThreat(threatType)];
}

/**
 * Оформление комнаты-коробки по мирам (макет dir-mix). Выбирается по типу угрозы (roomThemeFor),
 * поэтому новые уровни не требуют кода: достаточно threatType в JSON.
 */
export interface RoomTheme
{
    /** Ключ темы (мир): по нему выбираются запечённые текстуры рамки, HUD и рисунок стены. */
    readonly id: WorldId;
    /** Тёмный мир (вечер): подписи на фоне — кремовые, иначе — тёмные. */
    readonly dark: boolean;
    /**
     * Сцена выживания: рисунок мира целиком рисует рендерер угрозы (море, вулкан, ракета…) —
     * без обоев, гирлянды, рисунка стены, огромной цифры и пунктира паники на стене.
     */
    readonly scene: boolean;
    /** Музыка мира (генеративная, audio/Music.ts). */
    readonly music: WorldId;
    /** Фон мира вокруг коробки (те же полосы, что у поля). */
    readonly board: BoardTheme;
    readonly frame: number;
    readonly frameDark: number;
    readonly frameLight: number;
    readonly wall: number;
    readonly wallStripe: number;
    /** Тень под верхней кромкой стены. */
    readonly topShade: { readonly color: number; readonly alpha: number; readonly height: number };
    /** Гирлянда: флажки (день), лампочки (вечер), листочки (джунгли) или звёздочки (космос). */
    readonly garland: 'flags' | 'lights' | 'leaves' | 'stars';
    readonly garlandWire: number;
    readonly garlandColors: readonly number[];
    /** Огромная цифра угрозы. */
    readonly numeral: NumeralTheme;
    readonly numeralUnder: NumeralUnderMode;
    /** Тёплый свет угрозы на кромке лотка (0 — нет). */
    readonly trayGlow: number;
    /** Плашки HUD и колба-шкала. */
    readonly hud: HudTheme;
}

/**
 * Цвета HUD уровня (макет dir-mix): тёмная плашка уровня и тега шкалы — цвета рамки, тревожная плашка
 * таймера и тега «60%» — alarm, колба — кремовая с жидкостью цвета угрозы.
 */
export interface HudTheme
{
    readonly pill: number;
    readonly pillDark: number;
    readonly alarm: number;
    readonly alarmDark: number;
    /** Подкраска колбы выше отметки паники. */
    readonly alarmFill: number;
    /** Пустая часть колбы и её толщина. */
    readonly track: number;
    readonly flaskDark: number;
    /** Жидкость в колбе: светлый край → основной цвет. */
    readonly gaugeLight: number;
    readonly gauge: number;
    /** Пунктир порога паники на стене: цвет и непрозрачность (на тёмной стене лавы — ярче). */
    readonly panicLine: number;
    readonly panicLineAlpha: number;
}

export const ROOM_THEMES = {
    water: {
        id: 'water',
        dark: false,
        scene: true,
        music: 'water',
        board: BOARD_THEMES.water,
        frame: 0x0f4a50,
        frameDark: 0x08292d,
        frameLight: 0x1f6a71,
        wall: 0xffc48c,
        wallStripe: 0xffcf9f,
        topShade: { color: 0x783c14, alpha: 0.22, height: 34 },
        garland: 'flags',
        garlandWire: 0x0b2e33,
        garlandColors: [ 0x3bddb0, 0xfff3da, 0xff4d5e, 0x22b8e0 ],
        numeral: NUMERAL_THEMES.water,
        numeralUnder: 'ripple',
        trayGlow: 0,
        hud: { pill: 0x0f4a50, pillDark: 0x08292d, alarm: 0xc42446, alarmDark: 0x7e1229, alarmFill: 0xff4d5e, track: 0xe8dcc4, flaskDark: 0x08292d, gaugeLight: 0x46c8ea, gauge: 0x0d86bf, panicLine: 0xc42446, panicLineAlpha: 0.6 }
    },
    // Вечер: винные стены и рамка, гирлянда-лампочки; единственный сильный свет — от лавы.
    lava: {
        id: 'lava',
        dark: true,
        scene: true,
        music: 'lava',
        board: BOARD_THEMES.lava,
        frame: 0x5a2140,
        frameDark: 0x2e0d1f,
        frameLight: 0x8a4168,
        wall: 0x4e1d3b,
        wallStripe: 0x55203f,
        topShade: { color: 0x14030c, alpha: 0.5, height: 130 },
        garland: 'lights',
        garlandWire: 0x1e0814,
        garlandColors: [ 0xffe27a, 0xffb98a, 0xffd27a, 0xff9f9f ],
        numeral: NUMERAL_THEMES.lava,
        numeralUnder: 'melt',
        trayGlow: 0.35,
        hud: { pill: 0x5a2140, pillDark: 0x2e0d1f, alarm: 0xb8340f, alarmDark: 0x6e1a08, alarmFill: 0xff6a2a, track: 0xe6d0c2, flaskDark: 0x2e0d1f, gaugeLight: 0xffc24a, gauge: 0xe2401e, panicLine: 0xff7a2e, panicLineAlpha: 0.92 }
    },
    // Пустыня: солнечная песочная коробка, окно с барханами; песок сыплется из потолка.
    sand: {
        id: 'sand',
        dark: false,
        scene: true,
        music: 'sand',
        board: BOARD_THEMES.sand,
        frame: 0x9a5a24,
        frameDark: 0x5e3410,
        frameLight: 0xc07a3c,
        wall: 0xffd98e,
        wallStripe: 0xffe2a6,
        topShade: { color: 0x7a3c14, alpha: 0.2, height: 34 },
        garland: 'flags',
        garlandWire: 0x5e3410,
        garlandColors: [ 0x3bddb0, 0xfff3da, 0xff6a3d, 0x2f8cff ],
        numeral: NUMERAL_THEMES.sand,
        numeralUnder: 'still',
        trayGlow: 0,
        hud: { pill: 0x9a5a24, pillDark: 0x5e3410, alarm: 0xc42446, alarmDark: 0x7e1229, alarmFill: 0xff4d5e, track: 0xe8dcc4, flaskDark: 0x5e3410, gaugeLight: 0xffd27a, gauge: 0xe09a3e, panicLine: 0xc42446, panicLineAlpha: 0.6 }
    },
    // Мороз: голубая коробка со снежинками, окно с горами; лавина и сугробы.
    snow: {
        id: 'snow',
        dark: false,
        scene: true,
        music: 'snow',
        board: BOARD_THEMES.snow,
        frame: 0x1f4e8c,
        frameDark: 0x0f2c56,
        frameLight: 0x3a70b4,
        wall: 0xcfeaff,
        wallStripe: 0xdbf0ff,
        topShade: { color: 0x0f2c56, alpha: 0.2, height: 34 },
        garland: 'flags',
        garlandWire: 0x0f2c56,
        garlandColors: [ 0xff4d5e, 0xffffff, 0x3bddb0, 0xffc93a ],
        numeral: NUMERAL_THEMES.snow,
        numeralUnder: 'still',
        trayGlow: 0,
        hud: { pill: 0x1f4e8c, pillDark: 0x0f2c56, alarm: 0xc42446, alarmDark: 0x7e1229, alarmFill: 0xff4d5e, track: 0xe8dcc4, flaskDark: 0x0f2c56, gaugeLight: 0xbfe0ff, gauge: 0x3a80d0, panicLine: 0xc42446, panicLineAlpha: 0.6 }
    },
    // Джунгли: салатовая коробка с резными листьями; лианы растут от пола и свисают с потолка.
    vines: {
        id: 'vines',
        dark: false,
        scene: true,
        music: 'vines',
        board: BOARD_THEMES.vines,
        frame: 0x1f6b3a,
        frameDark: 0x0e3d1e,
        frameLight: 0x3a9258,
        wall: 0xd8f5b5,
        wallStripe: 0xe2f8c6,
        topShade: { color: 0x0e3d1e, alpha: 0.2, height: 34 },
        garland: 'leaves',
        garlandWire: 0x0e3d1e,
        garlandColors: [ 0x5bcf3a, 0x3baa4a, 0xffc93a, 0xff6a8a ],
        numeral: NUMERAL_THEMES.vines,
        numeralUnder: 'still',
        trayGlow: 0,
        hud: { pill: 0x1f6b3a, pillDark: 0x0e3d1e, alarm: 0xc42446, alarmDark: 0x7e1229, alarmFill: 0xff4d5e, track: 0xe8dcc4, flaskDark: 0x0e3d1e, gaugeLight: 0xa8ee88, gauge: 0x3aaa4a, panicLine: 0xc42446, panicLineAlpha: 0.6 }
    },
    // Космос: лиловая каюта с иллюминатором; пузырь воздуха вокруг мишки сжимается, снаружи — открытый космос.
    air: {
        id: 'air',
        dark: false,
        scene: true,
        music: 'air',
        board: BOARD_THEMES.air,
        frame: 0x3b2f8a,
        frameDark: 0x1e1650,
        frameLight: 0x5a4cb8,
        wall: 0xe6deff,
        wallStripe: 0xede7ff,
        topShade: { color: 0x1e1650, alpha: 0.2, height: 34 },
        garland: 'stars',
        garlandWire: 0x1e1650,
        garlandColors: [ 0xffe27a, 0xffffff, 0x7fe9ff ],
        numeral: NUMERAL_THEMES.air,
        numeralUnder: 'still',
        trayGlow: 0,
        hud: { pill: 0x3b2f8a, pillDark: 0x1e1650, alarm: 0xc42446, alarmDark: 0x7e1229, alarmFill: 0xff4d5e, track: 0xe8dcc4, flaskDark: 0x1e1650, gaugeLight: 0xd4c6ff, gauge: 0x9c7bff, panicLine: 0xc42446, panicLineAlpha: 0.6 }
    }
} as const satisfies Record<WorldId, RoomTheme>;

/** Тема комнаты по типу угрозы (мир — worldOfThreat): новые уровни не требуют кода. */
export function roomThemeFor (threatType: ThreatType): RoomTheme
{
    return ROOM_THEMES[worldOfThreat(threatType)];
}

/** Общие цвета нового стиля (макет dir-mix). */
export const STYLE_COLORS = {
    ink: 0x0b2e33,
    inkCss: '#0B2E33',
    cream: 0xfff3da,
    creamDark: 0xe2c79c,
    mint: 0x3bddb0,
    mintDark: 0x1ba584
} as const;

/** Фон до первой сцены — тёплый, как у загрузки и меню (MENU_THEME.bg). */
export const UI_COLORS = {
    background: 0xffd8b0
} as const;

/** Затемнение при переходах между сценами (RGB «чернил» — тёмная бирюза, подходит обоим мирам). */
export const FADE_RGB = [ 11, 46, 51 ] as const;

/**
 * Кнопки-желе (меню, пауза, результат): лицо, толщина и цвет подписи.
 * mint — главная кнопка, cream — второстепенная, muted — выключенное состояние, water/lava — тёмные кнопки цвета рамки мира.
 */
export const JELLY_KINDS = {
    mint: { face: 0x3bddb0, dark: 0x1ba584, text: '#0B2E33' },
    cream: { face: 0xfff3da, dark: 0xe2c79c, text: '#0B2E33' },
    /** Приглушённая (выключенный выключатель в меню). */
    muted: { face: 0xe0cdb4, dark: 0xb39c80, text: '#0B2E33' },
    water: { face: 0x0f4a50, dark: 0x08292d, text: '#FFF3DA' },
    lava: { face: 0x5a2140, dark: 0x2e0d1f, text: '#FFF3DA' },
    sand: { face: 0x9a5a24, dark: 0x5e3410, text: '#FFF3DA' },
    snow: { face: 0x1f4e8c, dark: 0x0f2c56, text: '#FFF3DA' },
    vines: { face: 0x1f6b3a, dark: 0x0e3d1e, text: '#FFF3DA' },
    air: { face: 0x3b2f8a, dark: 0x1e1650, text: '#FFF3DA' }
} as const;

export type JellyKind = keyof typeof JELLY_KINDS;

/** Желейная кнопка: высота лица, толщина под ним и на сколько лицо проседает при нажатии (доля толщины). */
export const JELLY_BUTTON = {
    faceHeight: 92,
    thickness: 13,
    pressDepth: 0.8,
    fontSize: 40
} as const;

/**
 * Главное меню: тёплый персиково-кремовый фон (как обои водной комнаты), чтобы мятный мишка не терялся;
 * мята — только акцентом. За мишкой — мягкое пятно света и лучи, под ним — кремовый подиум.
 */
export const MENU_THEME = {
    bg: 0xffd8b0,
    bgStripe: 0xffe1c0,
    /** Пятно света за мишкой: цвет и непрозрачность. */
    spotlight: 0xffffff,
    spotlightAlpha: 0.85,
    /** Лучи-«солнышко» за мишкой (медленно вращаются). */
    rays: 0xfff6e6,
    raysAlpha: 0.55,
    /** Подиум: лицо, толщина. */
    podium: 0xfff3da,
    podiumDark: 0xe2c79c
} as const;
