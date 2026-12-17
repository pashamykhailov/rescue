import Phaser from 'phaser';
import { RENDER, SAFE_AREA } from '../../config/gameConfig';
import { computeRenderScale, FrameGovernor } from './renderScaleMath';

/*
 * Чёткость на телефонах. Вся игра по-прежнему считает в координатах 720×1280,
 * но холст делается в «множитель» раз крупнее (примерно настоящие пиксели экрана),
 * а камера каждой сцены приближается на тот же множитель — так текст, линии и края
 * рисуются в полном разрешении, а не растягиваются браузером.
 *
 * Три множителя:
 * - zoom — во сколько раз крупнее холст сейчас (может снизиться, если телефон не тянет);
 * - textureScale — в каком разрешении запекаются картинки Canvas 2D (выбирается один раз при запуске);
 * - текст рисуется с resolution = textureScale.
 * Запечённая картинка «притворяется» обычного размера (logical), поэтому код раскладки не меняется.
 */

/** Самая большая сторона текстуры, которую точно берут все телефоны. */
const MAX_TEXTURE_SIDE = 4096;

let zoom = 1;
let textureScale = 1;
const APPLE_TOUCH = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const governor = new FrameGovernor(RENDER.sampleFrames, RENDER.slowFrameMs, RENDER.settleMs, APPLE_TOUCH);

/** Выбирает множитель по экрану. Вызывать до создания игры. Возвращает размер холста игры. */
export function initRenderScale (): { width: number; height: number }
{
    const scale = typeof window === 'undefined'
        ? 1
        : computeRenderScale(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1, SAFE_AREA, RENDER);
    zoom = scale;
    textureScale = scale;

    return { width: Math.round(SAFE_AREA.width * zoom), height: Math.round(SAFE_AREA.height * zoom) };
}

/** Текущий множитель холста (приближение камер). */
export function renderZoom (): number
{
    return zoom;
}

/** Множитель запекания текстур и текста. */
export function textureResolution (): number
{
    return textureScale;
}

/**
 * Вызывать, когда рендерер уже создан (Boot): у запасного Canvas-рендерера нет поддержки
 * «притворного» размера текстур, там картинки запекаются как раньше, в 1×.
 */
export function syncRendererCaps (game: Phaser.Game): void
{
    if (game.renderer.type !== Phaser.WEBGL)
    {
        textureScale = 1;
    }
}

/** Ставит камере приближение под множитель: координаты сцены остаются 0..720. */
export function applyRenderZoom (cam: Phaser.Cameras.Scene2D.Camera): void
{
    cam.setOrigin(0, 0).setZoom(zoom);
}

/** Не мерить скорость кадров какое-то время (старт сцены, запекание текстур). */
export function settleRenderGovernor (): void
{
    governor.settle(performance.now());
}

/**
 * Автоснижение качества: если телефон стабильно не успевает (медианный кадр дольше ~21 мс),
 * множитель холста снижается шагом RENDER.downStep, но не ниже 1. Текстуры не перезапекаются —
 * они просто рисуются чуть уменьшенными, это не мылит. Снижение действует до перезапуска игры.
 */
export function installRenderGovernor (game: Phaser.Game): void
{
    governor.settle(performance.now());
    let last = performance.now();

    game.events.on(Phaser.Core.Events.STEP, () =>
    {
        // Свой замер, а не delta Phaser: та сглажена, и по ней не отличить ровные 30 кадров от рваных.
        const time = performance.now();
        const delta = time - last;
        last = time;

        if (zoom <= 1 || document.hidden)
        {
            return;
        }

        if (governor.push(time, delta))
        {
            setRenderZoom(game, Math.max(1, zoom - RENDER.downStep));
        }
    });
}

