import Phaser from 'phaser';
import type { BoardTheme, JellyKind, RoomTheme, TileShades } from '../../config/gameConfig';
import { FADE_RGB, JELLY_BUTTON, JELLY_KINDS, ROOM, STYLE_COLORS, TILE_PALETTE } from '../../config/gameConfig';
import { STRINGS } from '../../config/strings';
import { HUD_PILL, JELLY, ROOM_FRAME } from '../assets/placeholders';
import { jellyTextureKeys, roomFrameTextureKey, TEX } from '../assets/textureKeys';
import type { SettingKey } from '../../storage/SettingsStore';
import { analytics, audio, haptics, hapticsAvailable, settings } from '../services';
import { addHiResCanvas } from './renderScale';
import { sceneShaker } from './TraumaShake';

/** Пробная тряска при включении настройки «Тряска и вспышки». */
const EFFECTS_PREVIEW_SHAKE = { duration: 320, x: 0.012, y: 0.008 } as const;

// Только системные шрифты (внешних нет): Windows — Segoe UI, iOS/macOS — системный San Francisco
// (system-ui / -apple-system), Android — Roboto. Жирность задаётся отдельно (bold / 900).
export const FONT_FAMILY = '"Segoe UI", system-ui, -apple-system, Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';

/** Плотный шрифт плашек HUD (вес 900): Segoe UI Black / Arial Black, на телефонах — SF Heavy / Roboto Black. */
export const FONT_HEAVY = '"Segoe UI Black", "Arial Black", system-ui, -apple-system, Roboto, "Noto Sans", "Helvetica Neue", Arial, sans-serif';

/**
 * Узкий шрифт цифр (огромная цифра угрозы, таймер). Windows — Bahnschrift, iOS — Avenir Next Condensed,
 * Android — Roboto Condensed (системное семейство sans-serif-condensed), дальше — обычные гротески.
 */
export const FONT_NUMERIC = 'Bahnschrift, "Avenir Next Condensed", "Roboto Condensed", "sans-serif-condensed", "Arial Narrow", system-ui, -apple-system, Roboto, Arial, sans-serif';

export const CREAM_CSS = '#FFF3DA';

export function makeText (
    scene: Phaser.Scene,
    x: number,
    y: number,
    text: string,
    size: number,
    color = '#ffffff',
    extra: Phaser.Types.GameObjects.Text.TextStyle = {}
): Phaser.GameObjects.Text
{
    return scene.add.text(x, y, text, {
        fontFamily: FONT_FAMILY,
        fontSize: `${size}px`,
        fontStyle: 'bold',
        color,
        stroke: STYLE_COLORS.inkCss,
        strokeThickness: Math.max(2, Math.round(size / 8)),
        align: 'center',
        ...extra
    }).setOrigin(0.5);
}

/** Плотная подпись (вес 900) цвета «чернил» или крема — для плашек и кнопок. */
export function makeHeavyText (scene: Phaser.Scene, x: number, y: number, text: string, size: number, color: string = STYLE_COLORS.inkCss): Phaser.GameObjects.Text
{
    return scene.add.text(x, y, text, {
        fontFamily: FONT_HEAVY,
        fontSize: `${size}px`,
        fontStyle: '900',
        color,
        align: 'center'
    }).setOrigin(0.5);
}

/** Переход между сценами: затемнение «чернилами», затем действие. Ввод на время перехода выключен. */
export function fadeTo (scene: Phaser.Scene, action: () => void, duration = 200): void
{
    scene.input.enabled = false;
    scene.cameras.main.fadeOut(duration, ...FADE_RGB);
    scene.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () =>
    {
        scene.input.enabled = true;
        action();
    });
}

/** Появление сцены из затемнения. */
export function fadeIn (scene: Phaser.Scene, duration = 250): void
{
    scene.cameras.main.fadeIn(duration, ...FADE_RGB);
}

// ---------- кнопки-желе ----------

export interface JellyOptions
{
    readonly kind?: JellyKind;
    /** Ширина; по умолчанию — по подписи (не меньше minWidth). */
    readonly width?: number;
    readonly minWidth?: number;
    readonly faceHeight?: number;
    readonly fontSize?: number;
    /** Имя объекта (для автотестов: поиск кнопки по имени). */
    readonly name?: string;
}

/**
 * Желейная плашка с толщиной (макет dir-1): основа (толщина) + лицо + подпись.
 * Контейнер с центром в центре лица. press(0..1) опускает лицо на толщину — «нажатие = просадка».
 */
