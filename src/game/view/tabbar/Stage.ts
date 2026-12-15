import Phaser from 'phaser';
import { TEX } from '../../assets/textureKeys';
import { audio, haptics } from '../../services';
import { createHiResCanvasTexture } from '../renderScale';
import { TOUR_BLOCK } from '../tour/TourView';
import { makeToyText, uiPressFeedback } from '../ui';

/** Единиц макета по ширине экрана и пикселей игры в одной единице. */
export const MOCK_W = 390;
export const MOCK_K = 720 / MOCK_W;
/** Содержимое вкладки начинается с этой строки макета (выше — кошелёк). */
const MOCK_TOP = 70;
/** Мельче этого содержимое не ужимается — вместо этого прокручивается. */
const MIN_FIT = 0.92;
/** Активный кубик нижнего меню торчит над полкой — столько места под ним не занимаем. */
const TAB_POP = 62;
const TAP_SLOP = 14;
const DEPTH = 20;

export interface TabScreenArea
{
    readonly vis: Phaser.Geom.Rectangle;
    /** Верх свободной области (под верхней строкой HUD). */
    readonly top: number;
    /** Низ свободной области (верх нижнего меню). */
    readonly bottom: number;
    readonly centerX: number;
    /** Середина верхней строки (кошелёк). */
    readonly barY: number;
}

/** Что экраны вкладок просят у меню. */
export interface TabHost
{
    /** Подсказка внизу экрана. */
    toast (message: string): void;
    /** Кошелёк или покупки изменились: обновить плашку звёзд. */
    refresh (): void;
}

let seq = 0;

/** Картинка, нарисованная Canvas 2D в единицах макета; её можно перерисовать и нажать. (x, y) — левый верхний угол. */
export class Art extends Phaser.GameObjects.Container
{
    private readonly tex: Phaser.Textures.CanvasTexture | null;
    private readonly key = `tab-art-${++seq}`;
    /** Поле вокруг рисунка под тени и вылеты. */
    private static readonly PAD = 6;

    constructor (scene: Phaser.Scene, x: number, y: number, w: number, h: number, private draw: (c: CanvasRenderingContext2D) => void)
    {
        super(scene, x + w / 2, y + h / 2);
        const tw = w + Art.PAD * 2;
        const th = h + Art.PAD * 2;
        this.tex = createHiResCanvasTexture(scene, this.key, Math.ceil(tw * MOCK_K), Math.ceil(th * MOCK_K));
        this.redraw();
        this.add(scene.add.image(0, 0, this.key).setDisplaySize(tw, th));
        this.setSize(w, h);
    }

    redraw (draw = this.draw): void
    {
        this.draw = draw;
        const t = this.tex;

        if (!t)
        {
            return;
        }

        const c = t.context;
        c.clearRect(0, 0, t.width, t.height);
        c.save();
        c.scale(MOCK_K, MOCK_K);
        c.translate(Art.PAD, Art.PAD);
        draw(c);
        c.restore();
        t.refresh();
    }

    /** «Пружинка» — вещь купили, надели или выбрали. */
    pop (): void
    {
        this.scene.tweens.killTweensOf(this);
        this.setScale(0.9, 1.08);
        this.scene.tweens.add({ targets: this, scaleX: 1, scaleY: 1, duration: 320, ease: 'Back.easeOut' });
    }

    override destroy (fromScene?: boolean): void
    {
        // Phaser вызывает destroy и повторно — текстуру убираем один раз.
        const textures = this.scene?.textures;
        this.scene?.tweens?.killTweensOf(this);
        super.destroy(fromScene);

        if (textures?.exists(this.key))
        {
            textures.remove(this.key);
        }
    }
}

export interface Colors { readonly bg: number; readonly low: number }

/**
 * Основа экрана вкладки: фон с лучами поверх карты и «лист» в единицах макета (390 в ширину, как в tabs-final.html).
 * Если экран низкий, лист немного ужимается, а если и этого мало — прокручивается пальцем.
 */
export abstract class TabScreen
{
    readonly container: Phaser.GameObjects.Container;
    protected readonly sheet: Phaser.GameObjects.Container;
    /** Видимые края экрана в единицах листа. */
    protected readonly left: number;
    protected readonly right: number;
    protected readonly sheetTop: number;
    protected readonly sheetBottom: number;
    /** Насколько карточке внизу нужно подняться, чтобы встать над нижним меню (единицы листа; 0 — всё влезло). */
    protected readonly rise: number;
    /** Поверх листа: не прокручивается, низ всегда над нижним меню. */
    protected readonly pinned: Phaser.GameObjects.Container;
    private readonly rays: Phaser.GameObjects.Image;
    private readonly baseY: number;
    private readonly overflow: number;
    private drag: { readonly id: number; readonly y: number; readonly from: number; moved: boolean } | null = null;
    private readonly unbind: () => void;

