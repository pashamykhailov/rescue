import Phaser from 'phaser';
import { STYLE_COLORS } from '../../../config/gameConfig';
import { STRINGS } from '../../../config/strings';
import { TOUR_PAW_TEX } from '../../assets/tourArt';
import { TEX } from '../../assets/textureKeys';
import { audio } from '../../services';
import { renderZoom } from '../renderScale';
import { safeInsets, visibleRect } from '../safeArea';
import { FONT_FAMILY, FONT_HEAVY, JellyPill, makeJellyButton } from '../ui';

type Rect = Phaser.Geom.Rectangle;
const overlap = (a: Rect, b: Rect): boolean => Phaser.Geom.Intersects.RectangleToRectangle(a, b);

/** Имя зоны, которая не пускает касания мимо подсвеченного места (экраны вкладок по нему не прокручиваются). */
export const TOUR_BLOCK = 'tour-block';

const T = {
    dimAlpha: 0.74,
    /** Картинка затемнения маленькая и растягивается на экран. */
    dimW: 240,
    dimH: 520,
    holePad: 13,
    radius: 36,
    bubbleW: 420,
    bubbleWideW: 500,
    portraitH: 270,
    gap: 26,
    /** Место для лапки между целью и облачком. */
    pawRoom: 150,
    /** Цель не двигается столько мс — можно показывать облачко. */
    settleMs: 120,
    /** Цель не нашлась — не держим игрока в темноте, мс. */
    lostMs: 2500,
    tapSlop: 14
} as const;

export interface TourStep
{
    /** Имя объекта сцены или готовый прямоугольник (координаты сцены). */
    readonly target: string | (() => Rect | null);
    /** Подправить рамку: размер и сдвиг центра по вертикали. */
    readonly size?: { readonly w: number; readonly h: number; readonly dy?: number };
    /**
     * tap — нажать на цель; swipe — сдвинуть (дальше ведёт уровень); look — прочитать и «Понятно»;
     * try — и нажать можно, и «Понятно»; point — только лапка, без затемнения и слов.
     */
    readonly act: 'tap' | 'swipe' | 'look' | 'try' | 'point';
    readonly swipe?: { readonly from: Phaser.Math.Vector2; readonly to: Phaser.Math.Vector2 };
    readonly text?: { readonly title: string; readonly body: string };
}

export interface TourOptions
{
    readonly steps: readonly TourStep[];
    /** С какого шага начать (на вкладку уже зашли — первый шаг не нужен). */
    readonly index?: number;
    readonly depth: number;
    /** Мишка уже есть на экране: подсветить его, облачко — от него. Иначе рядом с облачком встаёт portrait. */
    readonly speaker?: () => Rect | null;
    readonly portrait: string;
    /** Надпись на кнопке последнего шага (обычно «Понятно»). */
    readonly lastLabel?: string;
    readonly onStep?: (index: number) => void;
    /** Дошли до конца или нажали «Пропустить». */
    readonly onEnd: (how: 'done' | 'skip', step: number) => void;
}

let seq = 0;

/**
 * Обучение «за ручку» (макет design-demos/onboarding.html, вариант Б с лапкой из А): экран темнеет, нужное место
 * светится и принимает касания, Лапкинс говорит, что это и зачем, лапка показывает, куда нажать.
 * Цель ищется каждый кадр — подсветка едет за ней. Всё движется из update, поэтому на паузе стоит.
 */
export class TourView
{
    private readonly root: Phaser.GameObjects.Container;
    private readonly dim: Phaser.GameObjects.Image;
    private readonly dimTex: Phaser.Textures.CanvasTexture | null;
    private readonly dimKey = `tour-dim-${++seq}`;
    private readonly blocker: Phaser.GameObjects.Zone;
    private readonly ring: Phaser.GameObjects.Graphics;
    private readonly paw: Phaser.GameObjects.Image;
    private talk: Phaser.GameObjects.Container | null = null;
    private index: number;
    private hole: Rect | null = null;
    private want: Rect | null = null;
    private lit: Rect | null = null;
    private drawn = '';
    private clock = 0;
    private still = 0;
    private lost = 0;
    private nudge = 0;
    private pressed = false;
    private over = false;