export class JellyPill extends Phaser.GameObjects.Container
{
    readonly face: Phaser.GameObjects.NineSlice;
    readonly label: Phaser.GameObjects.Text;
    readonly faceHeight: number;
    readonly thickness: number;
    readonly pillWidth: number;

    constructor (scene: Phaser.Scene, x: number, y: number, text: string, options: JellyOptions = {})
    {
        super(scene, x, y);

        const kind = options.kind ?? 'cream';
        const faceH = options.faceHeight ?? JELLY_BUTTON.faceHeight;
        const th = Math.round(JELLY_BUTTON.thickness * Math.min(1, faceH / JELLY_BUTTON.faceHeight + 0.15));
        const keys = jellyTextureKeys(kind);
        const fontSize = options.fontSize ?? JELLY_BUTTON.fontSize;

        this.label = makeHeavyText(scene, 0, 1, text, fontSize, JELLY_KINDS[kind].text);
        const w = options.width ?? Math.max(options.minWidth ?? 0, Math.ceil(this.label.width) + fontSize * 1.6);
        // NineSlice не меньше двух углов по высоте.
        const h = Math.max(faceH, JELLY.slice * 2);
        const s = JELLY.slice;

        const base = scene.add.nineslice(0, -faceH / 2 + th, keys.base, undefined, w, h, s, s, s, s).setOrigin(0.5, 0);
        this.face = scene.add.nineslice(0, -faceH / 2, keys.face, undefined, w, h, s, s, s, s).setOrigin(0.5, 0);

        if (h !== faceH)
        {
            base.setScale(1, faceH / h);
            this.face.setScale(1, faceH / h);
        }

        this.faceHeight = faceH;
        this.thickness = th;
        this.pillWidth = w;
        this.add([ base, this.face, this.label ]);
        this.setSize(w, faceH + th);

        if (options.name)
        {
            this.setName(options.name);
        }

        scene.add.existing(this);
    }

    setLabel (text: string): this
    {
        this.label.setText(text);

        return this;
    }

    /** Просадка лица: 0 — отпущено, 1 — до конца (на толщину · pressDepth). */
    press (amount: number): this
    {
        const dy = this.thickness * JELLY_BUTTON.pressDepth * amount;
        this.face.setY(-this.faceHeight / 2 + dy);
        this.label.setY(1 + dy);

        return this;
    }
}

/** Плашка-желе без нажатия (теги, подписи). */
export function makeJellyPill (scene: Phaser.Scene, x: number, y: number, text: string, options: JellyOptions = {}): JellyPill
{
    return new JellyPill(scene, x, y, text, options);
}

/**
 * Кнопка-желе: при нажатии лицо проседает на толщину, срабатывает на отпускание над кнопкой
 * (так работают и тач, и мышь). Без твинов — работает и на паузе (когда твины сцены стоят).
 */
export function makeJellyButton (
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    options: JellyOptions = {}
): JellyPill
{
    const button = new JellyPill(scene, x, y, label, options);
    let down = false;

    // Зона нажатия — вся кнопка с толщиной (центр контейнера — центр лица, поэтому сдвиг на половину толщины).
    button.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, button.thickness / 2, button.pillWidth, button.faceHeight + button.thickness),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true
    });
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
    {
        down = true;
        button.press(1);
        uiPressFeedback();
    });
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
    {
        down = false;
        button.press(0);
    });
    button.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
    {
        button.press(0);

        if (down)
        {
            down = false;
            onClick();
        }
    });

    return button;
}

// ---------- буквы-игрушки ----------

export interface ToyTextOptions
{
    /** Кегль букв. */
    readonly size: number;
    /** Цвета букв по кругу (по умолчанию — палитра фишек). */
    readonly colors?: readonly TileShades[];
    /** Наклон букв «вразнобой», радианы. */
    readonly tilt?: number;
}

/** Кремовые буквы (как огромная цифра угрозы): для заголовков на цветных панелях. */
export const TOY_CREAM: readonly TileShades[] = [ { base: STYLE_COLORS.cream, dark: STYLE_COLORS.creamDark, light: 0xffffff } ];

const cssColor = (c: number): string => '#' + c.toString(16).padStart(6, '0');

/**
 * Заголовок из «букв-игрушек»: каждая буква своего цвета, с толщиной снизу, тёмным контуром и светлым верхом,
 * чуть наклонена. Рисуется один раз в CanvasTexture (кэш по тексту и стилю), дальше — обычная картинка.
 */