    /**
     * bottom — последняя занятая строка макета; spareTop — сколько пустых строк сверху можно отдать на низком экране;
     * scroll = false — экран сам поднимает низ на rise вместо прокрутки.
     */
    constructor (protected readonly scene: Phaser.Scene, area: TabScreenArea, protected readonly host: TabHost, id: string, colors: Colors, bottom: number, { spareTop = 0, scroll = true } = {})
    {
        const { vis } = area;
        const avail = area.bottom - TAB_POP - area.top;
        const need = (bottom - MOCK_TOP) * MOCK_K;
        const fit = Math.max(MIN_FIT, Math.min(1, avail / need));
        const k = MOCK_K * fit;
        const spare = Math.max(0, avail - need * fit);
        const over = Math.max(0, need * fit - avail);
        const lift = Math.min(over, spareTop * k);
        this.rise = (over - lift) / k;
        this.overflow = scroll ? over - lift : 0;
        this.baseY = area.top + Math.min(spare / 2, 50) - MOCK_TOP * k - lift;
        const x0 = area.centerX - (MOCK_W / 2) * k;
        this.left = (vis.left - x0) / k;
        this.right = (vis.right - x0) / k;
        this.sheetTop = (vis.top - this.baseY) / k;
        this.sheetBottom = (vis.bottom - this.baseY) / k;

        const bg = scene.add.rectangle(vis.centerX, vis.centerY, vis.width + 4, vis.height + 4, colors.bg).setInteractive();
        const low = scene.add.rectangle(vis.centerX, vis.bottom, vis.width + 4, vis.height * 0.4, colors.low).setOrigin(0.5, 1);
        this.rays = scene.add.image(area.centerX, vis.centerY, TEX.tabRays).setDisplaySize(2300, 2300).setAlpha(0.36);
        this.sheet = scene.add.container(x0, this.baseY).setScale(k);
        this.pinned = scene.add.container(x0, this.baseY - this.overflow).setScale(k);
        this.container = scene.add.container(0, 0, [ bg, low, this.rays, this.sheet, this.pinned ]).setDepth(DEPTH).setName(`screen-${id}`);

        const { input } = scene;
        const E = Phaser.Input.Events;
        const down = (p: Phaser.Input.Pointer, over: readonly Phaser.GameObjects.GameObject[]): void =>
        {
            // Идёт обучение, палец мимо подсвеченного места: экран не прокручивается.
            if (over.some((o) => o.name === TOUR_BLOCK))
            {
                this.drag = null;

                return;
            }

            this.drag = { id: p.id, y: p.y, from: this.sheet.y, moved: false };
        };
        const move = (p: Phaser.Input.Pointer): void =>
        {
            const d = this.drag;

            if (!d || d.id !== p.id || !p.isDown)
            {
                return;
            }

            const dy = (p.y - d.y) / scene.cameras.main.zoom;
            d.moved ||= Math.abs(dy) > TAP_SLOP;

            if (d.moved && this.overflow > 0)
            {
                this.sheet.y = Phaser.Math.Clamp(d.from + dy, this.baseY - this.overflow, this.baseY);
            }
        };
        input.on(E.POINTER_DOWN, down);
        input.on(E.POINTER_MOVE, move);
        this.unbind = () =>
        {
            input.off(E.POINTER_DOWN, down);
            input.off(E.POINTER_MOVE, move);
        };
    }

    update (delta: number): void
    {
        this.rays.rotation += delta * 0.00006;
    }

    destroy (): void
    {
        this.unbind();
        this.container.destroy();
    }

    /** Картинка листа по имени. */
    find (name: string): Phaser.GameObjects.GameObject | null
    {
        return this.sheet.getByName(name);
    }

    protected title (text: string, y: number): void
    {
        this.sheet.add(makeToyText(this.scene, MOCK_W / 2, y, text, { size: 68 }).setScale(1 / MOCK_K));
    }

    /** Картинка на листе; с onTap — кнопка (имя нужно автопроверке). */
    protected art (x: number, y: number, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, onTap?: () => void, name?: string): Art
    {
        const a = new Art(this.scene, x, y, w, h, draw);
        this.sheet.add(a);

        if (onTap)
        {
            this.tappable(a, onTap);
        }

        return name ? a.setName(name) : a;
    }

    private tappable (a: Art, onTap: () => void): void
    {
        const E = Phaser.Input.Events;
        let down = false;
        const release = (): void =>
        {
            down = false;
            a.setScale(1);
        };
        a.setInteractive({ useHandCursor: true });
        a.on(E.GAMEOBJECT_POINTER_DOWN, () =>
        {
            down = true;
            a.setScale(0.96);
        });
        a.on(E.GAMEOBJECT_POINTER_OUT, release);
        a.on(E.GAMEOBJECT_POINTER_UP, () =>
        {
            const tap = down && this.drag?.moved !== true;
            release();

            if (tap)
            {
                uiPressFeedback();
                onTap();
            }
        });
    }

    /** Не хватило звёзд: звук, дрожь и сколько ещё нужно. */
    protected refuse (message: string): void
    {
        audio.sfx.invalid();
        haptics.invalid();
        this.host.toast(message);
    }

    protected bought (message: string): void
    {
        audio.sfx.gem();
        haptics.superReady();
        this.host.refresh();
        this.host.toast(message);
    }
}
