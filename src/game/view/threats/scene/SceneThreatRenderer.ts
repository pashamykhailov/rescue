import Phaser from 'phaser';
import { HERO_ART, STYLE_COLORS } from '../../../../config/gameConfig';
import type { ThreatType } from '../../../../core/level';
import type { HeroView } from '../../HeroView';
import { addHiResCanvas } from '../../renderScale';
import { FONT_HEAVY } from '../../ui';
import type { ThreatArea, ThreatRenderer } from '../ThreatRenderer';

/** Сколько длится ответ мишки на сбор фишек (насос, ведро, скотч, лопата…), мс. */
export const ACTION_MS = 900;

/** Во сколько раз медленнее живёт сцена, пока помощник держит угрозу. */
const HELPER_SLOW = 0.3;

/** Ломаная из переиспользуемых точек (без выделения памяти в кадре). */
export class Poly
{
    private readonly pts: Phaser.Math.Vector2[] = [];
    private n = 0;

    begin (): this
    {
        this.n = 0;

        return this;
    }

    add (x: number, y: number): this
    {
        if (this.n === this.pts.length)
        {
            this.pts.push(new Phaser.Math.Vector2());
        }

        this.pts[this.n++].set(x, y);

        return this;
    }

    /** Поверхность f(x) от x0 до x1 и вниз до bottom. */
    surface (f: (x: number) => number, x0: number, x1: number, bottom: number, step = 8): this
    {
        this.begin().add(x0, bottom);

        for (let x = x0; x < x1; x += step)
        {
            this.add(x, f(x));
        }

        return this.add(x1, f(x1)).add(x1, bottom);
    }

    /** Только линия f(x) от x0 до x1 (для обводки). */
    line (f: (x: number) => number, x0: number, x1: number, step = 8): this
    {
        this.begin();

        for (let x = x0; x < x1; x += step)
        {
            this.add(x, f(x));
        }

        return this.add(x1, f(x1));
    }

    fill (g: Phaser.GameObjects.Graphics): void
    {
        if (this.n > 2)
        {
            g.fillPoints(this.view(), true);
        }
    }

    stroke (g: Phaser.GameObjects.Graphics, closed = false): void
    {
        if (this.n > 1)
        {
            g.strokePoints(this.view(), closed);
        }
    }

    private view (): Phaser.Math.Vector2[]
    {
        // fillPoints/strokePoints берут длину массива: отдаём срез только при изменении длины.
        if (this.cache.length !== this.n)
        {
            this.cache = this.pts.slice(0, this.n);
        }

        return this.cache;
    }

    private cache: Phaser.Math.Vector2[] = [];
}

/** Детерминированный генератор 0..1 (одинаковый рисунок при каждом запуске). */
export function rand (seed: number): () => number
{
    let s = seed >>> 0 || 1;

    return () =>
    {
        s = (s * 1664525 + 1013904223) >>> 0;

        return s / 4294967296;
    };
}

export const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
export const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));

/** Цвет 0xRRGGBB → строка для Canvas 2D (с прозрачностью). */
export function css (color: number, alpha = 1): string
{
    return `rgba(${(color >> 16) & 255},${(color >> 8) & 255},${color & 255},${alpha})`;
}

/**
 * Основа сцены выживания: мир рисуется целиком (вместо обоев комнаты).
 * - Неподвижный фон печётся один раз в текстуру Canvas 2D в разрешении экрана (backdrop).
 * - Живые части перерисовываются каждый кадр в три слоя Graphics: стена (за мишкой, но над фоном),
 *   зад (за мишкой) и перед (перед мишкой).
 * - Угроза сглажена (shown догоняет target), ответ на сбор фишек — таймер action 0..1.
 * - Мишкой сцена управляет через hero.setPose (плавает, качается, парит).
 */
export abstract class SceneThreatRenderer implements ThreatRenderer
{
    abstract readonly type: ThreatType;

    protected readonly scene: Phaser.Scene;
    protected readonly area: ThreatArea;
    protected readonly hero: HeroView;
    /** Границы комнаты: left/right, верх стены, пол. */
    protected readonly L: number;
    protected readonly R: number;
    protected readonly T: number;
    protected readonly B: number;
    protected readonly W: number;
    protected readonly H: number;
    protected readonly wall: Phaser.GameObjects.Graphics;
    protected readonly back: Phaser.GameObjects.Graphics;
    protected readonly front: Phaser.GameObjects.Graphics;
    private readonly owned: Phaser.GameObjects.GameObject[] = [];
    protected target = 0;
    /** Сглаженная угроза 0..1 — по ней рисуется сцена. */
    protected shown = 0;
    /** Время сцены, секунды (идёт только без паузы). */
    protected time = 0;
    /** Ответ на сбор фишек: 0..1 во время действия, −1 — не идёт. */
    protected action = -1;
    private actionMs = 0;
    protected helper = false;
    /** Экран результата: 'won' / 'lost'; null — идёт игра. */
    protected outcome: 'won' | 'lost' | null = null;

    constructor (scene: Phaser.Scene, area: ThreatArea, hero: HeroView)
    {
        this.scene = scene;
        this.area = area;
        this.hero = hero;
        this.L = area.left;
        this.R = area.right;
        this.T = area.ceilingY ?? area.topY - 300;
        this.B = area.bottomY;
        this.W = this.R - this.L;
        this.H = this.B - this.T;
        this.wall = this.own(scene.add.graphics().setDepth(area.depthWall));
        this.back = this.own(scene.add.graphics().setDepth(area.depthBack));
        this.front = this.own(scene.add.graphics().setDepth(area.depthFront));
    }