export function makeToyText (scene: Phaser.Scene, x: number, y: number, text: string, options: ToyTextOptions): Phaser.GameObjects.Image
{
    const colors = options.colors ?? TILE_PALETTE;
    const key = `toy-text:${text}:${options.size}:${options.tilt ?? 0.05}:${colors.map((c) => c.base).join('-')}`;

    if (!scene.textures.exists(key))
    {
        drawToyText(scene, key, text, options.size, colors, options.tilt ?? 0.05);
    }

    return scene.add.image(x, y, key);
}

function drawToyText (scene: Phaser.Scene, key: string, text: string, size: number, colors: readonly TileShades[], tilt: number): void
{
    const font = `900 ${size}px ${FONT_HEAVY}`;
    const measure = document.createElement('canvas').getContext('2d');

    if (!measure)
    {
        return;
    }

    measure.font = font;
    const letters = [ ...text ];
    const widths = letters.map((ch) => measure.measureText(ch).width);
    const spacing = size * 0.03;
    const th = Math.round(size * 0.1);
    const outline = Math.max(4, Math.round(size * 0.085));
    const pad = Math.ceil(outline + size * 0.12);
    const total = widths.reduce((a, b) => a + b, 0) + spacing * (letters.length - 1);
    const w = Math.ceil(total + pad * 2);
    const h = Math.ceil(size * 1.2 + th + pad * 2);
    const cy = pad + size * 0.62;

    // Картинка запекается в разрешении экрана телефона (renderScale.ts), рисуем в обычных координатах.
    addHiResCanvas(scene, key, w, h, (ctx) =>
    {
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineJoin = 'round';

        // Позиции и цвета букв (пробелы пропускаем, цвет идёт по кругу только по буквам).
        const placed: { ch: string; x: number; angle: number; c: TileShades }[] = [];
        let cursor = pad;
        let k = 0;

        letters.forEach((ch, i) =>
        {
            if (ch.trim())
            {
                placed.push({ ch, x: cursor + widths[i] / 2, angle: (k % 2 ? 1 : -1) * tilt * (k % 3 === 2 ? 0.5 : 1), c: colors[k % colors.length] });
                k++;
            }

            cursor += widths[i] + spacing;
        });

        const each = (fn: (p: (typeof placed)[number]) => void) =>
        {
            for (const p of placed)
            {
                ctx.save();
                ctx.translate(p.x, cy);
                ctx.rotate(p.angle);
                fn(p);
                ctx.restore();
            }
        };

        // Проходы по всем буквам по очереди — контур соседней буквы не ложится на лицо.
        const ink = cssColor(STYLE_COLORS.ink);
        ctx.strokeStyle = ink;
        ctx.fillStyle = ink;
        ctx.lineWidth = outline * 2;
        each((p) =>
        {
            ctx.strokeText(p.ch, 0, th);
            ctx.fillText(p.ch, 0, th);
            ctx.strokeText(p.ch, 0, 0);
        });
        // Толщина: тёмная копия буквы, сдвинутая вниз ступеньками.
        each((p) =>
        {
            ctx.fillStyle = cssColor(p.c.dark);

            for (let d = th; d > 0; d -= 1.5)
            {
                ctx.fillText(p.ch, 0, d);
            }
        });
        // Лицо: светлый верх → основной цвет.
        each((p) =>
        {
            const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.3);
            g.addColorStop(0, cssColor(p.c.light));
            g.addColorStop(0.55, cssColor(p.c.base));
            g.addColorStop(1, cssColor(p.c.base));
            ctx.fillStyle = g;
            ctx.fillText(p.ch, 0, 0);
        });

    });
}

// ---------- фон мира и панели-коробки ----------

/** Фон мира: заливка с широкими диагональными полосами (как вокруг лотка уровня) на всю видимую область. */
export function drawWorldBackground (scene: Phaser.Scene, theme: Pick<BoardTheme, 'bg' | 'bgStripe'>, vis: Phaser.Geom.Rectangle, depth = -10): Phaser.GameObjects.Graphics
{
    const g = scene.add.graphics().setDepth(depth);
    const l = vis.left - 40;
    const r = vis.right + 40;
    const t = vis.top - 40;
    const b = vis.bottom + 40;
    const stripe = 46;
    const span = b - t;

    g.fillStyle(theme.bg, 1);
    g.fillRect(l, t, r - l, span);
    g.fillStyle(theme.bgStripe, 1);

    for (let sx = l - span; sx < r; sx += stripe * 2)
    {
        g.fillPoints([
            new Phaser.Math.Vector2(sx, b),
            new Phaser.Math.Vector2(sx + stripe, b),
            new Phaser.Math.Vector2(sx + stripe + span, t),
            new Phaser.Math.Vector2(sx + span, t)
        ], true);
    }

    return g;
}