    constructor (private readonly scene: Phaser.Scene, private readonly opts: TourOptions)
    {
        this.index = opts.index ?? 0;
        const vis = visibleRect(scene);
        this.dimTex = scene.textures.createCanvas(this.dimKey, T.dimW, T.dimH);
        this.dim = scene.add.image(vis.x, vis.y, this.dimKey).setOrigin(0).setAlpha(0);
        this.blocker = scene.add.zone(vis.x, vis.y, vis.width, vis.height).setOrigin(0).setName(TOUR_BLOCK);
        this.blocker.setInteractive(new Phaser.Geom.Rectangle(0, 0, 1, 1), (_: unknown, x: number, y: number) => this.blocks(x + this.blocker.x, y + this.blocker.y));
        this.blocker.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => { this.nudge = 1; });
        this.ring = scene.add.graphics();
        this.paw = scene.add.image(0, 0, TEX.tourPaw).setVisible(false)
            .setOrigin(TOUR_PAW_TEX.tipX / TOUR_PAW_TEX.width, TOUR_PAW_TEX.tipY / TOUR_PAW_TEX.height);
        this.root = scene.add.container(0, 0, [ this.dim, this.blocker, this.ring, this.paw ]).setDepth(opts.depth).setName('tour');
        scene.input.on(Phaser.Input.Events.GAMEOBJECT_DOWN, this.onDown, this);
        scene.input.on(Phaser.Input.Events.GAMEOBJECT_UP, this.onUp, this);
        scene.events.once(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
        this.opts.onStep?.(this.index);
    }

    get step (): number
    {
        return this.index;
    }

    /** Следующий шаг (или конец). */
    next (): void
    {
        if (this.over)
        {
            return;
        }

        this.index++;

        if (this.index >= this.opts.steps.length)
        {
            this.end('done');

            return;
        }

        this.clearTalk();
        this.root.setVisible(true);
        this.still = 0;
        this.lost = 0;
        this.want = null;
        this.pressed = false;
        this.opts.onStep?.(this.index);
    }

    /** Убрать с экрана до следующего шага (идёт анимация хода). */
    hide (): void
    {
        this.root.setVisible(false);
    }

    private end (how: 'done' | 'skip'): void
    {
        if (!this.over)
        {
            const step = Math.min(this.index, this.opts.steps.length - 1);
            this.destroy();
            this.opts.onEnd(how, step);
        }
    }

    destroy (): void
    {
        if (this.over)
        {
            return;
        }

        this.over = true;
        const { scene } = this;
        scene.input?.off(Phaser.Input.Events.GAMEOBJECT_DOWN, this.onDown, this);
        scene.input?.off(Phaser.Input.Events.GAMEOBJECT_UP, this.onUp, this);
        scene.events.off(Phaser.Scenes.Events.SHUTDOWN, this.destroy, this);
        this.root.destroy();
        scene.textures.remove(this.dimKey);
    }

    // ---------- касания ----------

    private get current (): TourStep
    {
        return this.opts.steps[this.index];
    }

    /** Точка закрыта: всё, кроме подсвеченного места (а на шаге «прочитай» — и оно). */
    private blocks (x: number, y: number): boolean
    {
        const { act } = this.current;

        return this.root.visible && act !== 'point' && (act === 'look' || !this.hole?.contains(x, y));
    }

    private isTarget (o: Phaser.GameObjects.GameObject): boolean
    {
        const { act, target } = this.current;

        return (act === 'tap' || act === 'try') && (o.name === target || (act === 'try' && o.name.startsWith('mode-')));
    }

    private onDown (_: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject): void
    {
        this.pressed = this.isTarget(o);
    }

    private onUp (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject): void
    {
        // Кнопка сама уже сработала; палец не уехал — это было нажатие, а не прокрутка.
        if (this.pressed && this.isTarget(o) && p.getDistance() <= T.tapSlop * renderZoom())
        {
            this.next();
        }

        this.pressed = false;
    }

    // ---------- кадр ----------

    update (delta: number): void
    {
        if (this.over || !this.root.visible)
        {
            return;
        }

        this.clock += delta;
        const vis = visibleRect(this.scene);
        this.dim.setPosition(vis.x, vis.y).setDisplaySize(vis.width, vis.height);
        this.blocker.setPosition(vis.x, vis.y).setSize(vis.width, vis.height);
        const area = this.findTarget();

        if (!area)
        {
            this.lost += delta;

            if (this.lost > T.lostMs)
            {
                this.end('skip');
            }

            return;
        }

        this.lost = 0;
        const moved = !this.want || Math.abs(this.want.x - area.x) + Math.abs(this.want.y - area.y) + Math.abs(this.want.width - area.width) > 1;
        this.still = moved ? 0 : this.still + delta;
        this.want = area;

        // Окошко сжимается к цели с большого размера, дальше плавно едет за ней.
        this.hole ??= Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(area), 160, 160);
        const k = 1 - Math.exp(-delta / 70);
        this.hole.setTo(
            Phaser.Math.Linear(this.hole.x, area.x, k), Phaser.Math.Linear(this.hole.y, area.y, k),
            Phaser.Math.Linear(this.hole.width, area.width, k), Phaser.Math.Linear(this.hole.height, area.height, k)
        );