/** Меняет множитель холста на лету (камеры сцен подстраиваются через событие RESIZE). */
export function setRenderZoom (game: Phaser.Game, value: number): void
{
    zoom = value;
    // Режим EXPAND считает холст от размеров из настроек игры (game.config), а не от setGameSize —
    // меняем их и просим пересчитать: холст уменьшится, сцены получат RESIZE и поправят камеры.
    const cfg = game.config as unknown as { width: number; height: number };
    cfg.width = Math.round(SAFE_AREA.width * zoom);
    cfg.height = Math.round(SAFE_AREA.height * zoom);
    game.scale.refresh();
    governor.settle(performance.now());
}

/**
 * Делает текстуру «логического» размера w×h, хотя её холст крупнее: WebGL берёт все пиксели холста,
 * а спрайты, обрезка и раскладка видят обычный размер.
 */
function makeLogical (tex: Phaser.Textures.Texture, w: number, h: number): void
{
    const src = tex.source[0];

    if (src.width === w && src.height === h)
    {
        return;
    }

    src.width = w;
    src.height = h;
    tex.get('__BASE').setSize(w, h);

    if (tex instanceof Phaser.Textures.CanvasTexture)
    {
        // В типах Phaser width/height «только для чтения», но это обычные поля (их меняет и setSize).
        const writable = tex as unknown as { width: number; height: number };
        writable.width = w;
        writable.height = h;
    }
}

/**
 * Холст под текстуру w×h в повышенном разрешении; контекст уже масштабирован — рисовать в обычных координатах.
 * maxSide — предел стороны холста в пикселях (видеокарты телефонов не берут текстуры больше 4096).
 */
function hiResCanvas (w: number, h: number, maxSide = MAX_TEXTURE_SIDE): { el: HTMLCanvasElement; ctx: CanvasRenderingContext2D | null }
{
    const scale = Math.max(1, Math.min(textureScale, maxSide / Math.max(w, h)));
    const el = document.createElement('canvas');
    el.width = Math.max(1, Math.round(w * scale));
    el.height = Math.max(1, Math.round(h * scale));
    const ctx = el.getContext('2d');
    ctx?.setTransform(el.width / w, 0, 0, el.height / h, 0, 0);

    return { el, ctx };
}

/** Рисует картинку Canvas 2D размером w×h (в повышенном разрешении) и добавляет её как текстуру key. */
export function addHiResCanvas (scene: Phaser.Scene, key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Phaser.Textures.CanvasTexture | null
{
    const { el, ctx } = hiResCanvas(w, h);

    if (!ctx)
    {
        return null;
    }

    ctx.save();
    draw(ctx);
    ctx.restore();
    const tex = scene.textures.addCanvas(key, el);

    if (tex)
    {
        makeLogical(tex, w, h);
    }

    return tex;
}

/**
 * Перерисовываемая текстура w×h в повышенном разрешении (как textures.createCanvas):
 * у неё width/height логические, а context уже масштабирован. После рисования — refresh().
 */
export function createHiResCanvasTexture (scene: Phaser.Scene, key: string, w: number, h: number): Phaser.Textures.CanvasTexture | null
{
    const { el, ctx } = hiResCanvas(w, h);

    if (!ctx)
    {
        return null;
    }

    const tex = scene.textures.addCanvas(key, el);

    if (tex)
    {
        makeLogical(tex, w, h);
    }

    return tex;
}

/**
 * Текст Phaser рисуется в свою картинку; при приближённой камере её нужно рисовать крупнее,
 * иначе буквы снова мыльные. Подменяем фабрику scene.add.text один раз — во всех сценах
 * текст сразу создаётся с resolution = textureScale.
 */
export function installHiResText (): void
{
    const proto = Phaser.GameObjects.GameObjectFactory.prototype as unknown as {
        text: (...args: unknown[]) => Phaser.GameObjects.Text;
        __hiResText?: boolean;
    };

    if (proto.__hiResText)
    {
        return;
    }

    const original = proto.text;
    proto.text = function (this: unknown, ...args: unknown[])
    {
        const text = original.apply(this, args);

        if (textureScale > 1)
        {
            text.setResolution(textureScale);
        }

        return text;
    };
    proto.__hiResText = true;
}