/** Внутренняя часть панели-коробки в координатах сцены. */
export interface ToyPanel
{
    readonly container: Phaser.GameObjects.Container;
    readonly innerLeft: number;
    readonly innerRight: number;
    readonly innerTop: number;
    readonly innerBottom: number;
}

/**
 * Панель-коробка как комната уровня: обои в полоску цвета мира, тень под верхом, толстая рамка
 * с толщиной (та же текстура NineSlice, что у комнаты) и мягкая тень под коробкой.
 * (x, y) — центр лицевой части; рамка ещё на ROOM_FRAME.thickness ниже.
 */
export function makeToyPanel (scene: Phaser.Scene, x: number, y: number, width: number, height: number, theme: RoomTheme): ToyPanel
{
    const fw = ROOM.frameWidth;
    const left = -width / 2;
    const top = -height / 2;
    const th = ROOM_FRAME.thickness;

    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.18);
    g.fillRoundedRect(left + 6, top + th + 10, width - 12, height, 44);

    // Обои: чуть заходят под рамку, полосы — как в комнате.
    const wl = left + fw - 4;
    const wt = top + fw - 4;
    const ww = width - fw * 2 + 8;
    const wh = height - fw * 2 + 8;
    g.fillStyle(theme.wall, 1);
    g.fillRoundedRect(wl, wt, ww, wh, 24);
    g.fillStyle(theme.wallStripe, 1);

    for (let sx = left + fw + 18; sx < left + width - fw - 4; sx += 70)
    {
        g.fillRect(sx, wt + 6, Math.min(31, left + width - fw - sx), wh - 12);
    }

    const shade = scene.add.image(left + fw, top + fw, TEX.wallTopShade)
        .setOrigin(0)
        .setDisplaySize(width - fw * 2, Math.min(theme.topShade.height, height * 0.4))
        .setTint(theme.topShade.color)
        .setAlpha(theme.topShade.alpha);

    const s = ROOM_FRAME.slice;
    const frame = scene.add.nineslice(left, top, roomFrameTextureKey(theme.id), undefined,
        width, height + th, s, s, s, ROOM_FRAME.sliceBottom).setOrigin(0);

    const container = scene.add.container(x, y, [ g, shade, frame ]);

    return {
        container,
        innerLeft: x + left + fw,
        innerRight: x - left - fw,
        innerTop: y + top + fw,
        innerBottom: y - top - fw
    };
}


// ---------- звук и вибрация нажатий, выключатели настроек ----------

/** Отклик нажатия кнопки интерфейса: мягкий «чпок» и лёгкий тик вибрации. */
export function uiPressFeedback (): void
{
    audio.sfx.click();
    haptics.tick();
}

/** Значок каждой настройки. */
const SETTING_ICONS: Readonly<Record<SettingKey, string>> = {
    sfx: TEX.uiSound,
    music: TEX.uiMusic,
    vibration: TEX.uiVibrate,
    effects: TEX.uiEffects
};

export interface SettingToggleOptions
{
    /** Сторона квадратной кнопки (лицо). */
    readonly size?: number;
    /** Шаг между кнопками. */
    readonly gap?: number;
    /** Кнопки столбиком (по умолчанию — в ряд). */
    readonly vertical?: boolean;
    /** Короткая подпись под каждой кнопкой — этим цветом. */
    readonly captions?: string;
    /** Вид желе во включённом и выключенном состоянии (по умолчанию мята / крем; в меню — крем / приглушённый). */
    readonly onKind?: JellyKind;
    readonly offKind?: JellyKind;
}

/** Переключить настройку: сначала меняем — включённый звук/вибрация сразу отзываются на это же нажатие. */
export function flipSetting (key: SettingKey): void
{
    void settings.toggle(key);
    analytics.track('setting_changed', { setting: key, on: settings.values[key] });
    uiPressFeedback();
}

/**
 * Выключатель настройки — квадратное желе со значком: включено — мята, выключено — крем, значок бледный
 * и перечёркнут. Срабатывает на отпускание над кнопкой, без твинов (работает и на паузе). Меняет настройку сразу.
 */