        const point = this.current.act === 'point';
        this.dim.setVisible(!point).setAlpha(Math.min(1, this.dim.alpha + delta / 220));

        if (!this.talk && this.still > T.settleMs && this.current.text)
        {
            this.showTalk(vis, area);
        }

        this.drawDim(vis);
        this.drawRing(delta);
        this.movePaw(area, vis);
    }

    private findTarget (): Rect | null
    {
        const { target, size } = this.current;

        if (typeof target !== 'string')
        {
            const r = target();

            // Копия: Inflate меняет сам прямоугольник.
            return r && Phaser.Geom.Rectangle.Inflate(Phaser.Geom.Rectangle.Clone(r), T.holePad, T.holePad);
        }

        const o = findByName(this.scene.children.list, target);

        if (!o)
        {
            return null;
        }

        const r = boundsOf(o, size);

        return Phaser.Geom.Rectangle.Inflate(r, T.holePad, T.holePad);
    }

    private drawDim (vis: Rect): void
    {
        const tex = this.dimTex;
        const h = this.hole;

        if (!tex || !h)
        {
            return;
        }

        const l = this.lit;
        const state = [ h.x, h.y, h.width, h.height, l?.y, vis.width, vis.height ].map((v) => Math.round(v ?? 0)).join();

        if (state === this.drawn)
        {
            return;
        }

        this.drawn = state;
        const c = tex.context;
        const kx = T.dimW / vis.width;
        const ky = T.dimH / vis.height;
        c.save();
        c.globalCompositeOperation = 'copy';
        c.fillStyle = `rgba(7,31,36,${T.dimAlpha})`;
        c.fillRect(0, 0, T.dimW, T.dimH);
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = '#000';
        c.scale(kx, ky);
        c.translate(-vis.x, -vis.y);
        c.beginPath();
        c.roundRect(h.x, h.y, h.width, h.height, Math.min(T.radius, h.width / 2, h.height / 2));
        c.fill();

        if (l)
        {
            c.beginPath();
            c.ellipse(l.centerX, l.centerY, l.width / 2, l.height / 2, 0, 0, Math.PI * 2);
            c.fill();
        }

        c.restore();
        tex.refresh();
    }

    /** Белая рамка вокруг цели; нажали мимо — вздрагивает. */
    private drawRing (delta: number): void
    {
        const h = this.hole;
        this.nudge = Math.max(0, this.nudge - delta / 320);
        this.ring.clear();

        if (!h)
        {
            return;
        }

        const dx = Math.sin(this.nudge * 18) * this.nudge * 12;
        const r = Math.min(T.radius, h.width / 2, h.height / 2);
        const pulse = 0.5 + 0.5 * Math.sin(this.clock / 260);
        this.ring.lineStyle(14 + pulse * 10, 0xffffff, 0.22);
        this.ring.strokeRoundedRect(h.x + dx, h.y, h.width, h.height, r);
        this.ring.lineStyle(7, 0xffffff, 1);
        this.ring.strokeRoundedRect(h.x + dx, h.y, h.width, h.height, r);
    }

    private movePaw (a: Rect, vis: Rect): void
    {
        const { act, swipe } = this.current;
        const show = act !== 'look' && this.still > T.settleMs;
        this.paw.setVisible(show);

        if (!show)
        {
            return;
        }

        if (swipe)
        {
            // Прижала фишку, потянула, отпустила — по кругу.
            const t = (this.clock % 1700) / 1700;
            const go = Phaser.Math.Easing.Sine.InOut(Phaser.Math.Clamp((t - 0.22) / 0.43, 0, 1));
            const lift = t < 0.15 ? 1 - t / 0.15 : Math.max(0, (t - 0.82) / 0.18);
            this.paw.setPosition(Phaser.Math.Linear(swipe.from.x, swipe.to.x, go) + 10, Phaser.Math.Linear(swipe.from.y, swipe.to.y, go) + 34 + lift * 26)
                .setAngle(-12).setAlpha(1 - lift).setScale(0.8 + lift * 0.06);

            return;
        }

        const tap = Math.max(0, Math.sin(this.clock / 190));
        const above = this.pawAbove(a, vis);
        const x = a.width > 230 && !above ? a.right - 80 : a.centerX;
        this.paw.setAlpha(1).setAngle(above ? 180 : -12).setScale(0.94 - tap * 0.06)
            .setPosition(x, above ? a.y - 34 - (1 - tap) * 22 : a.bottom + 26 + (1 - tap) * 22);
    }

    /** К нижнему меню лапка тянется сверху: снизу места нет. */
    private pawAbove (a: Rect, vis: Rect): boolean
    {
        return a.bottom > vis.bottom - 190;
    }

    // ---------- облачко ----------

    private clearTalk (): void
    {
        this.talk?.destroy();
        this.talk = null;
        this.lit = null;
    }

    private showTalk (vis: Rect, target: Rect): void
    {
        const { scene } = this;
        const step = this.current;
        const last = this.index === this.opts.steps.length - 1;
        const button = step.act === 'look' || step.act === 'try';
        const speaker = this.opts.speaker?.() ?? null;
        this.lit = speaker;

        const w = speaker ? T.bubbleWideW : T.bubbleW;
        const pad = 28;
        const wrap = { width: w - pad * 2 };
        const title = scene.add.text(pad, 22, step.text?.title ?? '', { fontFamily: FONT_HEAVY, fontSize: '33px', fontStyle: '900', color: STYLE_COLORS.inkCss, wordWrap: wrap });
        const body = scene.add.text(pad, 26 + title.height, step.text?.body ?? '', { fontFamily: FONT_FAMILY, fontSize: '30px', fontStyle: 'bold', color: STYLE_COLORS.inkCss, wordWrap: wrap, lineSpacing: 3 });
        const many = this.opts.steps.length > 1;
        const footY = body.y + body.height + (button ? 48 : 24);
        const h = button ? footY + 52 : many ? footY + 22 : body.y + body.height + 24;

        const inset = safeInsets(scene);
        const room = new Phaser.Geom.Rectangle(vis.x + 14, vis.y + inset.top + 14, vis.width - 28, vis.height - inset.top - inset.bottom - 28);
        const g = scene.add.graphics();
        const box = scene.add.container(0, 0, [ g, title, body ]);
        const all: Phaser.GameObjects.GameObject[] = [ box ];
        const place = speaker ? this.besideSpeaker(speaker, target, room, w, h) : this.withPortrait(target, vis, room, w, h);
        box.setPosition(place.x, place.y);
        this.drawBubble(g, w, h, place.tail);

        if (!speaker)
        {
            // Мишка рядом с облачком.
            const bear = scene.add.image(place.x - 4, place.y + Math.max(h, 150) + 16, this.opts.portrait).setOrigin(1, 1);
            bear.setScale(T.portraitH / bear.height);
            bear.setX(place.x + bear.displayWidth * 0.14);
            all.unshift(bear);
        }

        if (many)
        {
            this.opts.steps.forEach((_, i) =>
            {
                g.fillStyle(i <= this.index ? STYLE_COLORS.mintDark : 0xd9c49a, 1);
                g.fillCircle(pad + 9 + i * 26, footY, 8.5);
            });
        }

        if (button)
        {
            box.add(makeJellyButton(scene, w - pad - 92, footY - 4, last && this.opts.lastLabel ? this.opts.lastLabel : STRINGS.tour.ok, () => this.next(), { kind: 'mint', width: 184, faceHeight: 58, fontSize: 28, name: 'tour-next' }));
        }

        if (!(last && button))
        {
            all.push(this.makeSkip(room, [ target, new Phaser.Geom.Rectangle(place.x, place.y, w, h) ]));
        }

        this.talk = scene.add.container(0, 0, all).setAlpha(0);
        this.root.add(this.talk);
        this.root.bringToTop(this.paw);
        scene.tweens.add({ targets: this.talk, alpha: 1, duration: 160 });
        box.setScale(0.94);
        scene.tweens.add({ targets: box, scale: 1, duration: 260, ease: 'Back.easeOut' });
        audio.sfx.select();
    }

    /** Облачко у мишки, который уже на экране: под ним или над ним — где не закрывает цель. */
    private besideSpeaker (s: Rect, target: Rect, room: Rect, w: number, h: number): { x: number; y: number; tail: Tail }
    {
        const x = Phaser.Math.Clamp(s.centerX - w / 2, room.x, room.right - w);
        const tx = Phaser.Math.Clamp(s.centerX - x, 50, w - 50);
        const under = { x, y: s.bottom + 12, tail: { side: 'up', at: tx } as Tail };
        const above = { x, y: s.y - h - 30, tail: { side: 'down', at: tx } as Tail };
        const free = (p: { x: number; y: number }): boolean => p.y >= room.y && p.y + h + 10 <= room.bottom && !overlap(new Phaser.Geom.Rectangle(p.x, p.y, w, h + 10), target);

        if (free(under))
        {
            return under;
        }

        if (free(above))
        {
            return above;
        }

        // Совсем тесно: прижать к свободному краю экрана.
        const top = { x, y: room.y, tail: null };

        return free(top) ? top : { x, y: room.bottom - h - 10, tail: null };
    }

    private withPortrait (target: Rect, vis: Rect, room: Rect, w: number, h: number): { x: number; y: number; tail: Tail }
    {
        const x = room.right - w;
        const paw = this.current.act === 'look' ? 0 : T.pawRoom;
        const tall = Math.max(h, T.portraitH - 60) + 20;
        const aboveY = target.y - T.gap - tall - (this.pawAbove(target, vis) ? paw : 0);
        const underY = target.bottom + T.gap + (this.pawAbove(target, vis) ? 0 : paw);
        const y = target.centerY > vis.centerY && aboveY >= room.y ? aboveY : underY + tall <= room.bottom ? underY : aboveY;

        return { x, y: Phaser.Math.Clamp(y, room.y, room.bottom - tall), tail: { side: 'left', at: 76 } };
    }

    private drawBubble (g: Phaser.GameObjects.Graphics, w: number, h: number, tail: Tail): void
    {
        const line = 5;
        const spike = (grow: number): void =>
        {
            if (tail?.side === 'left')
            {
                g.fillTriangle(6, tail.at - 18 - grow, 6, tail.at + 18 + grow, -22 - grow * 1.4, tail.at);
            }
            else if (tail)
            {
                const y = tail.side === 'up' ? 4 : h - 4;
                const tip = tail.side === 'up' ? -20 - grow * 1.4 : h + 20 + grow * 1.4;
                g.fillTriangle(tail.at - 20 - grow, y, tail.at + 20 + grow, y, tail.at, tip);
            }
        };
        g.fillStyle(STYLE_COLORS.ink, 1);
        g.fillRoundedRect(-line, -line, w + line * 2, h + line * 2 + 8, 36);
        spike(line);
        g.fillStyle(STYLE_COLORS.creamDark, 1);
        g.fillRoundedRect(0, 8, w, h, 32);
        g.fillStyle(STYLE_COLORS.cream, 1);
        g.fillRoundedRect(0, 0, w, h, 32);
        spike(0);
    }

    /** «Пропустить» — в том углу, где ничего не закрывает. */
    private makeSkip (room: Rect, busy: readonly Rect[]): JellyPill
    {
        const b = makeJellyButton(this.scene, 0, 0, STRINGS.tour.skip, () => this.end('skip'), { kind: 'water', faceHeight: 62, fontSize: 26, name: 'tour-skip' });
        const w = b.pillWidth;
        const spots = [ [ room.right - w, room.y + 112 ], [ room.right - w, room.bottom - 84 ], [ room.x, room.bottom - 84 ], [ room.x, room.y + 112 ] ];
        const [ x, y ] = spots.find(([ sx, sy ]) => !busy.some((r) => overlap(r, new Phaser.Geom.Rectangle(sx - 10, sy - 10, w + 20, 92)))) ?? spots[0];

        return b.setPosition(x + w / 2, y + 31);
    }
}

type Tail = { readonly side: 'up' | 'down' | 'left'; readonly at: number } | null;

function findByName (list: readonly Phaser.GameObjects.GameObject[], name: string): Phaser.GameObjects.GameObject | null
{
    for (const o of list)
    {
        if (o.name === name)
        {
            return o;
        }

        const inner = o instanceof Phaser.GameObjects.Container ? findByName(o.list, name) : null;

        if (inner)
        {
            return inner;
        }
    }

    return null;
}

/** Где объект на сцене: центр и размер с учётом всех вложенных масштабов. */
export function boundsOf (o: Phaser.GameObjects.GameObject, size?: TourStep['size']): Rect
{
    const b = o as Phaser.GameObjects.Container;
    const m = b.getWorldTransformMatrix();
    const w = size?.w ?? b.width * m.scaleX;
    const h = size?.h ?? b.height * m.scaleY;
    // У кнопок-желе центр — центр лица, толщина ниже.
    const dy = size?.dy ?? (o instanceof JellyPill ? (o.thickness * m.scaleY) / 2 : 0);

    return new Phaser.Geom.Rectangle(m.tx - w / 2, m.ty + dy - h / 2, w, h);
}