    /** Запомнить объект сцены — удалится в destroy. */
    protected own<T extends Phaser.GameObjects.GameObject> (obj: T): T
    {
        this.owned.push(obj);

        return obj;
    }

    /**
     * Неподвижный фон мира во всю комнату (чуть заходит под рамку). Печётся один раз на размер комнаты.
     * draw рисует в координатах комнаты: (0, 0) — левый верх стены, w×h — её размер.
     */
    protected backdrop (key: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void): Phaser.GameObjects.Image
    {
        const pad = 6;
        const w = Math.ceil(this.W + pad * 2);
        const h = Math.ceil(this.H + pad * 2);
        const texKey = `scene-${key}-${w}x${h}`;

        if (!this.scene.textures.exists(texKey))
        {
            addHiResCanvas(this.scene, texKey, w, h, (ctx) =>
            {
                ctx.translate(pad, pad);
                draw(ctx, this.W, this.H);
            });
        }

        return this.own(this.scene.add.image(this.L - pad, this.T - pad, texKey).setOrigin(0).setDepth(this.area.depthWall - 0.2));
    }

    /** Небольшая картинка-предмет (кораблик, бочка, змей…): печётся один раз, дальше двигается. */
    protected prop (key: string, w: number, h: number, ox: number, oy: number, draw: (ctx: CanvasRenderingContext2D) => void): Phaser.GameObjects.Image
    {
        const texKey = `scene-prop-${key}`;

        if (!this.scene.textures.exists(texKey))
        {
            addHiResCanvas(this.scene, texKey, w, h, draw);
        }

        return this.own(this.scene.add.image(0, 0, texKey).setOrigin(ox / w, oy / h));
    }

    setLevel (level: number): void
    {
        this.target = Phaser.Math.Clamp(level, 0, 1);
    }

    /** Помощник прилетел: мишка не качает насос и не копает, реплики сцены молчат, время еле идёт. */
    setHelper (on: boolean): void
    {
        this.helper = on;
        this.action = -1;
    }

    pulse (amount: number): void
    {
        if (amount > 0 && !this.helper)
        {
            this.action = 0;
            this.actionMs = 0;
            this.onAction();
        }
    }

    finale (won: boolean): void
    {
        this.outcome = won ? 'won' : 'lost';
        this.target = won ? 0 : 1;
        this.shown = this.target;
        this.hero.setState(won ? 'saved' : 'panic');
    }

    update (_time: number, delta: number): void
    {
        const dt = Math.min(delta, 50) / 1000;
        this.time += this.helper ? dt * HELPER_SLOW : dt;
        this.shown += (this.target - this.shown) * Math.min(1, dt * 4);

        if (this.action >= 0)
        {
            this.actionMs += delta;
            this.action = this.actionMs >= ACTION_MS ? -1 : this.actionMs / ACTION_MS;
        }

        this.wall.clear();
        this.back.clear();
        this.front.clear();
        this.draw(this.shown, this.action);
        this.hideLabels();
    }

    /** Начало ответа на сбор фишек (например, подготовить брызги). */
    protected onAction (): void
    {
        // по умолчанию ничего
    }

    /** Кадр сцены: level — сглаженная угроза, act — ответ на сбор фишек 0..1 (−1 — нет). */
    protected abstract draw (level: number, act: number): void;

    /** Масштаб мишки в комнате (в единицах рисунка): 1 единица heroArt → пикселей. */
    protected heroUnit (poseScale: number): number
    {
        return HERO_ART.unit * this.hero.baseScale * poseScale;
    }

    /** Поставить мишку: ступни в (x, y), наклон rot (радианы, вокруг ступней), масштаб относительно места. */
    protected placeHero (x: number, y: number, rot: number, scale: number): void
    {
        this.hero.setPose({ x: x - this.hero.feetX, y: y - this.hero.feetY, rot, scale });
    }

    private readonly labels = new Map<string, Phaser.GameObjects.Text>();

    /**
     * Короткая реплика-звукоподражание («пых-пых!», «ПШШ!») в белом облачке. Пока сцена её вызывает
     * каждый кадр — она видна; не вызвали в кадре — прячется. alpha 0..1.
     */
    protected say (id: string, text: string, x: number, y: number, alpha = 1, size = 26, bubble = true): void
    {
        if (this.helper)
        {
            return;
        }

        let label = this.labels.get(id);

        if (!label)
        {
            label = this.own(this.scene.add.text(0, 0, text, {
                fontFamily: FONT_HEAVY, fontSize: `${size}px`, fontStyle: '900', color: STYLE_COLORS.inkCss
            }).setOrigin(0.5).setDepth(this.area.depthFront + 0.5));
            this.labels.set(id, label);
        }

        label.setText(text).setPosition(x, y).setAlpha(alpha).setVisible(alpha > 0.01);
        this.shownLabels.add(id);

        if (!bubble)
        {
            return;
        }

        const w = label.width + 26;
        const h = label.height + 10;
        this.front.fillStyle(0xffffff, 0.95 * alpha);
        this.front.fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
        this.front.fillTriangle(x - 10, y + h / 2 - 2, x + 2, y + h / 2 - 2, x - 12, y + h / 2 + 10);
    }

    private readonly shownLabels = new Set<string>();

    /** Спрятать реплики, которые сцена в этом кадре не показала. */
    private hideLabels (): void
    {
        for (const [ id, label ] of this.labels)
        {
            if (!this.shownLabels.has(id))
            {
                label.setVisible(false);
            }
        }

        this.shownLabels.clear();
    }

    destroy (): void
    {
        for (const o of this.owned)
        {
            o.destroy();
        }

        this.owned.length = 0;
    }
}