export function makeSettingToggle (
    scene: Phaser.Scene, x: number, y: number, key: SettingKey, size = 84, onKind: JellyKind = 'mint', offKind: JellyKind = 'cream'
): Phaser.GameObjects.Container
{
    const opts = { width: size, faceHeight: size, fontSize: 20 };
    const on = new JellyPill(scene, 0, 0, '', { ...opts, kind: onKind });
    const off = new JellyPill(scene, 0, 0, '', { ...opts, kind: offKind });
    const iconScale = (size * 0.62) / 56;
    const icon = scene.add.image(0, 0, SETTING_ICONS[key]).setScale(iconScale);
    const slash = scene.add.image(0, 0, TEX.uiSlash).setScale(iconScale);
    const box = scene.add.container(x, y, [ on, off, icon, slash ]).setName(`toggle-${key}`);
    const th = on.thickness;

    const refresh = () =>
    {
        const value = settings.values[key];
        on.setVisible(value);
        off.setVisible(!value);
        icon.setAlpha(value ? 1 : 0.45);
        slash.setVisible(!value);
    };
    const press = (amount: number) =>
    {
        on.press(amount);
        off.press(amount);
        const dy = th * JELLY_BUTTON.pressDepth * amount;
        icon.setY(dy);
        slash.setY(dy);
    };

    refresh();
    box.setSize(size, size + th);
    box.setInteractive({
        hitArea: new Phaser.Geom.Rectangle(0, th / 2, size, size + th),
        hitAreaCallback: Phaser.Geom.Rectangle.Contains,
        useHandCursor: true
    });

    let down = false;
    box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () =>
    {
        down = true;
        press(1);
    });
    box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () =>
    {
        down = false;
        press(0);
    });
    box.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () =>
    {
        press(0);

        if (!down)
        {
            return;
        }

        down = false;
        flipSetting(key);

        // Включили «тряску и вспышки» — экран легонько вздрагивает: видно, за что отвечает кнопка.
        if (key === 'effects' && settings.values.effects)
        {
            sceneShaker(scene).add(EFFECTS_PREVIEW_SHAKE.duration, EFFECTS_PREVIEW_SHAKE.x, EFFECTS_PREVIEW_SHAKE.y);
        }
    });

    // Настройку могли поменять в другом месте — значок следует за ней.
    const unsubscribe = settings.onChange(refresh);
    box.once(Phaser.GameObjects.Events.DESTROY, unsubscribe);

    return box;
}

/** Выключатели, которые на этом устройстве что-то делают (вибрации нет на iPad и в Safari). */
export function settingKeys (): SettingKey[]
{
    const keys: SettingKey[] = [ 'sfx', 'music', 'vibration', 'effects' ];

    return keys.filter((k) => k !== 'vibration' || hapticsAvailable);
}

/** Ряд (или столбик) из выключателей: звуки, музыка, вибрация, тряска и вспышки. Центр — в (x, y). */
export function makeSettingsToggles (scene: Phaser.Scene, x: number, y: number, options: SettingToggleOptions = {}): Phaser.GameObjects.Container
{
    const size = options.size ?? 84;
    const gap = options.gap ?? size + 24;
    const keys = settingKeys();
    const items = keys.flatMap((k, i): Phaser.GameObjects.GameObject[] =>
    {
        // Ряд по центру x: (i − середина) · шаг.
        const d = (i - (keys.length - 1) / 2) * gap;

        const toggle = makeSettingToggle(scene, options.vertical ? 0 : d, options.vertical ? d : 0, k, size, options.onKind, options.offKind);

        return options.captions
            ? [ toggle, makeHeavyText(scene, d, size / 2 + 32, STRINGS.about.togglesShort[k], 22, options.captions) ]
            : [ toggle ];
    });

    return scene.add.container(x, y, items).setName('settings-toggles');
}

/**
 * Желейная плашка HUD (NineSlice): лицевая грань высотой faceH с верхним краем в y, толщина — ниже.
 * scale < 1 — для маленьких тегов (скругление уменьшается вместе с плашкой).
 */
export function hudPill (scene: Phaser.Scene, key: string, x: number, y: number, width: number, faceH: number, depth: number, scale = 1): Phaser.GameObjects.NineSlice
{
    return scene.add.nineslice(
        x, y, key, undefined,
        width / scale, (faceH + HUD_PILL.thickness * scale) / scale,
        HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.slice, HUD_PILL.sliceBottom
    ).setOrigin(0).setScale(scale).setDepth(depth);
}
