// Все настраиваемые числа игры в одном месте.

/** Безопасная область 9:16: всё важное помещается в неё на любом экране. */
export const SAFE_AREA = {
    width: 720,
    height: 1280
} as const;

/** Раскладка экрана уровня внутри безопасной области (в пикселях игры). */
export const LAYOUT = {
    /** Верхняя треть — сцена спасения. */
    rescue: { x: 0, y: 0, width: 720, height: 430 },
    /** Нижние две трети — поле. Фишки вписываются в эту область. */
    board: { x: 24, y: 452, width: 672, height: 792 },
    /** Максимальный размер клетки поля. */
    maxTileSize: 96,
    /** Доля клетки, которую занимает фишка (остальное — зазор). */
    tileFill: 0.9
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
    /** Пауза между шагами каскада. */
    cascadePause: 60,
    shuffle: 380,
    selectPulse: 520,
    /** Через сколько секунд бездействия показать подсказку. */
    hintDelay: 6000,
    /** Задержка перед экраном результата. */
    resultDelay: 1400
} as const;

/** Ввод. */
export const INPUT = {
    /** Минимальная длина свайпа как доля размера клетки. */
    swipeThreshold: 0.33
} as const;

/** Визуальные эффекты. */
export const FX = {
    particlesPerTile: 7,
    particleReserve: 400,
    /** Тряска камеры при срабатывании спецфишек: длительность (мс) и сила (доля экрана). */
    shakeLine: { duration: 160, intensity: 0.006 },
    shakeBomb: { duration: 280, intensity: 0.012 },
    /** Сколько лучей очистки линии держать в пуле. */
    beamPool: 12
} as const;

/**
 * Размеры спрайта короля. При замене графики поправьте chinY — высоту подбородка от верха текстуры:
 * угроза = 1 означает, что жидкость дошла до этой линии.
 */
export const KING_ART = {
    width: 200,
    height: 260,
    chinY: 150,
    /** Масштаб спрайта на сцене. */
    scale: 1
} as const;

/** Правила спасения. */
export const RESCUE = {
    /** Выше этого уровня угрозы король паникует. */
    panicThreshold: 0.6
} as const;

/** Порядок отрисовки слоёв уровня. Сцена спасения выше фишек: она закрывает досыпание над полем. */
export const DEPTH = {
    boardBack: 0,
    tiles: 2,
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

/** Цвета фишек (для частиц и UI). Порядок совпадает с COLOR_NAMES в core/level.ts. */
export const TILE_COLORS: readonly number[] = [
    0xe5484d, // red
    0x3e8ef7, // blue
    0x3fbf6a, // green
    0xf5c23a, // yellow
    0x9b5de5  // purple
];

/** Палитра интерфейса. */
export const UI_COLORS = {
    background: 0x1b1530,
    boardBack: 0x2a2147,
    boardCell: 0x352b5a,
    panel: 0x2f2552,
    text: '#ffffff',
    textDim: '#c9bfee',
    accent: 0xffc94a,
    danger: 0xff5a5a
} as const;
