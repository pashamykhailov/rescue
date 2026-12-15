import type { WorldId } from '../../core/chapters';
import type { SurpriseKind } from '../../core/surprises';
import type { Difficulty } from '../../core/rescueRun';
import type { HeroLook } from '../../core/level';
import type { ColorIndex, SpecialKind } from '../../core/types';

// Ключи всех текстур. Игровой код обращается к графике только через эти ключи,
// поэтому замена заглушек на настоящую графику не трогает логику.

export const TEX = {
    /** Бонусы: радужный бриллиант, его лучи, прохладная дымка «время стоит». */
    gem: 'bonus-gem',
    gemRays: 'bonus-gem-rays',
    bonusHaze: 'bonus-haze',
    tileBomb: 'tile-bomb',
    boardCell: 'board-cell',
    selectRing: 'select-ring',
    particleDot: 'particle-dot',
    particleBubble: 'particle-bubble',
    particleSpark: 'particle-spark',
    particleStar: 'particle-star',
    fxBeam: 'fx-beam',
    reliefPill: 'fx-relief-pill',
    /** Блеск, пробегающий по фишке в простое: несколько кадров (полоса в разных местах грани). */
    fxGloss: 'fx-gloss',
    /** Кольцо-всплеск при исчезновении фишки (белое, красится tint-ом). */
    fxRing: 'fx-ring',
    /** Мягкая виньетка по краям комнаты при панике (белая, красится tint-ом). */
    fxVignette: 'fx-vignette',
    /** Капля пота мишки (скатывается в панике). */
    fxSweat: 'fx-sweat',
    /** Флажок гирлянды (белый, красится tint-ом; качается). */
    roomFlag: 'room-flag',
    /** Листочек и звёздочка гирлянды (джунгли, космос; белые, красятся tint-ом). */
    roomLeaf: 'room-leaf',
    roomStar: 'room-star',
    /** Лист монстеры на стене джунглей (белый, красится tint-ом). */
    roomMonstera: 'room-monstera',
    wallTopShade: 'room-wall-shade',
    /** Новые миры: лист и цветы лиан, белый градиент глубины песка/снега (красится tint-ом). */
    threatLeaf: 'threat-leaf',
    threatFlower: 'threat-flower',
    threatShade: 'threat-shade',
    waterBubble: 'water-bubble',
    waterDepth: 'water-depth',
    /** Мягкая светящаяся точка (угольки лавы, ореолы лампочек), рисуется в режиме ADD. */
    glowDot: 'fx-glow-dot',
    lavaDepth: 'lava-depth',
    /** Вертикальный белый градиент «прозрачно → сильно» (тёплый свет лавы на стене), красится tint-ом. */
    wallWash: 'room-wall-wash',
    /** Динамические CanvasTexture огромной цифры угрозы (перерисовываются при смене значения, не в манифесте). */
    threatNumeral: 'threat-numeral',
    threatNumeralUnder: 'threat-numeral-under',
    threatNumeralHot: 'threat-numeral-hot',
    /** Знак «%» огромной цифры — отдельной картинкой: он не режется поверхностью, а всплывает на ней. */
    threatNumeralPct: 'threat-numeral-pct',
    /** HUD уровня: кремовая плашка (пауза, «Собирай:», таймер), секундомер, полоски паузы. */
    hudPillCream: 'hud-pill-cream',
    hudStopwatch: 'hud-stopwatch',
    hudPauseBars: 'hud-pause-bars',
    /** Меню и экраны: замочек и галочка узлов уровней, облачко пара/сажи. */
    uiLock: 'ui-lock',
    uiCheck: 'ui-check',
    uiPuff: 'ui-puff',
    /** Значки настроек: звук, музыка, вибрация и перечёркивание «выключено». */
    uiSound: 'ui-sound',
    uiMusic: 'ui-music',
    uiVibrate: 'ui-vibrate',
    /** Значок «тряска и вспышки»: звёздочка-удар с волнами. */
    uiEffects: 'ui-effects',
    uiSlash: 'ui-slash',
    /** Мягкое белое пятно света (за мишкой в меню), красится tint-ом. */
    uiSpotlight: 'ui-spotlight',
    /** Карта уровней: звезда счёта, стрелка «к текущему», полоса затемнения у краёв экрана (белая, tint). */
    mapStar: 'map-star',
    mapArrow: 'map-arrow',
    mapFade: 'map-fade',
    /** Нижнее меню: белое свечение под активной вкладкой, лучи фона экранов вкладок. */
    tabGlow: 'tab-glow',
    tabRays: 'tab-rays',
    /** Лапка-указатель обучения. */
    tourPaw: 'tour-paw',
    /** Знак Лапкинса «лапка-печать»: крупная (логотип, загрузка) и маленькая (бегунок загрузки). */
    pawStamp: 'paw-stamp',
    pawStampSmall: 'paw-stamp-small',
    /** Кнопка-лапка шкалы супер-приёма: мятная (копится) и золотая (полная). */
    superPaw: 'super-paw',
    superPawGold: 'super-paw-gold',
    /** Печать «СПАСЁН • УРОВЕНЬ N» на победе — динамическая, перерисовывается под номер уровня (не в манифесте). */
    pawStampRing: 'paw-stamp-ring',
    /** Надпись логотипа «Лапкинс» + «Minty Rescue»: для светлого фона и для тёмного (со свечением). */
    brandWord: 'brand-word',
    brandWordDark: 'brand-word-dark',
    /** Фон экрана загрузки (бирюзовое свечение). */
    loadBg: 'load-bg'
} as const;

/**
 * Узел карты уровней: пройден (с 1–3 звёздами), закрыт или текущий — по миру главы.
 * Узлы бывают двух видов: вечерние (лава) и дневные (все светлые миры рисуют одинаково).
 */
export function mapNodeTextureKey (world: WorldId, state: 'done' | 'locked' | 'current', stars = 0): string
{
    const look = world === 'lava' ? 'lava' : 'water';

    return state === 'done' ? `map-node-done-${look}-${stars}` : `map-node-${state}-${look}`;
}

/** Значок сложности. */
export function modeTextureKey (mode: Difficulty): string
{
    return `mode-${mode}`;
}

/** Слои кнопки-желе по виду (JELLY_KINDS): основа с толщиной и лицо, которое проседает при нажатии. */
export function jellyTextureKeys (kind: string): { base: string; face: string }
{
    return { base: `ui-jelly-${kind}-base`, face: `ui-jelly-${kind}-face` };
}

/** Тревожная рамка комнаты (цвета паники), проявляется поверх обычной при пульсе. */
export function roomAlarmFrameTextureKey (themeId: WorldId): string
{
    return `room-frame-alarm-${themeId}`;
}

/** Текстура рамки комнаты для темы (RoomTheme.id). */
export function roomFrameTextureKey (themeId: WorldId): string
{
    return `room-frame-${themeId}`;
}

/** Рисунок на стене комнаты мира (окно, иллюминатор, листья) — запекается под размер комнаты (RoomView). */
export function roomDecorTextureKey (themeId: WorldId): string
{
    return `room-decor-${themeId}`;
}

/** Текстуры HUD, зависящие от мира: тёмная плашка (уровень, тег шкалы), тревожная плашка, колба. */
export function hudTextureKeys (themeId: WorldId): { pill: string; alarm: string; flask: string }
{
    return { pill: `hud-pill-${themeId}`, alarm: `hud-alarm-${themeId}`, flask: `hud-flask-${themeId}` };
}

/** Ключ плитки-сюрприза «Капсула»: у помощника значок свой в каждом мире, радужная — одна на всех. */
export function surpriseTextureKey (kind: SurpriseKind, color: ColorIndex, world: WorldId): string
{
    return kind === 'rainbow' ? 'surprise-rainbow' : kind === 'helper' ? `surprise-helper-${world}-${color}` : `surprise-${kind}-${color}`;
}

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

/**
 * Текстура мишки Лапкинса: образ × состояние (calm, panic, saved) и кусок «моргание» (blink).
 * Например, hero-pirate-panic.
 */
export function heroTextureKey (outfit: HeroLook, state: 'calm' | 'panic' | 'saved' | 'blink'): string
{
    return `hero-${outfit}-${state}`;
}

/** Желейный кубик вкладки нижнего меню. */
export function tabTextureKey (id: string): string
{
    return `tab-${id}`;
}
